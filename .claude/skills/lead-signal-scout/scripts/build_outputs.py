#!/usr/bin/env python3
"""Build every Lead Signal Scout artifact from a single run.json.

Writes leads.csv, report.html and brief.md into the output directory, and
updates ledger.json so a later run in the same directory can skip prospects it
has already surfaced.

The audit from validate_run.py runs first and is embedded in the outputs. A
failing run refuses to build unless --force is passed, in which case every
artifact carries a visible FAIL banner.

Usage:
    python3 build_outputs.py run.json outputs/ [--force]
"""

from __future__ import annotations

import argparse
import csv
import datetime as dt
import html
import json
import sys
from pathlib import Path
from typing import Any
from urllib.parse import urlparse

sys.path.insert(0, str(Path(__file__).resolve().parent))
from validate_run import (  # noqa: E402
    DIMENSIONS,
    SCHEMA_VERSION,
    display_name,
    format_report,
    has_company,
    normalise_key,
    parse_date,
    run_audit,
)

OPERATIONAL_COLUMNS = [
    "tier",
    "rank",
    "prospect",
    "company_known",
    "person",
    "role",
    "score",
    "purchase_readiness",
    "age_days",
    "signal_type",
    "pain_signal",
    "next_action",
    "channel_url",
    "source_url",
    "opener",
    "caution",
]

FULL_COLUMNS = [
    "tier",
    "rank",
    "company",
    "handle",
    "person",
    "role",
    "score",
    *DIMENSIONS,
    "purchase_readiness",
    "signal_type",
    "channel_fit",
    "verification",
    "age_days",
    "signal_date",
    "date_basis",
    "fetched_at",
    "final_url",
    "pain_signal",
    "evidence_quote",
    "inference",
    "why_fit",
    "why_now",
    "commercial_note",
    "trigger",
    "still_open_date",
    "still_open_quote",
    "still_open_source_url",
    "suggested_channel",
    "channel_url",
    "channel_evidence",
    "opener",
    "caution",
    "source_title",
    "source_url",
    "source_type",
    "source_family",
    "dedupe_key",
]

DIMENSION_LABELS = {
    "pain_strength": "Pain",
    "product_fit": "Fit",
    "commercial_fit": "Can buy",
    "timing": "Timing",
    "reachability": "Reach",
    "evidence_quality": "Evidence",
}

READINESS_LABELS = {
    "direct": ("Ready to buy", "ok"),
    "strong": ("Strong fit", "ok"),
    "adjacent": ("Adjacent need", "warn"),
    "speculative": ("Qualify first", "cool"),
}

# The title should match what the run was for. "Early customers" is wrong for a
# business already selling, which is three of the five modes.
TITLE_PATTERNS = {
    "discovery": "Early customers for {product}",
    "design-partners": "Design partners for {product}",
    "pipeline": "New prospects for {product}",
    "b2b": "Accounts to approach for {product}",
    "community": "Where {product} users are asking for help",
}


def default_title(meta: dict[str, Any]) -> str:
    product = str(meta.get("product") or "").strip()
    mode = str(meta.get("mode") or "").strip()
    if not product:
        return "Prospect run"
    pattern = TITLE_PATTERNS.get(mode, "Prospects for {product}")
    return pattern.format(product=product)


SIGNAL_TYPE_LABELS = {
    "direct_request": "Asked for this",
    "vendor_search": "Looking for a vendor",
    "product_evaluation": "Evaluating options",
    "switching": "Leaving an incumbent",
    "pain_expressed": "Described the pain",
    "capacity_gap": "Capacity gap",
    "hiring": "Hiring for it",
    "business_trigger": "Event, no stated problem",
}

# Age bands. Glyph and word carry the meaning; colour reinforces it. Green and
# red are indistinguishable under deuteranopia, so neither ever stands alone.
AGE_BANDS = ((30, "fresh", "good", "●"), (120, "ageing", "warn", "◐"))
AGE_STALE = ("stale", "crit", "○")
AGE_UNKNOWN = ("undated", "unknown", "?")

