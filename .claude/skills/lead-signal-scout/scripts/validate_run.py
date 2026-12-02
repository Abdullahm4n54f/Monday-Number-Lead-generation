#!/usr/bin/env python3
"""Audit a Lead Signal Scout run.json before it is presented to anyone.

Recomputes every score, enforces the verification, recency and qualification
gates, checks deduplication, exclusions, source concentration and coverage
floors, and flags score clustering. Exits non-zero when any ERROR is found so a
run cannot be shipped unaudited.

What this does NOT do: prove the agent fetched anything. It checks the record
the agent wrote. Provenance fields make an unsupported claim more effortful,
not impossible. See references/verification.md.

Usage:
    python3 validate_run.py run.json [--strict] [--json] [--today YYYY-MM-DD]
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import re
import sys
from pathlib import Path
from typing import Any
from urllib.parse import urlparse

SCHEMA_VERSION = "2.3"
SUPPORTED_SCHEMAS = {"2.3"}

DIMENSIONS = (
    "pain_strength",
    "product_fit",
    "commercial_fit",
    "timing",
    "reachability",
    "evidence_quality",
)

# Canonical weight profiles. The mode is not a label: the auditor checks the
# declared weights against the profile so a run cannot claim one mode and score
# by another.
MODE_WEIGHTS = {
    "discovery": {
        "pain_strength": 28, "product_fit": 22, "commercial_fit": 10,
        "timing": 14, "reachability": 13, "evidence_quality": 13,
    },
    # Timing was 20 and pain 16 through 2.2. A press release always scores
    # timing 4 or 5, so recency was outweighing evidence of a problem and
    # "announced something last week" beat "described the problem".
    "pipeline": {
        "pain_strength": 22, "product_fit": 20, "commercial_fit": 20,
        "timing": 14, "reachability": 12, "evidence_quality": 12,
    },
    "design-partners": {
        "pain_strength": 24, "product_fit": 18, "commercial_fit": 6,
        "timing": 10, "reachability": 24, "evidence_quality": 18,
    },
    "b2b": {
        "pain_strength": 14, "product_fit": 20, "commercial_fit": 26,
        "timing": 18, "reachability": 11, "evidence_quality": 11,
    },
    "community": {
        "pain_strength": 28, "product_fit": 18, "commercial_fit": 8,
        "timing": 14, "reachability": 22, "evidence_quality": 10,
    },
}

# Modes where an unidentified company cannot be shortlisted. You cannot sell a
# subscription to a handle.
COMPANY_REQUIRED_MODES = {"b2b", "pipeline"}

VERIFICATION_STATES = ("signal_confirmed", "url_ok", "unverified")
DATE_BASIS = ("visible_date", "relative_timestamp", "url_encoded_timestamp", "unknown")
CHANNEL_FIT = ("valid", "questionable", "inappropriate")
PURCHASE_READINESS = ("direct", "strong", "adjacent", "speculative")
SIGNAL_TYPES = (
    "direct_request", "vendor_search", "product_evaluation", "switching",
    "pain_expressed", "capacity_gap", "hiring", "business_trigger",
)

DEPTH_RULES = {
    "quick": {"cap": 5, "queries": 10, "buckets": 4, "families": 3, "opened": 12},
    "standard": {"cap": 10, "queries": 18, "buckets": 5, "families": 4, "opened": 20},
    "deep": {"cap": 20, "queries": 35, "buckets": 7, "families": 6, "opened": 35},
}

KNOWN_BUCKETS = {
    "explicit_demand", "pain", "workaround", "switching",
    "timing", "comparison", "adjacent_adoption",
}

KNOWN_FAMILIES = {
    "forums", "social", "review_sites", "code_hosts",
    "job_posts", "company_pages", "directories", "qa_sites",
}

# Upper bound on `timing` for a given age in days. A named trigger raises the
# band by one, to a maximum of 5. Age unknown scores 0.
TIMING_BANDS = ((7, 5), (30, 4), (90, 3), (180, 2), (365, 1))

# A channel you should not actually use caps how reachable the prospect is.
CHANNEL_FIT_REACH_CAP = {"questionable": 3, "inappropriate": 1}

# How close a signal type can be to buying. A company hiring for the role has
# real intent to obtain the work and no intent to buy software; a campaign
# launch evidences neither. Ranked weakest to strongest.
READINESS_RANK = {"speculative": 0, "adjacent": 1, "strong": 2, "direct": 3}
READINESS_CEILING = {
    "direct_request": "direct",
    "vendor_search": "direct",
    "product_evaluation": "direct",
    "switching": "direct",
    "pain_expressed": "strong",
    "capacity_gap": "strong",
    "hiring": "adjacent",
    # An event that makes the product relevant, with no problem stated by the
    # prospect. Without this label the honest options run out and a campaign
    # launch gets filed as pain_expressed, which is how 2.2 went wrong.
    "business_trigger": "adjacent",
}
# A pain-derived signal can only claim 'strong' if the pain is actually there.
PAIN_BACKED_TYPES = {"pain_expressed", "capacity_gap"}
MIN_PAIN_FOR_STRONG = 3
MIN_COMMERCIAL_FOR_STRONG = 3
# 'direct' claims they are asking for what the product is AND able to buy it.
# The second half needs the commercial anchor that says the price band fits and
# budget authority is reachable, which is 4. 'strong' still clears at 3.
MIN_COMMERCIAL_FOR_DIRECT = 4

# Route shapes that are not sales channels. Matched as token prefixes, not raw
# substrings, so 'wordpress' and 'impressum' do not read as a press office. The
# primary defence is channel_evidence, a quote from the route's own page; these
# are the backstop for when the quote and the label disagree.
CHANNEL_TOKENS_HARD = (
    "career", "job", "apply", "recruit", "vacanc",
    "press", "stampa", "newsroom", "support", "helpdesk",
)
CHANNEL_TOKENS_SOFT = (
    "supplier", "procurement", "sourcing", "vendor", "tender",
)
HOST_SUBSTRING_STEMS = {"supplier", "procurement", "sourcing", "vendor"}

# Applicant language found in the channel_evidence QUOTE rather than the URL.
# A freelancer solicitation posts to reddit.com and linkedin.com/posts, so the
# URL is clean and only the quote gives it away: "share your portfolio and
# updated resume" is a job application, whatever label sits on top of it.
# Kept separate from the URL lists because prose and URL paths have opposite
# false-positive profiles: 'support' is noise in a sentence and decisive in a
# path, 'resume' the other way round.
EVIDENCE_TOKENS_HARD = (
    "resume", "résumé", "cv", "applicant", "applicants", "cover letter",
    "salary", "job description", "apply now", "apply here",
    "send your application", "full-time role", "full time role",
)
# Soliciting work samples is how someone shops for a person. A buyer evaluating
# a service asks about scope, price or turnaround, not for a portfolio. Not
# decisive on its own, because an agency vetting a vendor asks too, and
# "candidate" is as often a candidate supplier as a candidate employee.
EVIDENCE_TOKENS_SOFT = (
    "portfolio", "work samples", "best work", "your work", "past work",
    "candidate", "candidates",
)

# "Solliciteren" is a LinkedIn button label, not evidence a request is live.
MIN_STILL_OPEN_QUOTE = 25
UI_STRINGS = {
    "apply", "apply now", "easy apply", "solliciteren", "bewerben", "postuler",
    "submit", "contact us", "learn more", "read more", "sign up", "get started",
    "open", "active", "live", "hiring", "we're hiring",
}

PRICE_BAND_SOURCES = ("user", "assumed")
ZERO_KEEP_RESULTS = 3          # results at or above this with kept 0 needs a note
ASSUMED_BAND_FILTER_SHARE = 0.4

SCORE_TOLERANCE = 2.0
DEFAULT_MAX_AGE_DAYS = 120
DEFAULT_MAX_FAMILY_SHARE = 0.5
CLUSTER_SHARE = 0.60
MIN_SPREAD = 15
MIN_SPREAD_SHORTLIST = 5       # spread is meaningless on a very short list
UNNAMED = {"not identified", "unknown", "n/a", "none", ""}


class Audit:
    def __init__(self) -> None:
        self.errors: list[str] = []
        self.warnings: list[str] = []

    def error(self, message: str) -> None:
        self.errors.append(message)

    def warn(self, message: str) -> None:
        self.warnings.append(message)


def normalise_key(value: Any) -> str:
    text = str(value or "").strip().lower()
    text = re.sub(r"^https?://", "", text)
    text = re.sub(r"^www\.", "", text)
    return text.rstrip("/")


def normalise_query(value: Any) -> str:
    return re.sub(r"\s+", " ", str(value or "").strip().lower())


def as_list(value: Any) -> list[Any]:
    if value is None:
        return []
    return value if isinstance(value, list) else [value]


def parse_date(value: Any) -> dt.date | None:
    """Exact calendar dates only. Month precision would silently shift an age
    by up to 30 days, and the schema promises an exact date."""
    text = str(value or "").strip()
    try:
        return dt.datetime.strptime(text, "%Y-%m-%d").date()
    except ValueError:
        return None


def effective_age(prospect: dict[str, Any], today: dt.date) -> int | None:
    """Age in days: exact date first, declared day count second, else unknown."""
    date = parse_date(prospect.get("signal_date"))
    if date is not None:
        return (today - date).days
    raw = prospect.get("signal_age_days")
    if raw is None or raw == "":
        return None
    try:
        age = int(float(raw))
    except (TypeError, ValueError):
        return None
    return age if age >= 0 else None


def has_company(prospect: dict[str, Any]) -> bool:
    return str(prospect.get("company") or "").strip().lower() not in UNNAMED


def still_open_proof(prospect: dict[str, Any]) -> bool:
    """Dated, quoted, sourced evidence that an old request is live. Free text
    saying nothing was seen is absence of evidence, so it is not accepted."""
    return bool(
        parse_date(prospect.get("still_open_date"))
        and str(prospect.get("still_open_quote") or "").strip()
        and str(prospect.get("still_open_source_url") or "").strip()
    )


def channel_token_hits(url: str) -> tuple[list[str], list[str]]:
    """Route-shape tokens found in a channel URL's host and path.

    Matched against the URL only, never the source URL: a support thread you
    can reply to is a fine signal source and a poor sales channel, and the two
    live in different fields.
    """
    bits = urlparse(str(url or "").strip().lower())
    tokens = [t for t in re.split(r"[^a-z0-9]+", f"{bits.netloc}/{bits.path}") if t]
    host = bits.netloc

    hard = [s for s in CHANNEL_TOKENS_HARD if any(t.startswith(s) for t in tokens)]
    # Procurement hosts compound the word into the domain (lgesuppliers.com),
    # which a token prefix misses, so those stems also match inside the host.
    soft = [
        s for s in CHANNEL_TOKENS_SOFT
        if any(t.startswith(s) for t in tokens) or (s in HOST_SUBSTRING_STEMS and s in host)
    ]
    return hard, soft


def evidence_token_hits(evidence: str) -> tuple[list[str], list[str]]:
    """Applicant language found in a channel_evidence quote.

    Word-boundary matched so 'cv' does not fire inside 'cvs' and 'resume' does
    not fire inside 'resumed'. Multi-word tokens are matched as phrases.
    """
    text = str(evidence or "").strip().lower()
    if not text:
        return [], []

    def present(token: str) -> bool:
        return re.search(rf"(?<![a-z]){re.escape(token)}(?![a-z])", text) is not None

    hard = [t for t in EVIDENCE_TOKENS_HARD if present(t)]
    soft = [t for t in EVIDENCE_TOKENS_SOFT if present(t)]
    return hard, soft


def is_ui_string(text: str) -> bool:
    """True when a quote is page furniture rather than something someone wrote."""
    cleaned = re.sub(r"[^a-z' ]", "", str(text or "").strip().lower()).strip()
    return cleaned in UI_STRINGS


def is_shortlist(
    verification: str,
    score: float,
    age: int | None,
    max_age: int,
    still_open: bool,
    qualified: bool,
) -> bool:
    """The shortlist rule, in one place. Tier is derived, never declared."""
    if verification != "signal_confirmed" or score < 50 or not qualified:
        return False
    if age is None:
        return False
    return age <= max_age or still_open


def max_timing_for_age(age: int | None, has_trigger: bool) -> int:
    if age is None or age < 0:
        return 0
    band = 0
    for limit, value in TIMING_BANDS:
        if age <= limit:
            band = value
            break
    if has_trigger:
        band = min(5, band + 1)
    return band


def compute_score(dimensions: dict[str, Any], weights: dict[str, float]) -> float:
    total = 0.0
    for key in DIMENSIONS:
        try:
            value = float(dimensions.get(key, 0))
        except (TypeError, ValueError):
            value = 0.0
        total += (value / 5.0) * weights.get(key, 0.0)
    return total


def display_name(prospect: dict[str, Any], index: int) -> str:
    """Lead with the company. With no company, lead with the platform handle:
    a report full of 'not identified' rows is unusable."""
    company = str(prospect.get("company") or "").strip()
    person = str(prospect.get("person") or "").strip()
    handle = str(prospect.get("handle") or "").strip()
    if has_company(prospect):
        return f"{company} / {person}" if person else company
    return handle or person or f"prospect[{index}]"


def check_schema(data: dict[str, Any], meta: dict[str, Any], audit: Audit) -> bool:
    """Fail fast on an unsupported schema rather than emitting twenty
    downstream errors that all mean 'this file is from an older version'."""
    version = str(meta.get("schema_version") or "").strip()
    if not version:
        audit.error(
            f"meta.schema_version is missing. This run predates schema {SCHEMA_VERSION}; "
            "regenerate it rather than patching it by hand."
        )
        return False
    if version not in SUPPORTED_SCHEMAS:
        audit.error(
            f"meta.schema_version {version!r} is not supported by this validator "
            f"(expects {', '.join(sorted(SUPPORTED_SCHEMAS))}). Regenerate the run."
        )
        return False
    return True


def check_weights(data: dict[str, Any], mode: str, audit: Audit) -> dict[str, float]:
    raw = data.get("weights")
    if not isinstance(raw, dict):
        audit.error("weights: missing. Use the profile for the declared mode from scoring.md.")
        return dict(MODE_WEIGHTS.get(mode, MODE_WEIGHTS["discovery"]))

    weights: dict[str, float] = {}
    for key in DIMENSIONS:
        if key not in raw:
            audit.error(f"weights.{key}: missing.")
            weights[key] = 0.0
            continue
        try:
            weights[key] = float(raw[key])
        except (TypeError, ValueError):
            audit.error(f"weights.{key}: not a number ({raw[key]!r}).")
            weights[key] = 0.0

    total = sum(weights.values())
    if abs(total - 100.0) > 0.01:
        audit.error(f"weights: must sum to 100, got {total:g}.")

    canonical = MODE_WEIGHTS.get(mode)
    if canonical:
        drift = [k for k in DIMENSIONS if abs(weights.get(k, 0) - canonical[k]) > 0.01]
        if drift:
            audit.error(
                f"weights do not match the {mode!r} profile on {drift}. "
                "The mode decides the weights; declaring one mode and scoring by another "
                "makes the mode label meaningless."
            )
    return weights


def check_prospect(
    index: int,
    prospect: dict[str, Any],
    weights: dict[str, float],
    exclusions: set[str],
    verification_mode: str,
    mode: str,
    max_age: int,
    today: dt.date,
    price_band_assumed: bool,
    audit: Audit,
) -> dict[str, Any]:
    label = display_name(prospect, index)
    result: dict[str, Any] = {"label": label, "score": 0.0, "verification": "unverified"}

    if not str(prospect.get("company") or "").strip():
        audit.error(f"{label}: company is missing. Use 'not identified' when no company is visible.")
    for field in ("dedupe_key", "source_url"):
        if not str(prospect.get(field) or "").strip():
            audit.error(f"{label}: {field} is missing.")

    url = str(prospect.get("source_url") or "").strip()
    parsed = urlparse(url)
    if parsed.scheme not in {"http", "https"} or not parsed.netloc:
        audit.error(f"{label}: source_url is not a usable http(s) URL ({url!r}).")

    for field in ("channel_url", "final_url", "still_open_source_url"):
        value = str(prospect.get(field) or "").strip()
        if value:
            bits = urlparse(value)
            if bits.scheme not in {"http", "https"} or not bits.netloc:
                audit.error(f"{label}: {field} is not a usable http(s) URL ({value!r}).")

    for field, allowed in (
        ("date_basis", DATE_BASIS),
        ("channel_fit", CHANNEL_FIT),
        ("purchase_readiness", PURCHASE_READINESS),
        ("signal_type", SIGNAL_TYPES),
    ):
        value = str(prospect.get(field) or "").strip()
        if not value:
            audit.error(f"{label}: {field} is missing. Choose one of: {', '.join(allowed)}.")
        elif value not in allowed:
            audit.error(f"{label}: {field} {value!r} is not one of {', '.join(allowed)}.")

    verification = str(prospect.get("verification") or "").strip()
    if verification not in VERIFICATION_STATES:
        audit.error(
            f"{label}: verification must be one of {', '.join(VERIFICATION_STATES)}, got {verification!r}."
        )
        verification = "unverified"
    result["verification"] = verification

    dimensions = prospect.get("dimensions")
    if not isinstance(dimensions, dict):
        audit.error(f"{label}: dimensions block is missing.")
        dimensions = {}
    for key in DIMENSIONS:
        if key not in dimensions:
            audit.error(f"{label}: dimensions.{key} is missing.")
            continue
        try:
            value = float(dimensions[key])
        except (TypeError, ValueError):
            audit.error(f"{label}: dimensions.{key} is not a number ({dimensions[key]!r}).")
            continue
        if not 0 <= value <= 5:
            audit.error(f"{label}: dimensions.{key} must be 0-5, got {value:g}.")

    computed = compute_score(dimensions, weights)
    result["score"] = computed
    try:
        reported = float(prospect.get("score"))
    except (TypeError, ValueError):
        audit.error(f"{label}: score is missing or not a number.")
        reported = None
    if reported is not None and abs(reported - computed) > SCORE_TOLERANCE:
        audit.error(
            f"{label}: score {reported:g} does not match dimensions and weights "
            f"(recomputed {computed:.1f}). Do not hand-adjust scores."
        )

    # Dating.
    raw_date = str(prospect.get("signal_date") or "").strip()
    if raw_date and raw_date != "date unavailable" and parse_date(raw_date) is None:
        audit.error(
            f"{label}: signal_date {raw_date!r} is not an exact YYYY-MM-DD date. "
            "Use signal_age_days for a relative timestamp instead of a partial date."
        )
    exact = parse_date(raw_date)
    if exact and exact > today:
        audit.error(f"{label}: signal_date {raw_date} is in the future.")

    raw_age = prospect.get("signal_age_days")
    if raw_age not in (None, ""):
        try:
            if int(float(raw_age)) < 0:
                audit.error(f"{label}: signal_age_days {raw_age!r} is negative.")
        except (TypeError, ValueError):
            audit.error(f"{label}: signal_age_days {raw_age!r} is not a number.")

    age = effective_age(prospect, today)
    result["age"] = age
    basis = str(prospect.get("date_basis") or "").strip()
    if age is not None and basis == "unknown":
        audit.error(f"{label}: date_basis is 'unknown' but an age of {age} days is recorded.")
    if age is None and basis in {"visible_date", "url_encoded_timestamp", "relative_timestamp"}:
        audit.error(f"{label}: date_basis is {basis!r} but no usable date or age was recorded.")

    has_trigger = bool(str(prospect.get("trigger") or "").strip())
    complete = still_open_proof(prospect)
    still_quote = str(prospect.get("still_open_quote") or "").strip()
    proof = complete
    if complete and (len(still_quote) < MIN_STILL_OPEN_QUOTE or is_ui_string(still_quote)):
        proof = False
        audit.error(
            f"{label}: still_open_quote {still_quote!r} is page furniture, not evidence. "
            "An Apply button proves the page renders, not that the request is live. "
            "Quote something a person wrote, with a date, or drop the still_open claim."
        )
    elif still_quote and not complete:
        audit.warn(
            f"{label}: still_open evidence is incomplete. All three of still_open_date, "
            "still_open_quote and still_open_source_url are needed for it to count."
        )
    result["still_open"] = proof

    try:
        timing = float(dimensions.get("timing", 0))
    except (TypeError, ValueError):
        timing = 0.0
    ceiling = max_timing_for_age(age, has_trigger)
    if timing > ceiling:
        shown = "unknown" if age is None else f"{age} days"
        reason = " with a named trigger" if has_trigger else ""
        audit.error(
            f"{label}: timing {timing:g} exceeds the maximum {ceiling} for an age of {shown}{reason}. "
            "Timing is scored from age, not impression."
        )

    # Channel suitability caps reachability.
    channel_fit = str(prospect.get("channel_fit") or "").strip()
    try:
        reach = float(dimensions.get("reachability", 0))
    except (TypeError, ValueError):
        reach = 0.0
    cap = CHANNEL_FIT_REACH_CAP.get(channel_fit)
    if cap is not None and reach > cap:
        audit.error(
            f"{label}: reachability {reach:g} exceeds the maximum {cap} for a "
            f"{channel_fit!r} channel. A route you should not use is not reachability."
        )

    # Read here rather than in the label block below: the channel checks need it.
    signal_type = str(prospect.get("signal_type") or "").strip()

    # Does the route's own page agree with the label put on it? A press room
    # contact form labelled "Vendor Portal" passed every 2.2 check.
    hard_tokens, soft_tokens = channel_token_hits(prospect.get("channel_url"))
    if channel_fit == "valid" and hard_tokens:
        audit.error(
            f"{label}: channel_url reads as an applicant, press or customer-support route "
            f"({', '.join(sorted(set(hard_tokens)))}) but channel_fit says 'valid'. "
            "Find the route the company published for business enquiries, or set channel_fit "
            "to 'inappropriate' and say so in caution."
        )
    elif channel_fit == "valid" and soft_tokens:
        audit.warn(
            f"{label}: channel_url looks like supplier or procurement onboarding "
            f"({', '.join(sorted(set(soft_tokens)))}). That is a registration queue, not a "
            "sales channel. Downgrade channel_fit to 'questionable' unless channel_evidence "
            "shows the page invites vendor enquiries."
        )

    # The quote is the primary defence and 2.3 never read it. A freelancer
    # solicitation lives on a clean reddit.com or linkedin.com/posts URL, so the
    # only place the applicant shape shows up is the words on the page.
    ev_hard, ev_soft = evidence_token_hits(prospect.get("channel_evidence"))
    if ev_hard:
        shown = ", ".join(sorted(set(ev_hard)))
        if channel_fit == "valid":
            audit.error(
                f"{label}: channel_evidence reads as a job application route ({shown}) but "
                "channel_fit says 'valid'. Someone collecting resumes is hiring a person, not "
                "buying this. Set channel_fit to 'questionable' or 'inappropriate'."
            )
        if signal_type == "direct_request":
            audit.error(
                f"{label}: signal_type is 'direct_request' but channel_evidence asks for "
                f"applicant material ({shown}). 'direct_request' means they asked for what the "
                "product is. Someone asking for a person to hire is 'hiring', which caps "
                "readiness at 'adjacent'."
            )
    elif ev_soft and signal_type == "direct_request":
        audit.warn(
            f"{label}: channel_evidence asks for work samples ({', '.join(sorted(set(ev_soft)))}), "
            "which is how someone shops for a freelancer rather than for a service. Check whether "
            "'hiring' or 'vendor_search' describes the page better than 'direct_request'."
        )

    # Labels have to agree with the dimensions underneath them. Three
    # self-declared fields all drifting the same way is how a campaign launch
    # became a 'pain_expressed' signal with 'strong' purchase readiness.
    try:
        pain = float(dimensions.get("pain_strength", 0))
    except (TypeError, ValueError):
        pain = 0.0
    readiness = str(prospect.get("purchase_readiness") or "").strip()

    if signal_type == "pain_expressed" and pain <= 1:
        audit.error(
            f"{label}: signal_type is 'pain_expressed' but pain_strength is {pain:g}. "
            "A page that names no problem the prospect has is not a pain signal. Use the "
            "signal type the page actually shows, or re-read the pain anchors."
        )

    ceiling = READINESS_CEILING.get(signal_type)
    if ceiling and readiness in READINESS_RANK:
        if READINESS_RANK[readiness] > READINESS_RANK[ceiling]:
            audit.error(
                f"{label}: purchase_readiness {readiness!r} exceeds the maximum {ceiling!r} for a "
                f"{signal_type!r} signal. Readiness is how close the page shows them to buying "
                "this product, not how much you would like them to be."
            )

    try:
        commercial = float(dimensions.get("commercial_fit", 0))
    except (TypeError, ValueError):
        commercial = 0.0

    if readiness in {"direct", "strong"}:
        floor = MIN_COMMERCIAL_FOR_DIRECT if readiness == "direct" else MIN_COMMERCIAL_FOR_STRONG
        if commercial < floor:
            extra = (
                " 'direct' claims they can buy it, which needs the anchor where the price band "
                "fits and budget authority is reachable. Use 'strong' when the need is real and "
                "the authority is unknown."
                if readiness == "direct" else
                " Readiness to buy and ability to buy cannot disagree this far."
            )
            audit.error(
                f"{label}: purchase_readiness {readiness!r} needs commercial_fit of at least "
                f"{floor}, got {commercial:g}.{extra}"
            )
        if signal_type in PAIN_BACKED_TYPES and pain < MIN_PAIN_FOR_STRONG:
            audit.error(
                f"{label}: purchase_readiness {readiness!r} on a {signal_type!r} signal needs "
                f"pain_strength of at least {MIN_PAIN_FOR_STRONG}, got {pain:g}. The readiness "
                "rests on the pain, so the pain has to be on the page."
            )

    # Qualification.
    qualified = True
    if commercial <= 1:
        if price_band_assumed:
            # The band was invented by the run, so it cannot be the reason a
            # real prospect is removed. This is what deleted the mid-market.
            audit.warn(
                f"{label}: commercial fit {commercial:g} was scored against a price band this "
                "run assumed rather than one the user gave, so it does not disqualify. Score 3 "
                "when authority is merely unknown, and say the band is unconfirmed."
            )
        else:
            qualified = False
            audit.warn(
                f"{label}: held out of the shortlist on commercial fit {commercial:g}. Someone who "
                "demonstrably cannot buy at this price or buying motion is a research interview, "
                "not a prospect. It stays in the review tier."
            )
    if pain <= 1 and not has_trigger:
        qualified = False
        audit.warn(
            f"{label}: held out of the shortlist on pain {pain:g} with no named trigger. A "
            "company that matches the segment but has stated no problem of its own is a market, "
            "not a prospect. Name a dated trigger separate from the signal, or leave it in review."
        )
    if channel_fit == "inappropriate":
        qualified = False
        audit.warn(
            f"{label}: held out of the shortlist because the only contact route is inappropriate "
            "(applicant-only or similar). It stays in the review tier."
        )
    if mode in COMPANY_REQUIRED_MODES and not has_company(prospect):
        qualified = False
        audit.warn(
            f"{label}: held out of the shortlist because {mode} mode needs an identified company. "
            "It stays in the review tier as something to qualify first."
        )
    result["qualified"] = qualified

    shortlisted = is_shortlist(verification, computed, age, max_age, proof, qualified)
    result["shortlisted"] = shortlisted
    result["gated"] = verification == "signal_confirmed" and computed >= 50 and not shortlisted

    if verification == "signal_confirmed":
        if prospect.get("fetched") is not True:
            audit.error(f"{label}: signal_confirmed requires fetched: true.")
        if not parse_date(prospect.get("fetched_at")):
            audit.error(
                f"{label}: signal_confirmed requires fetched_at as an exact YYYY-MM-DD date."
            )
        elif parse_date(prospect["fetched_at"]) > today:
            audit.error(f"{label}: fetched_at {prospect['fetched_at']} is in the future.")
        if not str(prospect.get("final_url") or "").strip():
            audit.error(
                f"{label}: signal_confirmed requires final_url, the URL that actually resolved."
            )
        if not str(prospect.get("evidence_quote") or "").strip():
            audit.error(
                f"{label}: signal_confirmed requires evidence_quote, verbatim from the fetched page."
            )
        if not raw_date:
            audit.error(f"{label}: signal_confirmed requires signal_date, or 'date unavailable'.")
        try:
            evidence = float(dimensions.get("evidence_quality", 0))
        except (TypeError, ValueError):
            evidence = 0.0
        if evidence <= 1:
            audit.error(
                f"{label}: evidence_quality {evidence:g} is incompatible with signal_confirmed. "
                "Downgrade to url_ok."
            )
        if verification_mode == "unavailable":
            audit.error(f"{label}: meta.verification is 'unavailable', so nothing may be signal_confirmed.")

    if verification == "unverified" and computed >= 50:
        audit.error(f"{label}: unverified prospects must be moved to 'dropped', not scored into the run.")

    key = normalise_key(prospect.get("dedupe_key"))
    result["key"] = key
    # Classified from the URL shape and from the words on the route's own page.
    # An application route on reddit.com has a spotless URL, so counting only
    # the URL reported it as a direct conversation.
    result["channel_route"] = (
        "restricted" if (hard_tokens or ev_hard)
        else "procurement" if soft_tokens
        else "direct"
    )
    result["family"] = str(prospect.get("source_family") or "unspecified").strip() or "unspecified"
    result["domain"] = (urlparse(url).netloc or "").replace("www.", "").lower() or "unknown"
    if key and key in exclusions:
        audit.error(f"{label}: dedupe_key {key!r} is on the exclusion list.")

    if not has_company(prospect) and not str(prospect.get("handle") or "").strip():
        audit.warn(
            f"{label}: no company and no handle. Record the platform handle as displayed "
            "so the report has something to lead with."
        )

    # An "also seen at" link that is really the contact page reads as a second
    # independent signal. In the 2.2 field runs it was the contact page every
    # single time.
    extras = [normalise_key(u) for u in as_list(prospect.get("additional_source_urls"))]
    own = {normalise_key(prospect.get("channel_url")), normalise_key(prospect.get("source_url"))}
    own.discard("")
    echoed = sorted({u for u in extras if u and u in own})
    if echoed:
        audit.warn(
            f"{label}: additional_source_urls repeats the contact or source page ({echoed[0]}). "
            "That field is for other pages showing the same signal, and the report renders it as "
            "corroboration. Leave it empty when there is no second source."
        )

    if shortlisted:
        for field in ("opener", "suggested_channel"):
            if not str(prospect.get(field) or "").strip():
                audit.warn(f"{label}: shortlisted without {field}.")
        if not str(prospect.get("channel_url") or "").strip():
            audit.warn(f"{label}: shortlisted without channel_url, so the report has no contact action.")
        if channel_fit == "valid" and not str(prospect.get("channel_evidence") or "").strip():
            audit.error(
                f"{label}: shortlisted with channel_fit 'valid' and no channel_evidence. Quote the "
                "line on the contact page that says who it is for. Having to quote it is what stops "
                "a press room being labelled a vendor portal."
            )

    return result


def as_int(value: Any) -> int:
    try:
        return int(float(value))
    except (TypeError, ValueError):
        return 0


def check_coverage(data: dict[str, Any], depth: str, fetched: int, audit: Audit) -> dict[str, Any]:
    coverage = data.get("coverage") if isinstance(data.get("coverage"), dict) else {}
    entries = [x for x in as_list(coverage.get("queries")) if isinstance(x, dict)]
    rules = DEPTH_RULES.get(depth, DEPTH_RULES["standard"])

    queries = {normalise_query(x.get("query")) for x in entries}
    queries.discard("")
    buckets = {str(x.get("bucket") or "").strip() for x in entries}
    buckets.discard("")
    families = {str(x.get("family") or "").strip() for x in entries}
    families.discard("")

    for name, seen, known in (("bucket", buckets, KNOWN_BUCKETS), ("family", families, KNOWN_FAMILIES)):
        unknown = sorted(seen - known)
        if unknown:
            audit.warn(f"coverage: unrecognised {name} id(s) {unknown}; they do not count toward the floor.")

    valid_buckets = buckets & KNOWN_BUCKETS
    valid_families = families & KNOWN_FAMILIES

    if len(queries) < rules["queries"]:
        audit.error(f"coverage: {len(queries)} distinct queries logged, {depth} depth requires {rules['queries']}.")
    if len(valid_buckets) < rules["buckets"]:
        audit.error(f"coverage: {len(valid_buckets)} signal buckets covered, {depth} depth requires {rules['buckets']}.")
    if len(valid_families) < rules["families"]:
        audit.error(f"coverage: {len(valid_families)} source families covered, {depth} depth requires {rules['families']}.")

    if entries and not any(as_int(x.get("results")) == 0 for x in entries):
        audit.warn("coverage: no zero-result queries logged. Log them; a bucket that finds nothing is a finding.")

    # How many pages were actually opened, including the ones that never became
    # candidates. Query count measures typing; this measures reading, and the
    # gap between them is where a run quietly discards its best prospects.
    surfaced = sum(as_int(x.get("results")) for x in entries)
    raw_opened = coverage.get("pages_opened")
    if raw_opened in (None, ""):
        audit.error(
            "coverage.pages_opened is missing. Record how many distinct pages this run opened, "
            "including ones that never became candidates. Without it, a run that surfaced 75 "
            "results and read 10 of them reports the same coverage as one that read all 75."
        )
        opened = 0
    else:
        opened = as_int(raw_opened)
        if opened < rules["opened"]:
            audit.error(
                f"coverage: {opened} pages opened, {depth} depth requires {rules['opened']}. "
                "Queries are cheap and pages are the work. Open more of what you already surfaced "
                "before writing more queries."
            )
        if opened < fetched:
            audit.error(
                f"coverage.pages_opened is {opened} but {fetched} prospects claim a fetched page. "
                "The count has to include every prospect you opened."
            )
        if surfaced and opened > surfaced:
            audit.warn(
                f"coverage: {opened} pages opened from {surfaced} results surfaced. Log the queries "
                "that produced the extra pages, or the coverage ledger is incomplete."
            )

    # A query that surfaced real results and kept none is the most informative
    # line in the ledger, and in 2.2 nothing ever read it.
    abandoned = [
        x for x in entries
        if as_int(x.get("results")) >= ZERO_KEEP_RESULTS and as_int(x.get("kept")) == 0
    ]
    unnoted = [x for x in abandoned if not str(x.get("note") or "").strip()]
    if unnoted:
        shown = "; ".join(str(x.get("query") or "")[:52] for x in unnoted[:2])
        if len(unnoted) > len(abandoned) / 2:
            audit.error(
                f"coverage: {len(unnoted)} of {len(abandoned)} queries surfaced "
                f"{ZERO_KEEP_RESULTS}+ results and kept nothing without a note ({shown}). "
                "Open one result from each and record why it failed. A whole bucket discarded on "
                "snippets is how a run ends up sourcing everything from one place."
            )
        else:
            audit.warn(
                f"coverage: {len(unnoted)} quer(ies) surfaced results and kept nothing without a "
                f"note ({shown}). Say why, after opening one of them."
            )

    kept_by_bucket: dict[str, int] = {}
    for x in entries:
        kept = as_int(x.get("kept"))
        if kept > 0:
            bucket = str(x.get("bucket") or "").strip()
            if bucket:
                kept_by_bucket[bucket] = kept_by_bucket.get(bucket, 0) + kept
    total_kept = sum(kept_by_bucket.values())
    if total_kept and len(kept_by_bucket) < 2:
        only = next(iter(kept_by_bucket))
        audit.warn(
            f"coverage: every kept candidate came from one signal bucket ({only}). "
            f"{len(valid_buckets)} buckets were queried, so the others were searched and "
            "discarded. Read one page from a bucket that kept nothing before trusting this mix."
        )

    return {
        "queries": len(queries),
        "buckets": len(valid_buckets),
        "families": len(valid_families),
        "surfaced": surfaced,
        "opened": opened,
        "effective_buckets": len(kept_by_bucket),
        "kept_by_bucket": dict(sorted(kept_by_bucket.items(), key=lambda kv: -kv[1])),
        "abandoned": len(abandoned),
        "abandoned_unnoted": len(unnoted),
        "floor": rules,
    }


def run_audit(data: dict[str, Any], today: dt.date | None = None) -> dict[str, Any]:
    audit = Audit()
    meta = data.get("meta") if isinstance(data.get("meta"), dict) else {}
    if not meta:
        audit.error("meta: missing.")

    if today is None:
        today = parse_date(meta.get("generated_at")) or dt.date.today()

    schema_ok = check_schema(data, meta, audit)

    mode = str(meta.get("mode") or "").strip()
    if not mode:
        audit.error("meta.mode: missing.")
    elif mode not in MODE_WEIGHTS:
        audit.error(f"meta.mode {mode!r} is not one of {', '.join(sorted(MODE_WEIGHTS))}.")

    depth = str(meta.get("depth") or "standard").strip()
    if depth not in DEPTH_RULES:
        audit.error(f"meta.depth: must be quick, standard or deep, got {depth!r}.")
        depth = "standard"

    verification_mode = str(meta.get("verification") or "enabled").strip()
    if verification_mode not in {"enabled", "unavailable"}:
        audit.warn(f"meta.verification: expected 'enabled' or 'unavailable', got {verification_mode!r}.")

    try:
        max_age = int(meta.get("max_age_days", DEFAULT_MAX_AGE_DAYS))
    except (TypeError, ValueError):
        audit.error(f"meta.max_age_days: not a number ({meta.get('max_age_days')!r}).")
        max_age = DEFAULT_MAX_AGE_DAYS
    if max_age <= 0:
        audit.error(f"meta.max_age_days: must be positive, got {max_age}.")
        max_age = DEFAULT_MAX_AGE_DAYS

    try:
        max_share = float(meta.get("max_family_share", DEFAULT_MAX_FAMILY_SHARE))
    except (TypeError, ValueError):
        audit.error(f"meta.max_family_share: not a number ({meta.get('max_family_share')!r}).")
        max_share = DEFAULT_MAX_FAMILY_SHARE
    if not 0 < max_share <= 1:
        audit.error(f"meta.max_family_share: must be between 0 and 1, got {max_share:g}.")
        max_share = DEFAULT_MAX_FAMILY_SHARE

    weights = check_weights(data, mode, audit)
    exclusions = {normalise_key(x) for x in as_list(data.get("exclusions"))}
    exclusions.discard("")

    # Where the price band came from decides whether it is allowed to remove
    # anyone. A band the run invented is a hypothesis, not a filter.
    icp = data.get("icp") if isinstance(data.get("icp"), dict) else {}
    band_source = str(icp.get("price_band_source") or "").strip()
    if band_source not in PRICE_BAND_SOURCES:
        audit.error(
            f"icp.price_band_source must be one of {', '.join(PRICE_BAND_SOURCES)}, got "
            f"{band_source or 'missing'!r}. Say whether the price band came from the user or "
            "from this run; an assumed band may not disqualify anyone on price."
        )
    price_band_assumed = band_source != "user"

    prospects = [x for x in as_list(data.get("prospects")) if isinstance(x, dict)]
    dropped = [x for x in as_list(data.get("dropped")) if isinstance(x, dict)]

    # A fully researched run that found nothing is a legitimate result. Failing
    # it would reward padding, which is the opposite of the point.
    if not prospects and not dropped:
        audit.error(
            "prospects and dropped are both empty. A run that examined nothing is not a result; "
            "a run that examined candidates and kept none is, so record what you rejected."
        )
    if not prospects and dropped:
        audit.warn(
            f"no prospect survived verification out of {len(dropped)} candidates. "
            "Report that plainly; it is a finding about the market, not a failed run."
        )

    results = [
        check_prospect(
            i, p, weights, exclusions, verification_mode, mode, max_age, today,
            price_band_assumed, audit,
        )
        for i, p in enumerate(prospects)
    ]

    seen_keys: dict[str, str] = {}
    for item in results:
        key = item.get("key") or ""
        if not key:
            continue
        if key in seen_keys:
            audit.error(
                f"{item['label']}: duplicate dedupe_key {key!r}, already used by {seen_keys[key]}. "
                "Keep the strongest signal and list the other URL in additional_source_urls."
            )
        else:
            seen_keys[key] = item["label"]

    seen_urls: dict[str, str] = {}
    for prospect, item in zip(prospects, results):
        url = normalise_key(prospect.get("source_url"))
        if not url:
            continue
        if url in seen_urls:
            audit.warn(f"{item['label']}: shares a source_url with {seen_urls[url]}.")
        else:
            seen_urls[url] = item["label"]

    shortlist = [x for x in results if x.get("shortlisted")]
    review = [x for x in results if not x.get("shortlisted")]
    gated = [x for x in results if x.get("gated")]

    if gated:
        names = ", ".join(x["label"] for x in gated[:3])
        more = f" and {len(gated) - 3} more" if len(gated) > 3 else ""
        audit.warn(
            f"gates: {len(gated)} confirmed prospect(s) held back from the shortlist for being "
            f"undated, past the {max_age}-day cutoff, or unqualified ({names}{more}). "
            "They appear in the review tier."
        )

    cap = DEPTH_RULES[depth]["cap"]
    if len(shortlist) > cap:
        audit.error(f"shortlist: {len(shortlist)} entries exceeds the {depth} cap of {cap}.")

    ages = [x["age"] for x in shortlist if x.get("age") is not None]
    undated = sum(1 for x in results if x.get("age") is None)

    family_mix: dict[str, int] = {}
    domain_mix: dict[str, int] = {}
    for item in shortlist:
        family_mix[item["family"]] = family_mix.get(item["family"], 0) + 1
        domain_mix[item["domain"]] = domain_mix.get(item["domain"], 0) + 1

    if len(shortlist) >= 3:
        for kind, mix in (("source family", family_mix), ("domain", domain_mix)):
            top, count = max(mix.items(), key=lambda kv: kv[1])
            share = count / len(shortlist)
            # Inclusive: a shortlist sitting exactly on the cap, 3 of 6 from one
            # family, is the case the limit exists for.
            if share >= max_share:
                audit.warn(
                    f"concentration: {count}/{len(shortlist)} of the shortlist comes from one {kind} "
                    f"({top}, {share:.0%}). Advisory, not a hard cap: spread the remaining queries across "
                    "other families, or say in the verdict that the demand really does live in one place."
                )

    scores = sorted(x["score"] for x in shortlist)
    spread = (scores[-1] - scores[0]) if len(scores) >= 2 else 0.0
    high = sum(1 for s in scores if s >= 80)
    if scores and high / len(scores) > CLUSTER_SHARE:
        audit.warn(
            f"calibration: {high}/{len(scores)} of the shortlist scores 80+. "
            "Re-score against the anchors in scoring.md."
        )
    if len(scores) >= MIN_SPREAD_SHORTLIST and spread < MIN_SPREAD:
        audit.warn(
            f"calibration: shortlist score spread is only {spread:.0f} points. "
            "A flat ranking carries no information."
        )

    # An assumed band quietly doing the filtering is what removed the
    # mid-market from the 2.2 field runs, so name it when it shows up.
    if price_band_assumed and results:
        low = [
            p for p in prospects
            if isinstance(p.get("dimensions"), dict)
            and as_int(p["dimensions"].get("commercial_fit")) <= 2
        ]
        if len(low) / len(results) > ASSUMED_BAND_FILTER_SHARE:
            audit.warn(
                f"assumptions: {len(low)}/{len(results)} candidates scored 2 or below on commercial "
                f"fit against a price band this run assumed ({icp.get('price_band') or 'unstated'}). "
                "The band is doing the filtering. Ask the user for the real one, or score 3 where "
                "authority is only unknown."
            )

    if prospects and not dropped and verification_mode == "enabled":
        audit.warn("dropped: empty. A run where nothing failed verification usually means verification was skipped.")

    if len([x for x in as_list(data.get("patterns")) if isinstance(x, dict)]) < 3 and shortlist:
        audit.warn("patterns: fewer than 3 repeated patterns identified.")

    counts = {state: sum(1 for x in results if x["verification"] == state) for state in VERIFICATION_STATES}
    fetched = counts["signal_confirmed"] + counts["url_ok"]
    coverage = check_coverage(data, depth, fetched, audit)

    routes = {}
    for item in shortlist:
        route = item.get("channel_route", "direct")
        routes[route] = routes.get(route, 0) + 1
    if routes.get("procurement", 0) + routes.get("restricted", 0) > len(shortlist) / 2 and shortlist:
        audit.warn(
            f"channels: {routes.get('procurement', 0) + routes.get('restricted', 0)}/{len(shortlist)} "
            "of the shortlist can only be reached through supplier registration or a route meant for "
            "applicants, press or support. Those are queues, not conversations. Expect a low reply "
            "rate and say so in the plan."
        )

    for item, prospect in zip(results, prospects):
        item["prospect"] = prospect

    return {
        "prospect_results": results,
        "passed": not audit.errors,
        "schema_ok": schema_ok,
        "schema_version": str(meta.get("schema_version") or "missing"),
        "mode": mode,
        "depth": depth,
        "verification_mode": verification_mode,
        "max_age_days": max_age,
        "max_family_share": max_share,
        "candidates": len(prospects) + len(dropped),
        "shortlist": len(shortlist),
        "review": len(review),
        "dropped": len(dropped),
        "gated": len(gated),
        "unqualified": sum(1 for x in results if not x.get("qualified")),
        "verification_counts": counts,
        "routes": routes,
        "price_band_source": band_source or "missing",
        "family_mix": dict(sorted(family_mix.items(), key=lambda kv: -kv[1])),
        "domain_mix": dict(sorted(domain_mix.items(), key=lambda kv: -kv[1])),
        "undated": undated,
        "age_min": min(ages) if ages else 0,
        "age_max": max(ages) if ages else 0,
        "age_median": sorted(ages)[len(ages) // 2] if ages else 0,
        "score_min": round(scores[0]) if scores else 0,
        "score_max": round(scores[-1]) if scores else 0,
        "score_mean": round(sum(scores) / len(scores)) if scores else 0,
        "score_spread": round(spread),
        "coverage": coverage,
        "errors": audit.errors,
        "warnings": audit.warnings,
    }


def format_mix(mix: dict[str, int], limit: int = 4) -> str:
    if not mix:
        return "none"
    items = list(mix.items())[:limit]
    rest = sum(mix.values()) - sum(count for _, count in items)
    text = ", ".join(f"{name} {count}" for name, count in items)
    return f"{text}, +{rest} other" if rest else text


def format_report(report: dict[str, Any]) -> str:
    counts = report["verification_counts"]
    floor = report["coverage"]["floor"]
    status = "PASS" if report["passed"] else "FAIL"
    lines = [
        f"AUDIT: {status}",
        f"  schema={report['schema_version']} mode={report['mode']} depth={report['depth']}"
        f" verification={report['verification_mode']}",
        f"  candidates={report['candidates']}  shortlist={report['shortlist']}"
        f"  review={report['review']}  dropped={report['dropped']}",
        f"  verification: signal_confirmed={counts['signal_confirmed']}"
        f" url_ok={counts['url_ok']} unverified={counts['unverified']}",
        f"  recency: shortlist {report['age_min']}-{report['age_max']} days"
        f" (median {report['age_median']}), cutoff {report['max_age_days']}d,"
        f" gated {report['gated']}, undated {report['undated']}",
        f"  qualification: {report['unqualified']} held back on pain, company or channel",
        f"  scores: min={report['score_min']} max={report['score_max']}"
        f" mean={report['score_mean']} spread={report['score_spread']}",
        f"  sources: {format_mix(report['family_mix'])}"
        f" | domains: {format_mix(report['domain_mix'], 3)}",
        f"  coverage: {report['coverage']['queries']} queries,"
        f" {report['coverage']['buckets']} buckets,"
        f" {report['coverage']['families']} families"
        f" (floor {floor['queries']}/{floor['buckets']}/{floor['families']})",
        f"  screened: {report['coverage']['surfaced']} results surfaced ->"
        f" {report['coverage']['opened']} pages opened (floor {floor['opened']}) ->"
        f" {report['candidates']} written up;"
        f" {report['coverage']['effective_buckets']} of {report['coverage']['buckets']} buckets"
        f" kept anything, {report['coverage']['abandoned_unnoted']} abandoned unnoted",
        f"  channels: {format_mix(report['routes']) if report['routes'] else 'none'}"
        f" | price band from {report['price_band_source']}",
        f"  errors={len(report['errors'])} warnings={len(report['warnings'])}",
    ]
    for message in report["errors"]:
        lines.append(f"  ERROR   {message}")
    for message in report["warnings"]:
        lines.append(f"  WARNING {message}")
    return "\n".join(lines)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path, help="Path to run.json")
    parser.add_argument("--strict", action="store_true", help="Treat warnings as failures")
    parser.add_argument("--json", action="store_true", dest="as_json", help="Emit the audit as JSON")
    parser.add_argument("--today", default=None, help="Override today's date as YYYY-MM-DD")
    args = parser.parse_args()

    try:
        data = json.loads(args.input.read_text(encoding="utf-8"))
    except FileNotFoundError:
        raise SystemExit(f"AUDIT: FAIL\n  ERROR   input file not found: {args.input}")
    except json.JSONDecodeError as exc:
        raise SystemExit(f"AUDIT: FAIL\n  ERROR   invalid JSON in {args.input}: {exc}")

    if not isinstance(data, dict):
        raise SystemExit("AUDIT: FAIL\n  ERROR   top level of run.json must be an object.")

    today = parse_date(args.today) if args.today else None
    report = run_audit(data, today=today)
    failed = (not report["passed"]) or (args.strict and report["warnings"])

    if args.as_json:
        printable = {k: v for k, v in report.items() if k != "prospect_results"}
        print(json.dumps(printable, indent=2))
    else:
        print(format_report(report))

    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
