# Output Schema

One JSON file drives everything. Write `run.json`, audit it, then build the artifacts.

```bash
python3 <skill-dir>/scripts/validate_run.py run.json        # must print PASS before continuing
python3 <skill-dir>/scripts/build_outputs.py run.json outputs/
```

`<skill-dir>` is the directory this skill was loaded from, used as an absolute path. A path relative to the working directory will not find the scripts.

`build_outputs.py` writes five files: `leads.csv` (the operational list you work through), `leads-full.csv` (every field, for audit), `report.html`, `brief.md`, and an updated `ledger.json`. Return absolute paths in the final response.

`run.json` itself is the sixth artifact and the source of truth. Keep it beside the others.

The audit result appears in `brief.md`, not in `report.html`. A passing audit is a process fact and it passes on nearly every run, so it does not earn space on a page whose job is to show prospects. A failing audit takes the top of the report in red, because then the artifacts should not exist.

A complete worked run that passes the audit cleanly is bundled at `assets/example-run.json`. Read it when the shape of a field is unclear, and copy its level of specificity rather than its content.

## Required fields

`meta.schema_version`, `meta.mode`, `meta.depth`, `weights`, `icp.price_band_source` and `coverage.pages_opened`. Every prospect requires `company`, `dedupe_key`, `source_url`, `verification`, `dimensions` (all six), `score`, `signal_type`, `purchase_readiness`, `channel_fit` and `date_basis`.

A `signal_confirmed` prospect additionally requires `fetched: true`, `fetched_at`, `final_url` and `evidence_quote`. A shortlisted prospect requires a known age (an exact `signal_date` or a `signal_age_days`) and, when its `channel_fit` is `valid`, a `channel_evidence` quote from the contact page.

A query that surfaced three or more results and kept nothing requires a `note` saying why, written after opening one of them.

A run that examined candidates and shortlisted none is valid. Record what you rejected in `dropped` and the audit passes.

## Schema

```json
{
  "meta": {
    "schema_version": "2.3",
    "skill_version": "2.3.1",
    "title": "Early customers for Dunnly",
    "product": "Dunnly",
    "product_url": "https://www.example.com",
    "mode": "discovery",
    "depth": "standard",
    "generated_at": "2026-08-19",
    "max_age_days": 120,
    "max_family_share": 0.5,
    "search_scope": "Public English-language sources, UK and Ireland, last 12 months",
    "verification": "enabled"
  },
  "weights": {
    "pain_strength": 28,
    "product_fit": 22,
    "commercial_fit": 10,
    "timing": 14,
    "reachability": 13,
    "evidence_quality": 13
  },
  "icp": {
    "primary": "Independent fitness and wellness studios billing 50 to 400 members on recurring subscriptions",
    "buyer": "Studio owner",
    "trigger": "Failed payment volume rising after a price change or a card-network update",
    "price_band": "40 to 120 per month, self-serve",
    "price_band_source": "user",
    "buying_motion": "self-serve",
    "geography": "United Kingdom and Ireland",
    "disqualifiers": [
      "Already on an all-in-one platform with built-in dunning",
      "Fewer than 30 active recurring members",
      "Bills annually in advance with no recurring failures",
      "Stated budget below the 40 per month entry price"
    ],
    "assumptions": [
      "Geography inferred from pricing shown in GBP; the user did not confirm it",
      "Price band inferred from the public pricing page; no enterprise tier was visible"
    ]
  },
  "exclusions": [
    "existingcustomer.example.net",
    "competitor.example.org"
  ],
  "verdict": "Four studios described the same workflow on pages we opened and dated: chasing a failed subscription payment by hand, in a weekly batch. Two of them asked publicly for something better. Lead with the lost Monday morning rather than the recovered revenue.",
  "coverage": {
    "pages_opened": 26,
    "queries": [
      {
        "bucket": "explicit_demand",
        "family": "forums",
        "query": "studio owner looking for tool to chase failed memberships",
        "results": 6,
        "kept": 2
      },
      {
        "bucket": "comparison",
        "family": "review_sites",
        "query": "billing platform vs membership platform for small studios",
        "results": 3,
        "kept": 0,
        "note": "Opened the top result: a vendor-written comparison page. Nothing attributable to a named studio, so nothing to verify."
      }
    ]
  },
  "prospects": [
    {
      "company": "Northgate Pilates",
      "handle": "",
      "person": "Sam Okoro",
      "role": "Owner",
      "dedupe_key": "northgatepilates.example.co.uk",
      "type": "Company",
      "signal_type": "direct_request",
      "purchase_readiness": "direct",
      "channel_fit": "valid",
      "verification": "signal_confirmed",
      "fetched": true,
      "fetched_at": "2026-08-19",
      "final_url": "https://forum.example.com/t/failed-payments/1842",
      "score": 97,
      "dimensions": {
        "pain_strength": 5,
        "product_fit": 5,
        "commercial_fit": 5,
        "timing": 5,
        "reachability": 5,
        "evidence_quality": 4
      },
      "pain_signal": "Chases failed direct debits by hand every Monday in a spreadsheet, and puts the cost at four hours a week.",
      "evidence_quote": "I'm still doing this in a spreadsheet every Monday morning and it eats half my day.",
      "inference": "I inferred that no automated retry is running; the post never names their billing tool.",
      "why_fit": "The product runs the retry and reminder sequence the post describes doing by hand.",
      "why_now": "Still unanswered by anyone in the thread.",
      "commercial_note": "Owner posts under their own name and the studio bills roughly 200 members, which sits in the middle of the price band.",
      "trigger": "",
      "still_open_date": "",
      "still_open_quote": "",
      "still_open_source_url": "",
      "additional_source_urls": [],
      "source_title": "How do you all handle failed payments?",
      "source_url": "https://forum.example.com/t/failed-payments/1842",
      "source_type": "Public forum thread",
      "source_family": "forums",
      "signal_date": "2026-08-13",
      "signal_age_days": 6,
      "date_basis": "visible_date",
      "suggested_channel": "Reply in the thread",
      "channel_url": "https://forum.example.com/t/failed-payments/1842",
      "channel_evidence": "Reply box is open under the last post; the thread carries no lock or solved marker.",
      "opener": "You said the Monday spreadsheet eats half your day. We run the retry and the reminder automatically for studios on Stripe or GoCardless. Is that still how you're doing it?",
      "caution": "Six days old, so the workflow is almost certainly still manual. Reply in the thread rather than messaging privately."
    }
  ],
  "dropped": [
    {
      "company": "Selby Fitness",
      "handle": "",
      "reason": "unverified: source URL returned 404",
      "source_url": "https://forum.example.com/t/removed-thread/1201"
    }
  ],
  "patterns": [
    {
      "title": "Owners batch the chase into Mondays",
      "count": 4,
      "insight": "Nobody handles a failed payment when it happens. It piles up and costs a morning. Sell back the morning, not the recovered revenue."
    }
  ],
  "outreach_plan": {
    "angle": "Offer to run one dunning cycle by hand before asking anyone to adopt software. The pain is a lost Monday, so take the Monday.",
    "first_step": "Reply in-thread to Northgate and message Harbour, one question each, grounded in what they wrote. No pitch, no link.",
    "follow_up": "Only after they confirm the chase is still manual, run one cycle by hand and report the amount recovered.",
    "success": "Three replies, two calls, one studio agreeing to a manual cycle within seven days."
  },
  "limits": [
    "These are potential customers inferred from public signals. None has expressed interest or consented to contact.",
    "Verification means the run recorded a fetch, a resolved URL and a quote from the page. It is a record of what the agent did, not independent proof."
  ]
}
```