CSS = """
:root{
  --plane:#f6f6f3; --card:#ffffff; --sunk:#fafaf8;
  --ink:#0b0b0b; --ink-2:#4c4b48; --ink-3:#83817b;
  --line:#e4e3dc; --ring:rgba(11,11,11,.09);
  --brand:#4a3aa7; --brand-soft:#efedfa; --brand-line:rgba(74,58,167,.22);
  --good:#0ca30c; --warn:#fab219; --crit:#d03b3b;
  --s1:#2a78d6; --s2:#eb6834; --s3:#1baf7a; --s4:#eda100; --s5:#a8a69d;
  --r:12px;
}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--plane);color:var(--ink);
  font:15px/1.55 system-ui,-apple-system,"Segoe UI",sans-serif}
a{color:var(--brand);text-decoration:none}
a:hover{text-decoration:underline}
.wrap{width:min(1120px,calc(100% - 32px));margin:0 auto}
.lab{display:block;color:var(--ink-3);font-size:10px;font-weight:650;
  letter-spacing:.06em;text-transform:uppercase;margin-bottom:5px}

.appbar{position:sticky;top:0;z-index:20;background:rgba(246,246,243,.93);
  backdrop-filter:blur(10px);border-bottom:1px solid var(--line)}
.appbar .wrap{display:flex;align-items:center;gap:14px;height:54px}
.mark{display:flex;align-items:center;gap:8px;font-weight:680;letter-spacing:-.015em}
.mark i{width:16px;height:16px;border-radius:5px;background:var(--brand);display:block}
.crumb{color:var(--ink-3);font-size:13px}
.spacer{flex:1}
.btn{border:1px solid var(--ring);background:var(--card);color:var(--ink);border-radius:8px;
  padding:7px 13px;font:inherit;font-size:13px;font-weight:600;cursor:pointer}
.btn:hover{border-color:var(--brand);color:var(--brand)}
.btn:focus-visible,a:focus-visible,button:focus-visible{outline:2px solid var(--brand);outline-offset:2px}

.hero{padding:30px 0 4px}
h1{font-size:30px;line-height:1.15;letter-spacing:-.025em;margin:0 0 10px;font-weight:680}
.verdict{color:var(--ink-2);max-width:74ch;margin:0 0 20px;font-size:16px;line-height:1.6}
.alarm{border:1px solid var(--crit);border-left:5px solid var(--crit);background:#fdf4f4;
  border-radius:var(--r);padding:18px 22px;margin:24px 0 0}
.alarm h2{margin:0 0 6px;font-size:19px;font-weight:680;color:#8f2020}
.alarm p{margin:0 0 8px;color:var(--ink-2);font-size:14px}
.alarm ul{margin:0;padding-left:18px;color:var(--ink-2);font-size:13px}
.alarm li{margin-bottom:3px}

.tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;margin-bottom:14px}
.tile{background:var(--card);border:1px solid var(--ring);border-radius:var(--r);padding:13px 15px}
.tile strong{font-size:25px;font-weight:680;letter-spacing:-.02em;line-height:1;display:block}
.tile em{font-style:normal;color:var(--ink-3);font-size:12px;display:block;margin-top:5px}

.mix{background:var(--card);border:1px solid var(--ring);border-radius:var(--r);
  padding:13px 15px;margin-bottom:14px}
.mixbar{display:flex;height:9px;border-radius:5px;overflow:hidden;gap:2px;margin-bottom:9px}
.mixbar span{display:block;border-radius:2px}
.mixkey{display:flex;flex-wrap:wrap;gap:14px;font-size:12px;color:var(--ink-2)}
.mixkey span{display:inline-flex;align-items:center;gap:6px}
.mixkey i{width:9px;height:9px;border-radius:3px;display:block}
.mixkey b{font-variant-numeric:tabular-nums;color:var(--ink-3);font-weight:600}

.facts{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));
  border:1px solid var(--ring);border-radius:var(--r);overflow:hidden;background:var(--card);margin-bottom:30px}
.facts>div{padding:12px 15px;border-right:1px solid var(--line)}
.facts>div:last-child{border-right:0}
.facts p{margin:0;font-size:13px}

.top{background:var(--brand);color:#fff;border-radius:var(--r);padding:20px 24px;margin-bottom:30px;
  display:grid;grid-template-columns:1fr auto;gap:22px;align-items:center}
.top .lab{color:rgba(255,255,255,.72)}
.top h2{margin:0 0 6px;font-size:23px;font-weight:680;letter-spacing:-.02em;color:#fff}
.top p{margin:0;color:rgba(255,255,255,.86);font-size:14px;max-width:64ch}
.top .n{font-size:46px;font-weight:680;letter-spacing:-.03em;line-height:1;text-align:right}
.top .n em{display:block;font-style:normal;font-size:12px;font-weight:600;
  color:rgba(255,255,255,.72);margin-top:6px;letter-spacing:.04em;text-transform:uppercase}

h2.sec{font-size:19px;font-weight:680;letter-spacing:-.015em;margin:34px 0 4px}
.note{color:var(--ink-3);font-size:13px;margin:0 0 14px;max-width:80ch}
.filters{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:14px}
.chip{border:1px solid var(--ring);background:var(--card);border-radius:999px;padding:6px 13px;
  font:inherit;font-size:12px;font-weight:600;color:var(--ink-2);cursor:pointer}
.chip[aria-pressed="true"]{background:var(--brand);color:#fff;border-color:var(--brand)}

.card{background:var(--card);border:1px solid var(--ring);border-radius:var(--r);
  padding:20px 22px;margin-bottom:12px}
.card[hidden]{display:none}
.card.rev{background:var(--sunk);border-style:dashed}
.chead{display:grid;grid-template-columns:34px 1fr auto;gap:14px;align-items:start;margin-bottom:14px}
.idx{font-size:13px;font-weight:680;color:var(--ink-3);font-variant-numeric:tabular-nums;padding-top:5px}
.who h3{margin:0;font-size:20px;font-weight:680;letter-spacing:-.02em;line-height:1.25}
.who .sub{color:var(--ink-2);font-size:13px;margin:3px 0 0}
.tags{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.tag{border:1px solid var(--ring);border-radius:999px;padding:3px 9px;font-size:11px;
  font-weight:650;color:var(--ink-3);background:var(--sunk)}
.tag.hot{color:#7a3a12;border-color:rgba(235,104,52,.4);background:rgba(235,104,52,.09)}
.tag.ok{color:#0a6b3f;border-color:rgba(27,175,122,.4);background:rgba(27,175,122,.09)}
.tag.anon{color:var(--ink-3);border-style:dashed}
.tag.warn{color:#8a6000;border-color:rgba(250,178,25,.5);background:rgba(250,178,25,.1)}
.tag.cool{color:var(--ink-2);background:var(--sunk)}
.rt{display:flex;align-items:center;gap:12px}
.age{display:inline-flex;align-items:center;gap:5px;border:1px solid var(--ring);border-radius:999px;
  padding:4px 10px;font-size:12px;font-weight:650;font-variant-numeric:tabular-nums;white-space:nowrap}
.age i{font-style:normal;font-size:10px}
.age.good{color:#0a7c0a;border-color:rgba(12,163,12,.4);background:rgba(12,163,12,.07)}
.age.warn{color:#8a6000;border-color:rgba(250,178,25,.5);background:rgba(250,178,25,.1)}
.age.crit{color:#b02f2f;border-color:rgba(208,59,59,.4);background:rgba(208,59,59,.07)}
.age.unknown{color:var(--ink-3);border-style:dashed}
.big{text-align:right;min-width:56px}
.big b{font-size:30px;font-weight:680;letter-spacing:-.03em;line-height:1;font-variant-numeric:tabular-nums}
.big em{font-style:normal;display:block;color:var(--ink-3);font-size:10px;font-weight:650;
  letter-spacing:.06em;text-transform:uppercase;margin-top:4px}

.cta{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin-bottom:16px}
.go{display:flex;align-items:center;gap:10px;border:1px solid var(--ring);border-radius:9px;
  padding:10px 13px;background:var(--sunk);color:var(--ink);font-size:13px;line-height:1.3}
.go:hover{border-color:var(--brand);text-decoration:none;background:var(--brand-soft)}
.go.main{background:var(--brand-soft);border-color:var(--brand-line)}
.go .lab{margin:0 0 2px}
.go div{min-width:0}
.go b{display:block;font-weight:640;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.go .arw{margin-left:auto;color:var(--ink-3);flex:0 0 auto}
.go.dead{opacity:.5;border-style:dashed}

.sig{background:var(--sunk);border-left:3px solid var(--brand);border-radius:0 9px 9px 0;
  padding:13px 16px;margin-bottom:11px}
.sig p{margin:0;font-size:15px}
.quo{border:1px dashed var(--line);border-radius:9px;padding:12px 16px;margin-bottom:11px}
.quo p{margin:0;font-style:italic;color:var(--ink-2)}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(215px,1fr));gap:10px;margin-bottom:11px}
.grid>div{border:1px solid var(--ring);border-radius:9px;padding:11px 13px;background:var(--sunk)}
.grid p{margin:0;font-size:13px}
.open{border:1px solid var(--brand-line);background:var(--brand-soft);border-radius:9px;
  padding:13px 16px;margin-bottom:11px}
.open p{margin:0;font-size:14px}
.mtr{display:flex;flex-wrap:wrap;gap:16px;padding-top:12px;border-top:1px solid var(--line)}
.mtr div{display:flex;align-items:center;gap:7px;font-size:12px;color:var(--ink-2)}
.mtr .bar{width:52px;height:5px;border-radius:3px;background:var(--line);overflow:hidden}
.mtr .bar i{display:block;height:100%;background:var(--brand);border-radius:3px}
.mtr b{font-variant-numeric:tabular-nums;color:var(--ink);font-weight:650}

.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(268px,1fr));gap:10px}
.pcard{background:var(--card);border:1px solid var(--ring);border-radius:var(--r);padding:15px 17px}
.pcard h3{margin:0 0 5px;font-size:15px;font-weight:660}
.pcard p{margin:0;color:var(--ink-2);font-size:13px}
.pcard em{font-style:normal;color:var(--brand);font-weight:680;font-size:12px;display:block;margin-bottom:6px}

table.plain{width:100%;border-collapse:collapse;font-size:13px;background:var(--card);
  border:1px solid var(--ring);border-radius:var(--r);overflow:hidden}
table.plain th{background:var(--sunk);color:var(--ink-3);font-size:10px;font-weight:650;
  letter-spacing:.06em;text-transform:uppercase;text-align:left;padding:9px 13px;border-bottom:1px solid var(--line)}
table.plain td{padding:9px 13px;border-bottom:1px solid var(--line);vertical-align:top}
table.plain tr:last-child td{border-bottom:0}

.limits{border:1px solid var(--ring);border-radius:var(--r);background:var(--card);padding:18px 22px;margin:24px 0 8px}
.limits h3{margin:0 0 8px;font-size:13px;font-weight:680}
.limits ul{margin:0 0 14px;padding-left:18px;color:var(--ink-2);font-size:13px}
.limits ul:last-child{margin-bottom:0}
footer{color:var(--ink-3);font-size:12px;padding:18px 0 44px;display:flex;justify-content:space-between;
  gap:16px;flex-wrap:wrap;border-top:1px solid var(--line);margin-top:26px}

@media(max-width:760px){
  .chead{grid-template-columns:1fr}
  .idx{display:none}
  .rt{justify-content:space-between}
  .cta{grid-template-columns:1fr}
  .top{grid-template-columns:1fr}
  .top .n{text-align:left}
}
@media print{
  .appbar,.filters,.btn{display:none}
  body{background:#fff}
  .card,.pcard,.top{break-inside:avoid}
  .card[hidden]{display:block !important}
}
"""

