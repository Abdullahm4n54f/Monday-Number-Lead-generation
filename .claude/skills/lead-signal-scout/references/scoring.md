# Scoring

Scores exist to force a ranking you can defend, not to decorate a list. Score against the written anchors below. If a candidate does not clearly meet an anchor, it scores lower.

## Formula

```text
score = sum over dimensions of (dimension_value / 5) * weight
```

Weights come from the mode and are recorded in the run JSON. They always sum to 100. `validate_run.py` recomputes every score from the dimensions and the declared weights, and fails the run if a reported score is off by more than 2 points.

| Mode | pain | product_fit | commercial_fit | timing | reach | evidence |
|---|---|---|---|---|---|---|
| `discovery` | 28 | 22 | 10 | 14 | 13 | 13 |
| `pipeline` | 22 | 20 | 20 | 14 | 12 | 12 |
| `design-partners` | 24 | 18 | 6 | 10 | 24 | 18 |
| `b2b` | 14 | 20 | 26 | 18 | 11 | 11 |
| `community` | 28 | 18 | 8 | 14 | 22 | 10 |

These are not suggestions. The auditor checks the declared weights against the profile for the declared mode and fails on drift, because a run that claims `b2b` and scores like `community` makes the mode label meaningless.

## Anchors

Do not interpolate freely. Pick the highest anchor the evidence fully satisfies.

### pain_strength

**Whose pain.** Score the prospect organisation's own problem, in the job the product does, stated by them. Three things that look like pain and are not:

- **A problem their customers have.** A brand whose campaign is built on a consumer tension has described its audience, not itself.
- **A problem they are selling the solution to.** An agency's post about what clients get wrong is marketing.
- **A market trend they commented on.** Being quoted about where the industry is heading says nothing about their own week.

All three score 0. The test is whether the page shows this organisation, in its own words, describing something that is going wrong for it in the area the product covers. "Launched a campaign" is a fact about a company that exists. Every consumer brand launches campaigns.

| 0 | No pain expressed by the prospect. Matches the segment, or the pain described belongs to their customers or their market. |
| 1 | Generic dissatisfaction with no specifics. |
| 2 | Names a problem of their own, but states no cost, frequency or consequence. |
| 3 | Names their problem plus one concrete cost: time, money, errors, churn, headcount. |
| 4 | Recurring pain with a quantified cost, or describes a workaround they built or bought. |
| 5 | Explicitly asking for a solution, or already paying for an inadequate one, with the cost stated. |

**A score of 0 or 1 is a gate.** With no named `trigger`, the prospect stays in the review tier whatever else it scores, in every mode. A company that fits the segment and has said nothing about its own situation is a market, not a prospect, and a shortlist of those is a list of logos.

The trigger exemption exists because a real `b2b` signal is often an event rather than a complaint: announced funding, a published migration, a regulatory date, an open role that owns the workflow. Name the event in `trigger` and the prospect can pass with low pain. Restating the signal does not count; see the `timing` section.

**The failure this catches.** A press release announcing a global ad campaign, quoted as: "younger residential pros tune out marketing that feels like empty talk." That sentence describes the audience the campaign is aimed at. It is not the company saying its creative testing is slow, expensive or late. Score 0, and if the page carries no separate trigger, it does not reach the shortlist however fresh and well-attributed it is.

### commercial_fit

**Can this seller close this buyer, through the motion this seller has.** Not whether the company is large, well funded or profitable. Read `icp.price_band` and `icp.buying_motion` before scoring, and score the match between them and what the page shows. Keep it out of `product_fit`, which is only about whether the product does the job.

Both tails are wrong. A prospect whose budget is a fraction of the entry price cannot buy. A prospect whose purchasing process is heavier and slower than the seller can survive also cannot buy, at least not this quarter, and ranking them first sends a founder into a procurement queue instead of a conversation.