## Field notes

**Run**

- **`meta.title`** - optional. Left empty, the builder derives one from the mode; see `writing-rules.md` for the patterns. A title that says "early customers" on a `pipeline` run is worse than no title.
- **`meta.schema_version`** - required, currently `2.3`. The validator rejects anything else with a single clear error rather than twenty downstream ones.
- **`icp.price_band_source`** - required, `user` or `assumed`. Whether the price band came from the user or from this run. An `assumed` band cannot score `commercial_fit` below 3 on price grounds and cannot disqualify anyone; see `intake.md`.
- **`icp.buying_motion`** - `self-serve`, `founder-led`, `inside-sales`, `enterprise` or `unknown`. What `commercial_fit` is scored against. With `unknown`, company size is not evidence of ability to buy.

**Identity**

- **`company`** - who would buy. Required. When no company is visible, use the literal `not identified` and fill `handle`. Never promote a personal handle into a company name.
- **`handle`** - the platform username exactly as the platform displays it, including its prefix: `u/andrewfig` on Reddit, `@name` elsewhere. **Required whenever `company` is `not identified`.** The outputs lead with the handle in that case, because a report whose every row reads "not identified" tells the reader nothing.
- **`person`** and **`role`** - who posted, and their job if the page shows it. Optional, but the outputs lead with company and show the person beneath, so fill them when visible.

**Dating**

- **`signal_date`** - exact date as `YYYY-MM-DD`, or the literal `date unavailable`. Never estimate.
- **`signal_age_days`** - integer days old. Required whenever `signal_date` is not exact and a relative age was visible. The auditor computes an effective age from `signal_date` first and falls back to this.
- **`meta.max_age_days`** - the shortlist cutoff, default 120. Lower it for hiring and vendor-search signals.
- **`date_basis`** - how the age was established: `visible_date`, `relative_timestamp`, `url_encoded_timestamp` or `unknown`. The report shows it, so "3 days old" is not confused with "we saw an exact date".
- **`trigger`** - a named event, separate from the signal itself, that makes the product relevant now: announced funding, a published price change, an open role for the workflow owner, a migration, a regulatory date. Restating the signal ("open request for 50 posts") is not a trigger, and because a trigger raises the timing ceiling, doing that inflates the score. Leave it empty when there is none.
- **`still_open_date`, `still_open_quote`, `still_open_source_url`** - all three together are the only thing that lets an entry past `max_age_days`. A date, a quote and a URL. Free text was too easy to satisfy: "no closed update was visible" is absence of evidence, and an abandoned request looks exactly like a live one. The quote has to be something a person wrote: a run once satisfied this with the word "Solliciteren", the Dutch label on a LinkedIn Apply button, which proves the page rendered and nothing else. The auditor rejects button labels and quotes under 25 characters.
- **`meta.max_family_share`** - the share of the shortlist from a single source family or domain at which the auditor warns. Advisory, default 0.5, compared inclusively.