SCRIPT = """
(function(){
  var chips=document.querySelectorAll('.chip');
  var cards=document.querySelectorAll('#shortlist .card');
  chips.forEach(function(c){
    c.addEventListener('click',function(){
      chips.forEach(function(o){o.setAttribute('aria-pressed', o===c ? 'true':'false')});
      var f=c.dataset.filter;
      cards.forEach(function(r){
        r.hidden = !(f==='all' || (r.dataset.flags||'').split(' ').indexOf(f)>-1);
      });
    });
  });
})();
"""


def esc(value: Any) -> str:
    return html.escape(str(value if value is not None else ""), quote=True)


def safe_url(value: Any) -> str:
    raw = str(value or "").strip()
    parsed = urlparse(raw)
    if parsed.scheme in {"http", "https"} and parsed.netloc:
        return esc(raw)
    return ""


def as_list(value: Any) -> list[Any]:
    if value is None:
        return []
    return value if isinstance(value, list) else [value]


def dicts(value: Any) -> list[dict[str, Any]]:
    return [x for x in as_list(value) if isinstance(x, dict)]


def weights_of(data: dict[str, Any]) -> dict[str, float]:
    raw = data.get("weights") if isinstance(data.get("weights"), dict) else {}
    weights: dict[str, float] = {}
    for key in DIMENSIONS:
        try:
            weights[key] = float(raw.get(key, 20))
        except (TypeError, ValueError):
            weights[key] = 20.0
    return weights


def age_band(age: int | None) -> tuple[str, str, str]:
    """Return (label, css class, glyph). Glyph and label carry the meaning."""
    if age is None:
        return AGE_UNKNOWN
    for limit, label, cls, glyph in AGE_BANDS:
        if age <= limit:
            return label, cls, glyph
    return AGE_STALE


def split_tiers(audit: dict[str, Any]) -> tuple[list[dict], list[dict]]:
    """Tiers come straight from the auditor so the report and the audit can
    never disagree about who is shortlisted."""
    shortlist, review = [], []
    for item in audit.get("prospect_results", []):
        prospect = dict(item.get("prospect") or {})
        prospect["_score"] = item.get("score", 0.0)
        prospect["_age"] = item.get("age")
        prospect["_qualified"] = item.get("qualified", True)
        prospect["_route"] = item.get("channel_route", "direct")
        (shortlist if item.get("shortlisted") else review).append(prospect)
    shortlist.sort(key=lambda x: x["_score"], reverse=True)
    review.sort(key=lambda x: x["_score"], reverse=True)
    return shortlist, review