| 0 | Stated budget or model rules the product out entirely. |
| 1 | Budget is a fraction of entry price, or they want an employee and nothing else. |
| 2 | Price is plausible but the motion is wrong for this seller: buying runs through procurement or vendor onboarding while the seller is self-serve or founder-led, or the buyer is hiring, running a one-off project, or an agency buying on a client's behalf. |
| 3 | Price band plausible, motion workable, purchasing authority unknown. |
| 4 | Price band fits, the motion matches what the seller runs, and the named person has or can reach budget authority. |
| 5 | Already pays for something comparable, and the buying motion matches exactly. |

Three things that read as strengths and are not, unless `buying_motion` is `enterprise`: revenue in the billions, presence in a hundred countries, a published supplier portal. A supplier portal tells you the company buys through procurement, which for a seller without an enterprise motion is a reason to score lower.

**A score of 0 or 1 is a hard gate** when the price band came from the user. The prospect stays in the review tier whatever else it scores, in every mode. Someone who demonstrably cannot buy is a research interview, not a prospect, and putting them on a shortlist wastes the founder's week.

**When the band was assumed, it may not remove anyone.** If `icp.price_band_source` is `assumed`, this run invented the number, and an invented number is a hypothesis rather than a filter. Do not score below 3 on price grounds alone. Score 3, say in `commercial_note` that the band is unconfirmed, and let the reader judge. The auditor warns when most candidates land at 2 or below against an assumed band, because that is the assumption quietly doing the filtering.

**That protection covers price, not motion.** A 2 for the wrong buying motion is an observation about what the page shows them doing, and it stands whether or not the band was confirmed. Someone advertising for a freelancer has chosen the freelancer motion in public; you do not need to know your own price to see that. A 2.3 field run read the assumed-band rule as a floor of 3 on everything and scored five job adverts at 3 and 4, which put a job advert at the top of the shortlist. Hold the floor on price. Score the motion honestly.

This dimension exists because without it a fresh, painful, reachable request outranks a real buyer. Read as a wealth check it does the opposite and promotes whichever company is biggest, which is the same failure wearing different clothes.

### product_fit

| 0 | Adjacent category only. |
| 1 | Solves a different job for the same audience. |
| 2 | Solves part of the evidenced job; a major gap remains. |
| 3 | Solves the evidenced job, but needs a workaround, a missing integration or a process change. |
| 4 | Solves the evidenced job directly; a minor mismatch in scale, price or geography. |
| 5 | Solves the exact evidenced job, and the constraints they stated match what the product offers. |

### timing

Timing is scored from **age in days**, not from impression. Compute the age from `signal_date` when it is an exact date, otherwise from `signal_age_days`. See `verification.md` for how to date a signal.

| 0 | Age unknown, or older than 365 days. |
| 1 | 181 to 365 days. |
| 2 | 91 to 180 days. |
| 3 | 31 to 90 days. |
| 4 | 8 to 30 days. |
| 5 | 0 to 7 days. |

A named, current trigger raises the ceiling by one band, to a maximum of 5. Record it in the `trigger` field, naming the event: an open job posting for the owning role, announced funding, a launch date, a migration, a regulatory deadline.

The trigger must be a separate fact from the signal you are already scoring. "Open request for 50 posts, published 2026-08-15" restates the signal and earns nothing; "they announced a January price rise last week" is a trigger. "They seem active" is not. The auditor recomputes the allowed maximum from age plus trigger and fails a score above it, so a padded trigger becomes a failed run rather than a quiet promotion.

Never estimate an age to raise this score.

### reachability

Reachability is mode-specific, because the best route in a community is the wrong route in enterprise sales.

**`discovery`, `community`, `design-partners`:**

| 0 | No public contact path exists. |
| 1 | Generic company contact form only. |
| 2 | Company-level channel, no named person in the relevant role. |
| 3 | Public professional profile for someone in the relevant role. |
| 4 | The signal itself sits in a public thread you can reply to in context. |
| 5 | An open, unresolved public request that explicitly invites responses. |

**`b2b`, `pipeline`:**

