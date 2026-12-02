# Verification

This is the gate that separates this skill from a plausible-sounding list. A language model asked for ten cited prospects will happily produce ten well-formed URLs that lead nowhere. The only defence is to open every one.

## The rule

**A source URL that has not been fetched is not evidence.** No exceptions, no "the search result looked clear", no reconstructing a URL from a snippet.

## What the auditor can and cannot check

Be precise about this, because the whole skill rests on it. `validate_run.py` reads the record you write. It cannot watch you fetch anything. When it accepts `fetched: true`, it is accepting your word.

What it does instead is demand things that are hard to produce without having opened the page: an exact `fetched_at` date, the `final_url` that actually resolved, a verbatim `evidence_quote`, and a `date_basis` saying how you established the age. Fabricating that set is more effort than fetching the page, which is the point. It is friction, not proof.

So the honest claim is: **the run records that the agent fetched each source and quotes what it found there.** Not: the tooling proves it. Say it that way.

## Fetch before you write

Verify first, write second. Collect candidate URLs from search, fetch them in a batch, discard the failures, and only then write up the survivors. Writing a full prospect record and then discarding it because the page 404s wastes most of the work in a run.

Order of operations for each batch of candidates:

1. Fetch the URL.
2. If the fetch fails, record it in `dropped` with the reason and stop. Do not write a prospect record.
3. If the page says the request is filled, closed or withdrawn, record it in `dropped` as excluded and stop.
4. Read the date. Compute the age. If the age exceeds the run's `max_age_days`, it cannot be shortlisted, so decide now whether it is worth a review-tier entry.
5. Only now write the prospect record.

## Three states

Assign exactly one to every candidate and record it in `verification`.

### `signal_confirmed`

All four are true:

1. The URL was fetched in this run and returned real content.
2. The claimed signal is present on that page.
3. The signal is attributable to the named prospect, visibly, on that page.
4. The page is the original source, not an aggregator restating it.

Only this state may enter the shortlist. Set `fetched: true`.

### `url_ok`

The page was fetched and exists, but at least one of the following holds: the signal is weaker or more hedged than claimed, attribution to the named prospect is inferred rather than shown, the age is unknown or beyond the limit, or the page restates an original found elsewhere.

Goes to the review bucket. Keep it, name the specific weakness in `caution`, and never present it as confirmed.

### `unverified`

The page could not be fetched, returned an error, is gated by a login or paywall, or the fetch was never attempted. Drop the prospect, add it to `dropped` with the reason, and count it. Do not retry a gated page through another route.

## Dating the signal

Timing is scored from age, so an undated signal is close to useless. Work through these in order and stop at the first that yields an answer.

1. **A visible publication date on the page.** Record it in `signal_date` as `YYYY-MM-DD`.
2. **A relative timestamp on the page** ("5 months ago", "posted last week"). Convert to days and record it in `signal_age_days`. Do not invent an exact date from a relative one.
3. **A date encoded in the URL.** Some platforms put a timestamp in the post identifier. LinkedIn activity URNs are the common case: the numeric id in `activity-<id>` carries milliseconds since epoch in its high bits, so `datetime.utcfromtimestamp((int(id) >> 22) / 1000)` gives the post date. Record the result in `signal_date`.
4. **Nothing.** Set `signal_date` to the literal `date unavailable`, leave `signal_age_days` unset, and accept that the entry cannot be shortlisted.

Record which of these you used in `date_basis`: `visible_date`, `relative_timestamp`, `url_encoded_timestamp` or `unknown`. A reader seeing "3 days old" deserves to know whether that came from a printed date or from the words "3 days ago", and `signal_date: date unavailable` sitting next to `signal_age_days: 1` is confusing without it.

Partial dates are not dates. `2026-08` is rejected, because taking it as the 1st silently shifts the age by up to 30 days. Use `signal_age_days` instead. Future dates are rejected outright.

Never estimate an age to clear the limit. An entry that reaches the shortlist on a guessed date is the exact failure this skill exists to prevent.

## Verify the contact route too

The source page tells you the signal is real. It says nothing about whether you can reach anyone. Those are separate fetches and the second one gets skipped constantly.

Open the `channel_url` and record `channel_evidence`: a short quote or the on-page heading showing who the route is for. "Questions about memberships, billing or working with us." "New business enquiries." "Send us a press enquiry." The last one tells you to keep looking.