def csv_row(prospect: dict[str, Any], columns: list[str], tier: str, index: int) -> dict[str, Any]:
    dimensions = prospect.get("dimensions") if isinstance(prospect.get("dimensions"), dict) else {}
    row = {key: prospect.get(key, "") for key in columns}
    row.update({key: dimensions.get(key, "") for key in DIMENSIONS if key in columns})
    row["tier"] = tier
    row["rank"] = index
    row["score"] = round(prospect.get("_score", 0))
    row["age_days"] = "" if prospect.get("_age") is None else prospect["_age"]
    if "next_action" in columns:
        row["next_action"] = str(prospect.get("suggested_channel") or "").strip()
    if "prospect" in columns:
        title, _, anonymous = identity(prospect)
        row["prospect"] = title
        row["company_known"] = "no" if anonymous else "yes"
    return row


def write_csv(path: Path, columns: list[str], shortlist: list[dict], review: list[dict]) -> None:
    with path.open("w", encoding="utf-8", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=columns, extrasaction="ignore")
        writer.writeheader()
        for tier, group in (("shortlist", shortlist), ("review", review)):
            for index, prospect in enumerate(group, 1):
                writer.writerow(csv_row(prospect, columns, tier, index))


def render_meters(dimensions: dict[str, Any]) -> str:
    parts = []
    for key, label in DIMENSION_LABELS.items():
        try:
            value = max(0.0, min(5.0, float(dimensions.get(key, 0))))
        except (TypeError, ValueError):
            value = 0.0
        parts.append(
            f'<div class="meter"><span>{esc(label)}</span>'
            f'<div class="bar"><i style="width:{value * 20:.0f}%"></i></div>'
            f"<b>{value:g}</b></div>"
        )
    return f'<div class="meters">{"".join(parts)}</div>'


def identity(prospect: dict[str, Any]) -> tuple[str, str, bool]:
    """Title, subtitle, and whether the company is unknown.

    A report whose every row reads 'not identified' is unusable, so an
    unidentified company falls back to the platform handle.
    """
    company = str(prospect.get("company") or "").strip()
    person = str(prospect.get("person") or "").strip()
    role = str(prospect.get("role") or "").strip()
    handle = str(prospect.get("handle") or "").strip()

    if has_company(prospect):
        return company, " · ".join(x for x in (person, role) if x), False

    title = handle or person or "Unidentified prospect"
    if handle and person and person.lstrip("u/").lower() != handle.lstrip("u/").lower():
        sub = " · ".join(x for x in (person, role) if x)
    else:
        sub = role
    return title, sub, True


def render_card(prospect: dict[str, Any], index: int, review: bool = False) -> str:
    score = round(prospect.get("_score", 0))
    age = prospect.get("_age")
    band_label, band, glyph = age_band(age)
    age_text = "undated" if age is None else f"{age}d"
    title, subtitle, anonymous = identity(prospect)

    source = safe_url(prospect.get("source_url"))
    channel = safe_url(prospect.get("channel_url")) or source
    channel_label = str(prospect.get("suggested_channel") or "Contact").strip() or "Contact"
    source_host = urlparse(str(prospect.get("source_url") or "")).netloc.replace("www.", "") or "no url"
    source_title = str(prospect.get("source_title") or prospect.get("source_type") or "source").strip()

    reach = (
        f'<a class="go main" href="{channel}" target="_blank" rel="noreferrer">'
        f'<div><span class="lab">Reach via</span><b>{esc(channel_label)}</b></div>'
        f'<span class="arw">&#8599;</span></a>'
        if channel
        else f'<span class="go dead"><div><span class="lab">Reach via</span>'
        f"<b>{esc(channel_label)}</b></div></span>"
    )
    src = (
        f'<a class="go" href="{source}" target="_blank" rel="noreferrer" title="{esc(source_title)}">'
        f'<div><span class="lab">Source</span><b>{esc(source_host)}</b></div>'
        f'<span class="arw">&#8599;</span></a>'
        if source
        else '<span class="go dead"><div><span class="lab">Source</span><b>no usable url</b></div></span>'
    )

    readiness = str(prospect.get("purchase_readiness") or "").strip()
    r_label, r_class = READINESS_LABELS.get(readiness, (readiness or "Unrated", ""))
    signal_type = str(prospect.get("signal_type") or "").strip()
    channel_fit = str(prospect.get("channel_fit") or "").strip()

    tags = [f'<span class="tag {r_class}">{esc(r_label)}</span>']
    if signal_type:
        tags.append(f'<span class="tag">{esc(SIGNAL_TYPE_LABELS.get(signal_type, signal_type))}</span>')
    if prospect.get("verification") == "signal_confirmed":
        tags.append('<span class="tag ok">Source opened &amp; confirmed</span>')
    else:
        tags.append('<span class="tag">Needs your check</span>')
    if anonymous:
        tags.append('<span class="tag anon">Company not identified</span>')
    if channel_fit == "questionable":
        tags.append('<span class="tag warn">Check the contact route</span>')
    elif channel_fit == "inappropriate":
        tags.append('<span class="tag warn">No suitable contact route</span>')

    # What kind of route this is, named on the card. "Reach via: new-supplier
    # registration" read as a positive when it is a queue with a waiting list.
    route = str(prospect.get("_route") or "direct")
    if route == "procurement":
        tags.append('<span class="tag warn">Procurement queue, not a conversation</span>')
    elif route == "restricted":
        tags.append('<span class="tag warn">Route is for applicants, press or support</span>')

    still_open = " ".join(
        x for x in (
            str(prospect.get("still_open_date") or "").strip(),
            str(prospect.get("still_open_quote") or "").strip(),
        ) if x
    )
    boxes = [
        ("Why it fits", prospect.get("why_fit")),
        ("Why now", prospect.get("why_now")),
        ("Can they buy", prospect.get("commercial_note")),
        ("What the contact page says", prospect.get("channel_evidence")),
        ("Check before contact", prospect.get("caution")),
        ("Inferred, not stated", prospect.get("inference")),
        ("Trigger", prospect.get("trigger")),
        ("Still open", still_open),
    ]
    grid = "".join(
        f'<div><span class="lab">{esc(t)}</span><p>{esc(v)}</p></div>'
        for t, v in boxes
        if str(v or "").strip()
    )
    quote = str(prospect.get("evidence_quote") or "").strip()
    quote_html = f'<div class="quo"><span class="lab">Quoted from the page</span><p>{esc(quote)}</p></div>' if quote else ""
    opener = str(prospect.get("opener") or "").strip()
    opener_html = (
        f'<div class="open"><span class="lab">Draft opener, not sent</span><p>{esc(opener)}</p></div>'
        if opener
        else ""
    )

    # Only pages that corroborate the signal. The contact page is not a second
    # sighting of the prospect, and rendering it as one overstates the evidence.
    own = {normalise_key(prospect.get("channel_url")), normalise_key(prospect.get("source_url"))}
    own.discard("")
    extras = [
        safe_url(u) for u in prospect.get("additional_source_urls") or []
        if normalise_key(u) not in own
    ]
    extras = [u for u in extras if u]
    extra_sources = (
        '<p class="note" style="margin:-6px 0 12px">Also seen at: '
        + ", ".join(
            f'<a href="{u}" target="_blank" rel="noreferrer">{esc(urlparse(u).netloc.replace("www.", ""))}</a>'
            for u in extras
        )
        + "</p>"
        if extras
        else ""
    )

    dimensions = prospect.get("dimensions") if isinstance(prospect.get("dimensions"), dict) else {}
    meters = []
    for key, label in DIMENSION_LABELS.items():
        try:
            value = max(0.0, min(5.0, float(dimensions.get(key, 0))))
        except (TypeError, ValueError):
            value = 0.0
        meters.append(
            f'<div><span>{esc(label)}</span><span class="bar"><i style="width:{value * 20:.0f}%"></i></span>'
            f"<b>{value:g}</b></div>"
        )

    flags = []
    if age is not None and age <= 30:
        flags.append("fresh")
    if readiness in {"direct", "strong"}:
        flags.append("ready")
    if score >= 80:
        flags.append("top")
    if anonymous:
        flags.append("anon")

    return f"""
      <article class="card{' rev' if review else ''}" data-flags="{' '.join(flags)}">
        <div class="chead">
          <div class="idx">{index:02d}</div>
          <div class="who">
            <h3>{esc(title)}</h3>
            {f'<p class="sub">{esc(subtitle)}</p>' if subtitle else ''}
            <div class="tags">{''.join(tags)}</div>
          </div>
          <div class="rt">
            <span class="age {band}"><i>{glyph}</i>{esc(age_text)} {esc(band_label)}</span>
            <div class="big"><b>{score}</b><em>score</em></div>
          </div>
        </div>
        <div class="cta">{reach}{src}</div>
        {extra_sources}
        <div class="sig"><span class="lab">Public signal</span><p>{esc(prospect.get('pain_signal', ''))}</p></div>
        {quote_html}
        <div class="grid">{grid}</div>
        {opener_html}
        <div class="mtr">{''.join(meters)}</div>
      </article>"""