| 0 | No appropriate route. |
| 1 | Applicant-only or freelancer-only route. Applying for a job to pitch is not outreach. |
| 2 | Generic company contact route. |
| 3 | Legitimate business contact route, no named person. |
| 4 | Named, relevant decision-maker with a public professional route. |
| 5 | A named buyer or business-enquiry route the company published for this purpose. |

Record the route's suitability in `channel_fit`: `valid`, `questionable` or `inappropriate`. The auditor caps reachability at 3 for a questionable route and 1 for an inappropriate one, and an inappropriate route keeps the prospect out of the shortlist entirely. A route you should not use is not reachability.

**Two route shapes score far lower than they look.**

*Supplier and procurement onboarding* (`/suppliers`, a vendor registration portal, a supplier diversity programme) is a queue with eligibility rules, not a sales channel. It is `questionable` at best, which caps reachability at 3, and it usually indicates `commercial_fit` of 2 as well unless the seller runs an enterprise motion. Scoring it 5 because the company published it for vendors mistakes a filing cabinet for a conversation.

*Applicant, press and customer-support routes* are `inappropriate`. Applying for a job to pitch is not outreach, and neither is a press enquiry or a support ticket. This includes a press-room contact form, whatever else the page is called.

**Every `valid` route on a shortlisted prospect needs `channel_evidence`:** a short quote or the on-page heading showing who the route is for. The auditor requires it, because a label is free and a quote is not. In one 2.2 field run a page at `/sala-stampa/contattaci` (Italian for press room, contact us) was labelled "Vendor Portal" and scored reachability 5. Nothing caught it, because nothing had to read the page.

When the only route you can find is the wrong shape, spend one more fetch looking for the right one before writing the prospect off. A company with a real business-enquiry route and a prominent careers page is reachable; you just landed on the wrong page first.

### evidence_quality

| 0 | Search snippet only. Page never opened. Forces `unverified`. |
| 1 | Page opened, but the signal is second-hand or attribution is ambiguous. |
| 2 | Page opened, signal paraphrased by a third party. |
| 3 | First-person statement, identity plausible but not confirmed on the page. |
| 4 | First-person statement, author tied to the named company or role on the page. |
| 5 | First-person, identity confirmed on the page, signal unambiguous, date visible. |

`evidence_quality` of 0 or 1 is incompatible with `signal_confirmed`. The auditor enforces this.

## The recency gate

A person who asked for a vendor four months ago has almost certainly stopped looking. Reporting them as a live prospect wastes the founder's time and risks an embarrassing first message.

- **Age unknown means no shortlist.** An entry without an exact date or a day count goes to the review tier regardless of how strong the signal reads.
- **Older than `meta.max_age_days` means no shortlist.** The default is 120 days. Set it lower for hiring and vendor-search signals, where 60 is more realistic, and higher for a slow-moving trigger like a regulatory deadline.
- **The exception is dated proof it is still open.** Record all three of `still_open_date`, `still_open_quote` and `still_open_source_url`. A reply from the author last week, a listing with a recent repost date, a thread with a recent unresolved comment.

  All three are required, because free text was too easy to satisfy. "No filled or closed update was visible" is absence of evidence: an abandoned request looks exactly like a live one. "Probably still open" is a guess. A date, a quote and a URL are a fact.

Neither rule deletes anything. Older and undated prospects still appear in the review tier with their age shown, so the founder can decide for themselves.

## Qualification gates

Four things keep a prospect out of the shortlist regardless of score:

1. **`pain_strength` of 0 or 1 with no named `trigger`.** Nothing on the page says anything is wrong for them, and no dated event makes the product relevant now. They match a segment.
2. **`commercial_fit` of 0 or 1, when the price band came from the user.** They cannot buy. An assumed band cannot fire this gate.
3. **`channel_fit` of `inappropriate`.** There is no route you should use.
4. **No identified company, in `b2b` or `pipeline` mode.** You cannot sell a subscription to a handle. Fine in `discovery`, `community` and `design-partners`, where an individual is a legitimate first customer.

