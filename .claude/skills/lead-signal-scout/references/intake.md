# Intake

The most common failure in prospect research is starting too early. A landing page tells you what the product does. It does not tell you who is allowed to be a lead. Close that gap before searching.

## Product brief

Derive from the URL, repository, pitch or description:

- product and the outcome it promises
- primary user, and the economic buyer when different
- the urgent job to be done, stated in the audience's own words
- the current alternative or workaround being replaced
- the adoption trigger that makes someone act now
- the strongest single use case, not the full feature list

Then write the **rejection test**: one sentence that lets you throw a candidate out. If the brief cannot reject anything, it is not specific enough yet.

## The four inputs you cannot infer

Ask for these in one batched message, once. Do not ask again and do not block on an answer.

1. **Geography and language.** A shortlist in the wrong market is worthless. Landing pages rarely state serviceable geography.
2. **Price band and buying motion.** Self-serve at 20 a month and enterprise at 40k a year have disjoint prospect sets, identical websites, and opposite outreach channels. Ask both halves: what a typical customer pays, and how they buy. "Card on the site", "a call with the founder", "inside sales", "procurement and an MSA" produce four different shortlists from the same product page.
3. **Exclusions.** Existing customers, current pipeline, competitors, investors, and anyone the user does not want contacted. Every one of these appearing in a shortlist is an embarrassment and a wasted slot.
4. **Prior evidence.** Anything already known: current customers, closed-won accounts, a positioning doc, past outreach that worked or failed, a call transcript, a waitlist.

If the user answers, use it and set `icp.price_band_source` to `user`.

## An assumption is not a filter

If the user does not answer, you still need a band to reason with. Write one, record it in `icp.price_band`, and set `icp.price_band_source` to `assumed`.

Then treat it as a hypothesis for the rest of the run. **An assumed band may not score `commercial_fit` below 3 on price grounds, and may not remove anyone.** Score 3, note in `commercial_note` that the band is unconfirmed, and let the reader decide.

This matters more than it sounds. A field run against a company with no public pricing invented "25,000 to 100,000 per year", then scored every candidate against it. Mid-market prospects with real, stated problems failed on price and were dropped without a line written about them, while three companies with billion-dollar revenues and no stated problem at all cleared the band comfortably and took the top of the shortlist. The number was never checked with anyone. It reshaped the entire result.

Set `icp.buying_motion` the same way: `self-serve`, `founder-led`, `inside-sales`, `enterprise`, or `unknown`. When it is `unknown`, do not read a company's size as evidence it can buy. Read `scoring.md` on `commercial_fit` for what that means in practice.

Record every gap in `icp.assumptions`, and the report surfaces them next to the field they affected rather than only in a footnote at the bottom.

## Using supplied customer data

When the user provides existing or past customers, treat them as the strongest available signal and do three things:

1. **Extract the pattern.** What do these accounts share that is observable from outside: size band, sector, tech in use, business model, growth stage, a specific workflow, a public artifact. Only externally observable attributes are usable, because you can only search on what is public.
2. **Search for lookalikes on those observable attributes**, not on the abstract ICP. "Uses Shopify and posts about returns handling" is searchable. "Mid-market retailer with operational maturity" is not.
3. **Load every supplied account into `exclusions`** so it cannot be returned as a discovery.

If past outreach is supplied, mine it for the language that got replies and reuse that phrasing in openers.

## ICP output

Produce, and record in `icp`:

- **primary ICP** - the segment with the strongest evidenced pain
- **adjacent ICP** - one segment worth testing, clearly labelled as a hypothesis
- **buyer** and **user** when they differ
- **price_band** and **price_band_source** - the number, and whether it came from the user or from you
- **buying_motion** - how a customer actually purchases, or `unknown`
- **pain triggers** - what makes the problem urgent
- **positive signals** - observable markers that a candidate qualifies
- **disqualifiers** - observable markers that a candidate does not

Positive signals and disqualifiers must be things you can actually see on a public page. "Has budget" is not observable. "Posted a job for the role that owns this workflow" is.

## Mode selection

Infer the mode from the intake, then state the choice and why in one line:

- Pre-launch, no customers, needs to learn: `discovery`
- Selling already, wants repeatable flow: `pipeline`
- Wants people who will test and give feedback over people who will pay today: `design-partners`
- Sells to companies, buying is triggered by business events: `b2b`
- Product lives where its users already discuss the problem publicly: `community`

When the user names a mode explicitly, use it and do not override.