def render_mix(mix: dict[str, int], total: int) -> str:
    if not total:
        return ""
    palette = ["var(--s1)", "var(--s2)", "var(--s3)", "var(--s4)", "var(--s5)"]
    items = list(mix.items())[:4]
    rest = total - sum(count for _, count in items)
    if rest > 0:
        items.append(("other", rest))
    segs, keys = [], []
    for i, (name, count) in enumerate(items):
        colour = palette[min(i, len(palette) - 1)]
        segs.append(f'<span style="flex:{count};background:{colour}"></span>')
        keys.append(
            f'<span><i style="background:{colour}"></i>{esc(name.replace("_", " "))} <b>{count}</b></span>'
        )
    return (
        '<div class="mix"><span class="lab">Where the shortlist came from</span>'
        f'<div class="mixbar">{"".join(segs)}</div>'
        f'<div class="mixkey">{"".join(keys)}</div></div>'
    )


def build_html(data: dict[str, Any], audit: dict[str, Any], shortlist: list[dict], review: list[dict]) -> str:
    meta = data.get("meta") if isinstance(data.get("meta"), dict) else {}
    icp = data.get("icp") if isinstance(data.get("icp"), dict) else {}
    plan = data.get("outreach_plan") if isinstance(data.get("outreach_plan"), dict) else {}
    counts = audit["verification_counts"]
    coverage = audit["coverage"]
    ok = audit["passed"]

    cards = "".join(render_card(p, i) for i, p in enumerate(shortlist, 1))
    review_cards = "".join(render_card(p, i, review=True) for i, p in enumerate(review, 1))
    patterns = "".join(
        f'<div class="pcard"><em>{esc(p.get("count", ""))} prospects</em>'
        f'<h3>{esc(p.get("title", "Repeated signal"))}</h3><p>{esc(p.get("insight", ""))}</p></div>'
        for p in dicts(data.get("patterns"))
    )
    plan_cards = "".join(
        f'<div class="pcard"><h3>{esc(title)}</h3><p>{esc(plan.get(key, ""))}</p></div>'
        for key, title in (
            ("angle", "Angle"),
            ("first_step", "First step"),
            ("follow_up", "Follow up"),
            ("success", "Success signal"),
        )
        if str(plan.get(key) or "").strip()
    )
    dropped_rows = "".join(
        f'<tr><td>{esc(d.get("company") or d.get("handle") or d.get("name", ""))}</td>'
        f'<td>{esc(d.get("reason", ""))}</td>'
        f'<td style="word-break:break-all">{esc(d.get("source_url", ""))}</td></tr>'
        for d in dicts(data.get("dropped"))
    )
    limits = "".join(f"<li>{esc(x)}</li>" for x in as_list(data.get("limits")))
    disq = "".join(f"<li>{esc(x)}</li>" for x in as_list(icp.get("disqualifiers")))
    assume = "".join(f"<li>{esc(x)}</li>" for x in as_list(icp.get("assumptions")))
    product_url = safe_url(meta.get("product_url"))
    product = esc(meta.get("product") or "Not specified")
    product_html = (
        f'<a href="{product_url}" target="_blank" rel="noreferrer">{product}</a>' if product_url else product
    )
    fresh = sum(1 for p in shortlist if p.get("_age") is not None and p["_age"] <= 30)
    direct_routes = sum(1 for p in shortlist if str(p.get("_route") or "direct") == "direct")

    facts = [
        ("Product", product_html),
        ("Mode", f"{esc(meta.get('mode', ''))} &middot; {esc(meta.get('depth', ''))}"),
        ("Primary ICP", esc(icp.get("primary") or "Not specified")),
        ("Geography", esc(icp.get("geography") or "Not specified")),
        (
            "Price band",
            esc(icp.get("price_band") or "Not specified")
            + (
                ' <em style="font-style:normal;color:var(--crit)">assumed, not confirmed</em>'
                if str(icp.get("price_band_source") or "").strip() != "user"
                else ""
            ),
        ),
        ("Buying motion", esc(icp.get("buying_motion") or "Not specified")),
    ]
    facts_html = "".join(f'<div><span class="lab">{esc(t)}</span><p>{v}</p></div>' for t, v in facts)

    title = str(meta.get("title") or "").strip() or default_title(meta)

    # A passing audit is a process fact, not a finding, and it passes on almost
    # every run because the builder refuses to write files otherwise. It lives
    # in brief.md. A failing audit is the most important thing on the page.
    alarm = ""
    if not ok:
        items = "".join(f"<li>{esc(x)}</li>" for x in audit["errors"][:6])
        more = (
            f"<p>and {len(audit['errors']) - 6} more. See brief.md for the full audit.</p>"
            if len(audit["errors"]) > 6
            else ""
        )
        alarm = (
            '<section class="alarm"><h2>Audit failed. Do not work this list.</h2>'
            f"<p>{len(audit['errors'])} errors. These artifacts were built with --force "
            "and the shortlist below has not passed its checks.</p>"
            f"<ul>{items}</ul>{more}</section>"
        )

    top_html = ""
    if shortlist:
        top = shortlist[0]
        top_title = identity(top)[0]
        top_age = "undated" if top.get("_age") is None else f"{top['_age']} days old"
        top_html = (
            '<section class="top">'
            '<div><span class="lab">Start here</span>'
            f"<h2>{esc(top_title)}</h2>"
            f'<p>{esc(top.get("why_now") or top.get("pain_signal", ""))}</p></div>'
            f'<div class="n">{round(top.get("_score", 0))}<em>{esc(top_age)}</em></div>'
            "</section>"
        )

    empty_short = (
        '<div class="card"><p>No prospect cleared verification and the recency cutoff. '
        "That is a result, not an error.</p></div>"
    )

    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<title>{esc(title)}</title>