Gates 1 and 2 are deliberately symmetrical. Someone who cannot buy is a research interview. Something with no evidenced problem is a market segment. Neither is a prospect, and a shortlist that contains both while looking full is worse than a short one, because it costs a week to find out.

None of these delete anything. They move the prospect to the review tier with the reason shown, so the founder decides.

## Bands

- **80 to 100** - strong candidate, contact first
- **65 to 79** - promising, validate quickly
- **50 to 64** - plausible, one material signal missing
- **below 50** - excluded from the shortlist entirely

## Calibration

Models drift upward and cluster everything between 75 and 85, which destroys the ranking the score exists to produce. Two checks run against this:

- If more than 60 percent of the shortlist scores 80 or above, the anchors were applied loosely. Re-score the whole shortlist before continuing.
- If a shortlist of five or more spreads under 15 points, the ranking carries no information. Re-score. Below five entries the spread means nothing either way, so the check stays quiet rather than pushing you to re-inflate a short, honest list.

The auditor emits a warning for both. Treat the warnings as instructions.

## Worked example

A public forum post, 6 days old, from an account whose profile names them as owner of a named studio. The post describes chasing failed subscription payments by hand in a spreadsheet, says it costs about four hours a week, and asks what other owners use. The product automates exactly that dunning step and prices in their band.

| Dimension | Value | Why |
|---|---|---|
| pain_strength | 5 | Explicit request, quantified cost, existing workaround |
| product_fit | 5 | Exact job |
| commercial_fit | 5 | Studio size sits mid price band, owner posts under their own name |
| timing | 5 | 6 days old |
| reachability | 5 | Open thread inviting replies |
| evidence_quality | 4 | First-person, role visible on profile, not independently confirmed |

Discovery weights: `28 + 22 + 10 + 14 + 13 + (4/5)*13 = 97`. Signal type `direct_request`, purchase readiness `direct`, verification `signal_confirmed`.

Change one fact at a time and watch what happens.

The post is 150 days old instead of 6. Timing drops to 2, the score falls to 52, and the recency gate moves it to the review tier because 150 exceeds the 120-day default. It stays visible with its age shown; it stops being something to contact this week.

The page shows no date at all. Timing is 0, and the entry cannot be shortlisted whatever else it says, because an undated signal cannot be told apart from a dead one.

The poster turns out to be an employee describing a client's problem. `evidence_quality` drops to 1, attribution fails, verification becomes `url_ok`, and the entry leaves the shortlist.

They say their budget is a quarter of the entry price. `commercial_fit` drops to 1 and the gate moves them to review at any score, provided the user gave you that entry price. If the run invented it, score 3 and say so; you cannot disqualify a real studio against a number you made up. This is the case worth understanding: pain 5, timing 5, reachability 5 all stay exactly where they were, so the entry still scores in the high seventies. Without the gate it would outrank a named company that can actually buy.

Run it the other way. The page is a press release announcing that the studio chain has opened its fortieth location. Fresh, well attributed, exact date, a named marketing director, a contact page. Timing 5, evidence 5, reachability 4, product_fit 4. And `pain_strength` 0, because nothing on the page says anything is going wrong for them. No trigger separate from the announcement either, since the opening *is* the signal. The gate moves it to review, where it belongs: it is a company you might sell to one day, not one to contact on Monday.

That sensitivity, in both directions, is the point.

## Signal type and purchase readiness

One label cannot carry both what they did and how close they are to buying, so record two.

**`signal_type`** is what the page shows them doing: `direct_request`, `vendor_search`, `product_evaluation`, `switching`, `pain_expressed`, `capacity_gap`, `hiring`, `business_trigger`.

`business_trigger` is the label for an event that makes the product relevant while the prospect has stated no problem: a funding round, a launch, a migration, a new market, a regulatory date. It exists so that a real `b2b` trigger has somewhere honest to go. Without it the options run out and the run reaches for `pain_expressed`, which is how a campaign launch ends up filed as a pain signal. Pair it with a named `trigger` and a `pain_strength` scored on what the page actually says, which is usually 0.

