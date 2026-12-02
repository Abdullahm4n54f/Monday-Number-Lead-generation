# Search Playbook

Six generic searches produce six generic leads. This playbook exists to make coverage explicit, measurable and auditable. Write the plan before searching, log every query, and report what returned nothing.

## Signal buckets

Use these seven bucket ids exactly. They are what the auditor counts.

| id | What it finds | Phrasings to adapt |
|---|---|---|
| `explicit_demand` | People asking for a solution now | "looking for", "any tool that", "recommend a", "does anything exist", "how do you all handle" |
| `pain` | The problem stated without an ask | "takes hours", "manual", "keeps breaking", "nightmare", "wasting", "by hand" |
| `workaround` | Expensive substitutes already in use | "spreadsheet", "copy paste", "wrote a script", "hired someone to", "zapier", "template" |
| `switching` | Active dissatisfaction with an incumbent | "alternative to", "moving off", "cancelled", "migrating from", "price increase" |
| `timing` | Business events creating urgency | hiring for the owning role, funding, launch, new market, regulation, integration, reorg |
| `comparison` | Evaluation in progress | "X vs Y", "which should I pick", reviews naming a missing feature |
| `adjacent_adoption` | Readiness implied by other choices | announcements of adopting a tool that sits next to yours in the workflow |

## Source families

Use these eight family ids exactly.

| id | What lives there | How to search it |
|---|---|---|
| `forums` | Long-form problem descriptions with dates | Restrict a web search to the forum domain and add bucket phrasing plus the audience's noun for the job |
| `social` | Short complaints and requests, freshest signals | Domain-restricted search with exact-phrase quoting; freshness beats volume here |
| `review_sites` | Switching and comparison signals with named companies | Search the incumbent's name plus "missing", "wish", "downside", "cancelled" |
| `code_hosts` | Feature requests and issues from technical buyers | Search issue and discussion text for the job, not the product category |
| `job_posts` | The strongest `timing` signals in B2B | Search for the role that owns the workflow, plus the tool or process named in the description |
| `company_pages` | Changelogs, announcements, engineering blogs, press | Search for the workflow verb plus the year, restricted to company-owned domains. Read the event-class table below first |
| `directories` | Marketplace listings, "looking for" boards, app reviews | Search category plus complaint phrasing |
| `qa_sites` | Precisely stated versions of the problem | Search the exact error, task or constraint the product removes |

## Which announcements carry a problem

`company_pages` is the highest-volume family in `pipeline` and `b2b` and the easiest to waste. A company announcing something is not the same as a company having a problem, and only some classes of announcement explain what went wrong.

| Usually names a problem of their own | Almost never does |
|---|---|
| Redesign, rebrand, repackaging: the release says why the old one failed | Campaign or advertising launch |
| Migration, replatform, consolidation of two systems into one | Award, sponsorship, partnership, event |
| Post-incident notes, service restoration, published postmortems | Executive appointment, unless the remit names the workflow |
| Restructuring or layoffs where the workflow owner is named | Earnings, unless the call names the problem |
| "Why we built X" on an engineering, ops or design blog | Product launch, unless it names the internal problem it solved |
| A published RFP, tender or vendor search | Funding round, unless the use of funds names the workflow |

Right-hand column events can still be real `timing` signals, and a dated one belongs in `trigger`. They are not `pain` signals, and filing them as such is the single most common way a run fills up with large companies that have said nothing.

Two more things about this family:

**Press-release corpora are size-biased.** A company issues wire releases roughly in proportion to its PR budget, so searching them and expecting mid-market results is like searching the charts and expecting unsigned bands. When `icp.buying_motion` is anything other than enterprise, narrow the query by segment, region or category, and never let this family be the only one that produced results.

**Search the class, not the category.** "brand launches campaign" returns whoever bought the widest distribution. "why we redesigned our packaging" returns companies explaining a problem.

## Query construction

Every query combines three parts: **audience noun + job verb + bucket phrasing**. Vary all three rather than repeating one query with synonyms.

Four rules that matter more than query count:

1. **Use their words, not yours.** Nobody searching for help writes "revenue leakage mitigation". They write "people keep not paying". Harvest the audience's actual vocabulary from the first few results and re-query with it.
2. **Bias every query toward recent results.** A signal past `max_age_days` cannot be shortlisted, so time spent surfacing old pages is wasted. Add a year or a recency filter where the search tool supports one, sort by new on forums and job boards, and skip results the search engine already shows as years old.
3. **Never qualify from a snippet.** A search result is a pointer. Verification happens on the page. See `verification.md`.
4. **Log zero-result queries.** A bucket that returns nothing is a finding about the market, and it is the difference between "no demand exists" and "you did not look".

## Read what you abandon

This is a required step, not advice. **Any query that surfaced three or more results and kept none needs a `note` in its coverage entry, written after opening one of those results.**

The note says why they failed: the pages were tutorials with nobody named, the site served an app shell, the results were vendor marketing, the companies were the wrong size. Then act on the answer. If the reason turns out to be an assumption rather than a fact on the page, revisit the assumption instead of the query.

The auditor warns on an unnoted abandoned query and fails the run when most of them are unnoted.