<style>{CSS}</style>
</head>
<body>
<header class="appbar"><div class="wrap">
  <div class="mark"><i></i> Lead Signal Scout</div>
  <div class="crumb">{esc(meta.get('product') or '')} &middot; {esc(meta.get('generated_at') or '')}</div>
  <div class="spacer"></div>
  <button class="btn" type="button" onclick="window.print()">Export PDF</button>
</div></header>

<div class="wrap">
  {alarm}
  <div class="hero">
    <h1>{esc(title)}</h1>
    <p class="verdict">{esc(data.get('verdict') or 'No verdict supplied.')}</p>

    <div class="tiles">
      <div class="tile"><span class="lab">Pages opened</span><strong>{coverage['opened']}</strong><em>of {coverage['surfaced']} results found</em></div>
      <div class="tile"><span class="lab">Candidates</span><strong>{audit['candidates']}</strong><em>written up and checked</em></div>
      <div class="tile"><span class="lab">Shortlist</span><strong>{len(shortlist)}</strong><em>{fresh} under 30 days</em></div>
      <div class="tile"><span class="lab">Reachable directly</span><strong>{direct_routes}</strong><em>of {len(shortlist)}, rest are queues</em></div>
      <div class="tile"><span class="lab">Needs review</span><strong>{len(review)}</strong><em>old, undated or unqualified</em></div>
      <div class="tile"><span class="lab">Dropped</span><strong>{audit['dropped'] + counts['unverified']}</strong><em>source not confirmed</em></div>
      <div class="tile"><span class="lab">Signal age</span><strong>{audit['age_median']}d</strong><em>median, {audit['age_min']} to {audit['age_max']}</em></div>
      <div class="tile"><span class="lab">Held to qualify</span><strong>{audit['unqualified']}</strong><em>pain, budget, company or channel</em></div>
    </div>

    {render_mix(audit.get('family_mix', {}), len(shortlist))}
    <div class="facts">{facts_html}</div>
  </div>

  {top_html}

  <h2 class="sec">Shortlist</h2>
  <p class="note">Every card was found on a page opened and read in this run, dated, and inside the
  {audit['max_age_days']}-day cutoff. Openers are drafts; nothing has been sent.</p>
  <div class="filters">
    <button class="chip" data-filter="all" aria-pressed="true">All {len(shortlist)}</button>
    <button class="chip" data-filter="fresh" aria-pressed="false">Under 30 days</button>
    <button class="chip" data-filter="ready" aria-pressed="false">Ready to buy</button>
    <button class="chip" data-filter="top" aria-pressed="false">Score 80+</button>
  </div>
  <div id="shortlist">{cards or empty_short}</div>

  <h2 class="sec">Needs review</h2>
  <p class="note">Real pages that missed one gate: past the cutoff, undated, hedged evidence, or inferred
  attribution. Their age is shown so you can judge for yourself.</p>
  <div>{review_cards or '<div class="card"><p>Nothing in the review tier.</p></div>'}</div>

  <h2 class="sec">Repeated patterns</h2>
  <p class="note">Behaviour seen across multiple prospects, and what to do about it.</p>
  <div class="cards">{patterns or '<div class="pcard"><p>No repeated patterns identified.</p></div>'}</div>

  <h2 class="sec">Seven-day manual plan</h2>
  <div class="cards">{plan_cards or '<div class="pcard"><p>No plan supplied.</p></div>'}</div>

  <h2 class="sec">Dropped</h2>
  <p class="note">Candidates removed because their source could not be opened or confirmed.</p>
  <table class="plain"><tr><th>Name</th><th>Reason</th><th>Source</th></tr>
  {dropped_rows or '<tr><td colspan="3">Nothing dropped.</td></tr>'}</table>

  <div class="limits">
    <h3>Read this before contacting anyone</h3>
    <ul>{limits or '<li>Potential customers inferred from public signals, not confirmed buyers.</li>'}</ul>
    {'<h3>Disqualifiers applied</h3><ul>' + disq + '</ul>' if disq else ''}
    {'<h3>Unconfirmed assumptions</h3><ul>' + assume + '</ul>' if assume else ''}
  </div>

  <footer>
    <span>Generated {esc(meta.get('generated_at') or dt.date.today().isoformat())}
      &middot; skill {esc(meta.get('skill_version') or 'unversioned')}
      &middot; {coverage['queries']} queries across {coverage['families']} source families
      &middot; {coverage['opened']} pages opened, {coverage['effective_buckets']} of {coverage['buckets']} buckets kept anything
      &middot; {audit['max_age_days']}-day recency cutoff
      &middot; audit in brief.md
      &middot; {esc(meta.get('search_scope') or '')}</span>
    <span>Public signals only. Outreach is never sent automatically.</span>
  </footer>