**`purchase_readiness`** is how close that is to buying this product:

- **`direct`** - asking for what the product is, and able to buy it.
- **`strong`** - has the problem, the budget and a workable buying motion.
- **`adjacent`** - real need, wrong motion. Hiring for the role, or an agency buying on a client's behalf.
- **`speculative`** - unknown company, unknown budget, or an inferred need.

A single "high intent" label was doing both jobs and doing neither well. Someone hiring a designer has high intent to obtain design work and no intent at all to buy a subscription. That is `hiring` plus `adjacent`, which tells the reader something they can act on.

### The labels have to agree with the dimensions

Both fields are free text you write, so both drift upward, and in a 2.2 field run all three drifted together: a campaign launch was filed as `pain_expressed` with `strong` readiness on a pain score of 2. Nothing disagreed with anything, so nothing was caught. The auditor now enforces the ceilings.

| `signal_type` | Highest `purchase_readiness` allowed |
|---|---|
| `direct_request`, `vendor_search`, `product_evaluation`, `switching` | `direct` |
| `pain_expressed`, `capacity_gap` | `strong`, and only when `pain_strength` is 3 or more |
| `hiring`, `business_trigger` | `adjacent` |

Two more rules:

- `signal_type` of `pain_expressed` needs `pain_strength` of 2 or more. A page naming no problem the prospect has is not a pain signal; pick the type the page actually shows.
- `strong` readiness needs `commercial_fit` of 3 or more. `direct` needs 4. The definitions carry this: `strong` says the need is real, `direct` says they can buy it, and "can buy it" is the anchor where the price band fits and budget authority is reachable. When authority is merely unknown, `strong` is the honest label.

`speculative` is always available and is the honest answer more often than it gets used.

### Asking for a person is not asking for the product

`direct_request` means they asked for what the product is. Someone advertising for a freelancer, a contractor or an employee is asking for a **person**, which is `hiring`, and `hiring` caps readiness at `adjacent`.

This distinction decides the run. In a 2.3 field run for a design subscription, five prospects who were soliciting freelancers were all filed as `direct_request` with `direct` readiness. Their own contact quotes gave them away: "share your portfolio and updated resume", "DM with portfolio / work samples", "include your best work". Every one was a job advert. Labelling them `direct_request` walked straight past the `adjacent` cap, and the top of the shortlist scored 87 on a fifteen-dollar-an-hour freelance budget for a one-off batch.

Tell them apart by what is being solicited, not by how much you want the lead:

| They ask for | Label | Why |
|---|---|---|
| A portfolio, CV, resume, rate card, availability | `hiring` | They are selecting a person |
| Scope, price, turnaround, a trial, a demo | `direct_request` or `vendor_search` | They are selecting a service |
| An alternative to a named incumbent | `switching` | They already buy this category |

The auditor reads `channel_evidence` for this. Applicant wording there is an error against `channel_fit: valid` and against `direct_request`. A request for work samples raises a warning, because an agency vetting a vendor asks for those too, so it needs your judgement rather than a rule.

None of this makes a freelancer-seeker a bad prospect. Design subscriptions exist precisely because managing freelancers is tiring, so these people convert. But they convert **across a motion boundary**, and the report has to say so, because the opener that works on someone comparing subscriptions is not the opener that works on someone reading applications. Score them `hiring` plus `adjacent`, and score `commercial_fit` at 2 when the anchor fits: "plausible on price but the buying motion is wrong: hiring, one-off project, or agency intermediary".

## Outreach opener

Under 90 words: one specific thing from the fetched page, one sentence on what the product does, one question. See [writing-rules.md](writing-rules.md) for how to write it and what makes ten openers read as generated.

Never claim familiarity you do not have, never mention anything found outside the cited source, and never include private contact details, personal addresses, family information or sensitive traits. Never state or imply that the message has been sent.