The reason this is a gate rather than a suggestion: a run can look thorough while discarding everything that mattered. One 2.2 field run logged 16 queries across 6 buckets, cleared every floor, and reported full coverage. Underneath, it had surfaced 75 results, opened 10, and kept 5, all from three announcement-shaped queries. Thirty-four results from the switching, comparison, explicit_demand and adjacent_adoption buckets, including a page of competitor reviews and three published RFPs, were discarded on snippets without a line written about any of them. The buyers were in the results. Nobody opened them.

Zero `results` across a whole bucket is different, and means the language is wrong or the demand is not public. A family whose pages keep failing to fetch is burning the run: stop after two failures, record the gap in `limits`, and spend the queries elsewhere. Large review aggregators and expired job listings are the usual offenders. A fetch failure belongs in `dropped` with the reason; silently not opening a page is not the same as opening it and finding nothing.

## Coverage floors

| Depth | Minimum distinct queries | Minimum pages opened | Minimum buckets | Minimum families |
|---|---|---|---|---|
| `quick` | 10 | 12 | 4 | 3 |
| `standard` | 18 | 20 | 5 | 4 |
| `deep` | 35 | 35 | 7 | 6 |

Record the page count in `coverage.pages_opened`: every distinct page opened in the run, including ones that never became candidates. Queries measure typing and pages measure reading, and the gap between the two is where a run quietly loses its best prospects.

The auditor fails a run below any floor. Do not pad the ledger with variations of one query; distinctness is judged on the query string, and near-duplicates make the coverage number a lie you will later act on. Opening twelve easy pages instead of twelve hard ones satisfies the count and defeats its purpose, so spread them across families.

## Mode emphasis

Mode does not restrict the buckets, it orders them. Cover the emphasised ones first and go deeper there.

| Mode | Lead with | Families to prioritise |
|---|---|---|
| `discovery` | `pain`, `workaround`, `explicit_demand` | `forums`, `qa_sites`, `social` |
| `pipeline` | `timing`, `switching`, `comparison` | `job_posts`, `review_sites`, `company_pages` |
| `design-partners` | `explicit_demand`, `pain` | `forums`, `code_hosts`, `social` |
| `b2b` | `timing`, `adjacent_adoption`, `switching` | `job_posts`, `company_pages`, `review_sites` |
| `community` | `explicit_demand`, `pain`, `workaround` | `forums`, `social`, `qa_sites` |

## Coverage ledger

Record every query as an entry in `coverage.queries`, and the run's page count once:

```json
{
  "pages_opened": 26,
  "queries": [
    {"bucket": "workaround", "family": "forums", "query": "gym owner chasing failed payments spreadsheet", "results": 3, "kept": 1},
    {"bucket": "comparison", "family": "review_sites", "query": "billing platform vs membership platform for small studios", "results": 3, "kept": 0,
     "note": "Opened the top result: a vendor-written comparison page. Nothing attributable to a named studio, so nothing to verify."}
  ]
}
```

`results` is how many candidate pages the query surfaced. `kept` is how many survived verification. `note` is required whenever `results` is 3 or more and `kept` is 0, and is written after opening one of them.

The ratio is the most useful number in the run. A bucket with high `results` and zero `kept` means the signal is there and your qualification is wrong. Zero `results` across a bucket means the language is wrong or the demand is not public. The auditor reports how many buckets actually kept anything alongside how many were queried, and warns when everything came from one.

## Concentration limit

Aim to keep any single source family or domain under half the shortlist. The auditor **warns** at or above `meta.max_family_share` (default 0.5) rather than failing, because sometimes the demand really does live in one place and forcing diversity would mean inventing it. The comparison is inclusive: three of six from one family is the case the limit exists for, not a near miss.

This is not a style preference. A shortlist drawn entirely from one site inherits that site's population: its demographics, its posting conventions, its idea of what is worth complaining about in public. Ten prospects from one forum is one sample, not ten.

The pull toward a single source is mechanical rather than deliberate. One family fetches cleanly while others 404, rate-limit or serve app shells, so its candidates survive verification at a much higher rate. Left alone, a run converges on whatever site is easiest to read.

Work against it:

1. Cover every planned family once before going deeper into any of them.
2. Once a family holds half the surviving candidates, stop querying it and spend the remaining queries elsewhere.
3. If a family keeps failing to fetch, log the gap in coverage and say so in `limits`, rather than silently backfilling from the easy source.
4. When the demand genuinely only exists in one place, say that in the verdict. It is a real finding about the market, and it changes where the founder should spend their time.

## Deduplication

Assign every prospect a `dedupe_key`: the registered domain when one exists, otherwise the lowercased name with punctuation and whitespace removed. Before shortlisting:

1. Drop duplicates within the run, keeping the entry with the strongest verification, then the higher score.
2. Drop anything whose key appears in `exclusions`.
3. Check `ledger.json` from previous runs in the same output directory. Skip a key you have already surfaced **unless** the new signal is materially different (a different `signal_type`, or a much stronger one) or the last sighting is older than the ledger's `ttl_days`, default 180. A company that looked weak in June and posts a vendor search in December is a new lead, not a duplicate.

Two different signals about the same organisation are one prospect, not two. Keep the stronger signal as the prospect's `source_url` and list the other in `additional_source_urls`; the report renders them as extra links. Two independent signals about one company is a reason to trust it more, so say so in `why_now`.