</div>
<script>{SCRIPT}</script>
</body>
</html>"""


def build_brief(data: dict[str, Any], audit: dict[str, Any], shortlist: list[dict], review: list[dict]) -> str:
    meta = data.get("meta") if isinstance(data.get("meta"), dict) else {}
    icp = data.get("icp") if isinstance(data.get("icp"), dict) else {}
    plan = data.get("outreach_plan") if isinstance(data.get("outreach_plan"), dict) else {}
    counts = audit["verification_counts"]

    def age_text(prospect: dict[str, Any]) -> str:
        age = prospect.get("_age")
        return "undated" if age is None else f"{age}d"

    lines = [
        f"# {meta.get('title') or 'Lead Signal Scout'}",
        "",
        f"**Verdict.** {data.get('verdict') or 'No verdict supplied.'}",
        "",
        "## Audit",
        "",
        "```",
        format_report(audit),
        "```",
        "",
        f"{audit['coverage']['surfaced']} results surfaced, {audit['coverage']['opened']} pages opened, "
        f"{audit['candidates']} candidates written up, {counts['signal_confirmed']} confirmed on the page, "
        f"{len(review)} needing review, {audit['dropped'] + counts['unverified']} dropped. "
        f"Shortlist ages run {audit['age_min']} to {audit['age_max']} days against a "
        f"{audit['max_age_days']}-day cutoff.",
        "",
        "## ICP",
        "",
        f"- **Primary:** {icp.get('primary', 'Not specified')}",
        f"- **Adjacent:** {icp.get('adjacent', 'Not specified')}",
        f"- **Buyer / user:** {icp.get('buyer', 'Not specified')} / {icp.get('user', 'Not specified')}",
        f"- **Trigger:** {icp.get('trigger', 'Not specified')}",
        f"- **Geography:** {icp.get('geography', 'Not specified')}",
        f"- **Price band:** {icp.get('price_band', 'Not specified')}"
        + ("" if str(icp.get("price_band_source") or "") == "user" else " **(assumed by this run, not confirmed)**"),
        f"- **Buying motion:** {icp.get('buying_motion', 'Not specified')}",
    ]

    for title, key in (("Disqualifiers", "disqualifiers"), ("Unconfirmed assumptions", "assumptions")):
        values = as_list(icp.get(key))
        if values:
            lines += ["", f"**{title}**", ""] + [f"- {v}" for v in values]

    lines += ["", "## Shortlist", ""]
    if shortlist:
        lines += [
            "| # | Company | Person | Age | Score | Source | Reach via |",
            "| --- | --- | --- | --- | --- | --- | --- |",
        ]
        for index, p in enumerate(shortlist, 1):
            source = p.get("source_url", "")
            channel = p.get("channel_url") or source
            title, subtitle, anonymous = identity(p)
            flag = " *(company not identified)*" if anonymous else ""
            lines.append(
                f"| {index} | **{title}**{flag} | {subtitle or '-'} "
                f"| {age_text(p)} | {round(p.get('_score', 0))} "
                f"| [{p.get('source_type', 'source')}]({source}) "
                f"| [{p.get('suggested_channel', 'contact')}]({channel}) |"
            )
        lines += ["", "### Signals and openers", "", "*Drafts only. Nothing has been sent.*", ""]
        for index, p in enumerate(shortlist, 1):
            title, subtitle, _ = identity(p)
            who = f" ({subtitle})" if subtitle else ""
            lines += [
                f"**{index}. {title}{who}** · {age_text(p)} old · score {round(p.get('_score', 0))}",
                "",
                f"{p.get('pain_signal', '')}",
                "",
                f"- Source: {p.get('source_url', '')}",
                f"- Reach via: {p.get('suggested_channel', '')} {p.get('channel_url') or ''}".rstrip(),
            ]
            if str(p.get("opener") or "").strip():
                lines += ["", f"> {p['opener']}"]
            lines.append("")
    else:
        lines.append("No prospect cleared verification and the recency cutoff in this run.")

    if review:
        lines += ["", "## Needs review", "", "Real pages that missed one gate. Check before treating as leads.", ""]
        for p in review:
            reason = p.get("caution") or "weaker evidence"
            lines.append(
                f"- **{identity(p)[0]}** ({age_text(p)}, score {round(p.get('_score', 0))}) "
                f"- {reason} - {p.get('source_url', '')}"
            )

    patterns = dicts(data.get("patterns"))
    if patterns:
        lines += ["", "## Repeated patterns", ""]
        lines += [f"- **{p.get('title', '')}** ({p.get('count', '?')}) - {p.get('insight', '')}" for p in patterns]

    if plan:
        lines += [
            "",
            "## Seven-day manual plan",
            "",
            f"- **Angle:** {plan.get('angle', '')}",
            f"- **First step:** {plan.get('first_step', '')}",
            f"- **Follow up:** {plan.get('follow_up', '')}",
            f"- **Success signal:** {plan.get('success', '')}",
        ]

    dropped = dicts(data.get("dropped"))
    if dropped:
        lines += ["", "## Dropped", ""]
        lines += [
            f"- **{d.get('company') or d.get('handle') or d.get('name', '')}** - {d.get('reason', '')}"
            for d in dropped
        ]

    lines += ["", "## Limits", ""]
    lines += [f"- {x}" for x in as_list(data.get("limits"))] or [
        "- Potential customers inferred from public signals, not confirmed buyers."
    ]
    lines += ["", "*Public signals only. Outreach is never sent automatically.*", ""]
    return "\n".join(lines)


LEDGER_TTL_DAYS = 180


def update_ledger(
    path: Path,
    shortlist: list[dict],
    review: list[dict],
    today: dt.date,
    ttl_days: int = LEDGER_TTL_DAYS,
) -> dict[str, int]:
    """Remember who has been surfaced, without burying them forever.

    A company suppressed on its first weak sighting can post a far stronger
    signal months later. Recording last_seen and the signal types lets a later
    run decide to resurface rather than silently dropping it.
    """
    ledger: dict[str, Any] = {"schema_version": SCHEMA_VERSION, "ttl_days": ttl_days, "seen": []}
    corrupt = False
    if path.exists():
        try:
            loaded = json.loads(path.read_text(encoding="utf-8"))
            if isinstance(loaded, dict) and isinstance(loaded.get("seen"), list):
                ledger["seen"] = [x for x in loaded["seen"] if isinstance(x, dict)]
                ledger["ttl_days"] = loaded.get("ttl_days", ttl_days)
            else:
                corrupt = True
        except json.JSONDecodeError:
            corrupt = True

    if corrupt:
        # Never silently reset someone's history: park it and start clean.
        backup = path.with_suffix(".corrupt.json")
        path.replace(backup)
        print(f"Ledger at {path} was unreadable. Moved to {backup.name} rather than overwriting it.")

    by_key = {normalise_key(x.get("dedupe_key")): x for x in ledger["seen"] if x.get("dedupe_key")}
    stamp = today.isoformat()
    added = updated = 0

    for prospect in shortlist + review:
        key = normalise_key(prospect.get("dedupe_key"))
        if not key:
            continue
        entry = by_key.get(key)
        signal_type = str(prospect.get("signal_type") or "").strip()
        source_url = str(prospect.get("source_url") or "").strip()
        if entry is None:
            by_key[key] = {
                "dedupe_key": key,
                "company": prospect.get("company", ""),
                "handle": prospect.get("handle", ""),
                "person": prospect.get("person", ""),
                "first_seen": stamp,
                "last_seen": stamp,
                "last_score": round(prospect.get("_score", 0)),
                "signal_types": [signal_type] if signal_type else [],
                "source_urls": [source_url] if source_url else [],
            }
            added += 1
        else:
            entry["last_seen"] = stamp
            entry["last_score"] = round(prospect.get("_score", 0))
            types = entry.setdefault("signal_types", [])
            if signal_type and signal_type not in types:
                types.append(signal_type)
            urls = entry.setdefault("source_urls", [])
            if source_url and source_url not in urls:
                urls.append(source_url)
            updated += 1

    ledger["seen"] = sorted(by_key.values(), key=lambda x: x.get("last_seen", ""), reverse=True)
    ledger["ttl_days"] = ttl_days
    ledger["updated_at"] = stamp
    path.write_text(json.dumps(ledger, indent=2) + "\n", encoding="utf-8")
    return {"added": added, "updated": updated, "total": len(ledger["seen"])}


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path, help="Path to run.json")
    parser.add_argument("output_dir", type=Path, help="Directory to write artifacts into")
    parser.add_argument("--force", action="store_true", help="Build even when the audit fails")
    parser.add_argument("--today", default=None, help="Override today's date as YYYY-MM-DD")
    args = parser.parse_args()

    try:
        data = json.loads(args.input.read_text(encoding="utf-8"))
    except FileNotFoundError:
        raise SystemExit(f"Input file not found: {args.input}")
    except json.JSONDecodeError as exc:
        raise SystemExit(f"Invalid JSON in {args.input}: {exc}")
    if not isinstance(data, dict):
        raise SystemExit("Top level of run.json must be an object.")

    meta = data.get("meta") if isinstance(data.get("meta"), dict) else {}
    today = parse_date(args.today) or parse_date(meta.get("generated_at")) or dt.date.today()

    audit = run_audit(data, today=today)
    print(format_report(audit))

    if not audit["passed"] and not args.force:
        print("\nRefusing to build. Fix every ERROR above and re-run, or pass --force to build with a FAIL banner.")
        sys.exit(1)

    shortlist, review = split_tiers(audit)
    out = args.output_dir
    out.mkdir(parents=True, exist_ok=True)

    write_csv(out / "leads.csv", OPERATIONAL_COLUMNS, shortlist, review)
    write_csv(out / "leads-full.csv", FULL_COLUMNS, shortlist, review)
    (out / "report.html").write_text(build_html(data, audit, shortlist, review), encoding="utf-8")
    (out / "brief.md").write_text(build_brief(data, audit, shortlist, review), encoding="utf-8")
    ledger = update_ledger(out / "ledger.json", shortlist, review, today)

    print("")
    for name in ("leads.csv", "leads-full.csv", "report.html", "brief.md", "ledger.json"):
        print(f"Wrote {(out / name).resolve()}")
    print(
        f"Ledger: {ledger['added']} new, {ledger['updated']} updated, "
        f"{ledger['total']} tracked. Entries older than {LEDGER_TTL_DAYS} days may resurface."
    )


if __name__ == "__main__":
    main()