**Qualification**

- **`signal_type`** - what the page shows them doing. One of `direct_request`, `vendor_search`, `product_evaluation`, `switching`, `pain_expressed`, `capacity_gap`, `hiring`, `business_trigger`. Use `business_trigger` for an event that makes the product relevant while the prospect has stated no problem, and pair it with a named `trigger`. It exists so a real event has an honest label instead of being filed as pain. **A page advertising for a freelancer, contractor or employee is `hiring`, not `direct_request`**, however precisely the work matches the product: they are selecting a person. See the table in `scoring.md`.
- **`purchase_readiness`** - how close that is to buying: `direct`, `strong`, `adjacent`, `speculative`. Separate from `signal_type` because someone hiring has real intent and no intent to buy software. `direct` needs `commercial_fit` of 4 or more, `strong` needs 3.
- **`channel_fit`** - `valid`, `questionable` or `inappropriate`. Caps reachability at 3 and 1 respectively; `inappropriate` keeps the prospect out of the shortlist. An applicant form is not a sales channel, and neither is a press contact or a supplier registration portal.
- **`channel_evidence`** - a short quote or the on-page heading showing who the contact route is for. **Required on any shortlisted prospect whose `channel_fit` is `valid`.** Writing a label costs nothing; quoting the page costs a fetch, which is the point. The auditor reads this quote as well as the URL: applicant wording in it ("resume", "candidates", "cover letter") fails a `valid` channel and fails a `direct_request` label, because a route collecting applications belongs to someone hiring. A request for a portfolio or work samples raises a warning rather than an error, since a buyer vetting a vendor asks for those too.
- **`commercial_note`** - one or two sentences on whether they can actually buy: budget, buying motion, authority. This is what `commercial_fit` is scored from. Company size is not an answer to it.

**Provenance**

- **`fetched_at`** - the date the page was opened, exact.
- **`final_url`** - the URL that actually resolved, after redirects. Often the same as `source_url`; different when the source redirected.
- **`additional_source_urls`** - other pages showing the same **signal**. The report renders them as "Also seen at", so a reader takes them as corroboration. The contact page is not corroboration, and neither is the source URL repeated. Leave the list empty when there is no second sighting; the auditor warns when it echoes `channel_url` or `source_url`, and the builder filters those out.

**Verification and scoring**

- **`verification`** - `signal_confirmed`, `url_ok` or `unverified`. See `verification.md`.
- **`score`** - report it, but the auditor recomputes it from `dimensions` and `weights` and fails on a gap over 2 points. Do not hand-adjust a score to move a prospect up.
- **`evidence_quote`** - verbatim and short, from the fetched page only. Omit rather than paraphrase into it.
- **`inference`** - everything you concluded that the page does not state. Keeping this separate from `pain_signal` is what makes the output honest.

**Contact**

- **`suggested_channel`** - the human label, such as "Reply in the existing thread".
- **`channel_url`** - where the founder actually goes to make contact. Often the same as `source_url`, but a company contact form or a profile page when the source is a job listing or a review. The outputs show this as a primary action, so fill it.

**Bookkeeping**

- **`dropped`** - keep it. A run showing what it discarded and why is more trustworthy than one showing only survivors.
- **`coverage.queries`** - every query including zero-result ones. The auditor measures depth floors against this.
- **`coverage.queries[].note`** - why a query that surfaced results kept nothing. Required at three or more results with zero kept, and written after opening one of them.
- **`coverage.pages_opened`** - required. Every distinct page opened in the run, including ones that never became candidates. This is the number that keeps the rest honest: without it, a run that surfaced 75 results and read 10 reports the same coverage as one that read all 75.

Write all prose fields against [writing-rules.md](writing-rules.md).

## Tiers

Tiers are derived, not declared:

- **Shortlist** - `signal_confirmed`, score 50 or above, age known and within `max_age_days` (unless the three `still_open` fields say otherwise), and qualified: `pain_strength` above 1 or a named `trigger`, `commercial_fit` above 1 against a user-supplied price band, `channel_fit` not `inappropriate`, and an identified company in `b2b` or `pipeline` mode. Capped by depth.
- **Review** - anything fetched that misses one of those. Shown separately with the age and the reason visible.
- **Dropped** - `unverified`. Lives in `dropped`, counted in the report, absent from the shortlist.

## Without Python

Write `brief.md` and `leads.csv` by hand from the same field names, skip the HTML, and work the auditor's checks manually: recompute each score, confirm every shortlist entry is `signal_confirmed` with a known age inside the cutoff, check that each one has a pain score above 1 or a named trigger and a quoted `channel_evidence`, check for duplicate `dedupe_key` values, compare queries and pages opened against the depth floors, note every abandoned query, and check the score spread.