The auditor requires `channel_evidence` on any shortlisted prospect claiming `channel_fit: valid`, because writing a label costs nothing and quoting a page costs a fetch. In a 2.2 field run a page at `/sala-stampa/contattaci` (press room, contact us) was labelled "Vendor Portal" and scored full marks for reachability. Every check passed. Nothing had to read the page.

Three shapes to recognise while you are there:

- **Supplier or vendor registration portals.** A procurement queue with eligibility rules. `questionable` at best.
- **Applicant, press and support routes.** `inappropriate`. Applying for a job to pitch is not outreach.
- **A published business-enquiry route or a named person in the relevant function.** This is what a `valid` route looks like.

If the first route you find is the wrong shape, spend one more fetch before giving up on the prospect. Large sites bury the business-enquiry page and rank the careers page.

## Sources that resist fetching

Some source families return content types or rate limits that defeat a plain fetch. When a family fails twice in a run, stop querying it and note the gap in `coverage`, rather than accumulating candidates you cannot verify.

Commonly hostile: large review aggregators that serve app shells rather than HTML, job boards that redirect expired listings to a generic search page, and anything behind an interstitial. Where a site offers a plain-HTML or syndicated view of the same content, fetch that instead and record the URL you actually opened.

A family that fetches reliably will quietly take over a run, because every candidate from it survives while candidates from harder sources keep dying. That is how a shortlist ends up entirely from one site. When one family starts dominating, spend the next queries elsewhere rather than deeper in the easy one. See the concentration limit in `search-playbook.md`.

## Handling aggregators and redirects

If the fetched page is a news roundup, newsletter, search aggregator or syndicated repost, follow it to the original and verify there. Report the original URL. If the original cannot be reached, the state is `url_ok` at best.

A redirect to a generic listing or search page means the item is gone. That is `unverified`, not `url_ok`.

## Attribution traps

These most often produce a confidently wrong shortlist:

- A comment quoting someone else's complaint, credited to the commenter.
- A staff or agency account posting on behalf of a client.
- A person describing a former employer's problem in the past tense.
- A generic industry article naming companies that carry no statement of their own.
- Two organisations sharing a name in different markets.

When any of these apply and cannot be resolved on the page, the state is `url_ok`.

## Separating the company from the person

Record `company`, `person` and `handle` separately. The company is who would buy; the person is who posted; the handle is their username on the platform.

When no company is visible, set `company` to the literal `not identified` **and put the platform handle in `handle`, written the way the platform writes it**: `u/andrewfig` on Reddit, `@name` where that is the convention. The outputs then lead with the handle. Skipping it produces a report where every row reads "not identified", which tells the reader nothing and looks broken.

Before settling for an unidentified company, spend one look: many posters name their business in the same thread, in their profile, or in a link in the post. A named company is worth far more than a handle, because it can be qualified before contact. Say in `inference` what you checked and what you could not find. Do not promote a handle into a company name.

In `b2b` and `pipeline` mode an unidentified company cannot be shortlisted at all. You cannot sell a subscription to a handle. It stays in the review tier as something to qualify first.

## When no fetch tool exists

Some hosts provide search without retrieval. In that case:

1. Set `meta.verification` to `unavailable`.
2. Set every prospect to `url_ok` at best. Nothing may be `signal_confirmed`.
3. Say in the first line of the response, and in the report's limits, that no source was opened and every link needs manual checking.
4. Present the result as leads to check, never as a verified shortlist.

Degrading loudly is correct. Presenting unverified output in a confident format is not.

## What gets reported

The run records how many results were surfaced, how many pages were opened, how many candidates were written up, and counts for `signal_confirmed`, `url_ok` and `unverified`. A run that examined 23 candidates and confirmed 6 is more honest and more useful than one reporting 23 leads it never opened. The auditor enforces this and the report prints it.

`coverage.pages_opened` is the number that keeps the rest honest, because it counts pages that never became candidates. Without it, a run that surfaced 75 results and read 10 of them reports exactly the same coverage as one that read all 75. Record every distinct page you opened, including the ones that turned out to be nothing, and see the abandoned-query rule in `search-playbook.md` for what to write about the ones that did.
