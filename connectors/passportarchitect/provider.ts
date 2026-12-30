import { defineProvider, presets } from "@shared/core";

/**
 * Passport Architect Data API (https://www.passportarchitect.com/data-api.html):
 * dated tax, residency, citizenship and mobility facts for 66 countries and
 * territories, and 30 named residence programme records. 78 read-only
 * GETs on ONE host with ONE `X-API-Key` header.
 *
 * SCOPE. The key Monid holds is a marketplace key, narrower than the vendor's
 * published OpenAPI, and the vendor's server enforces that scope: named fields
 * or one country at a time, short lists, no bulk or CSV route and no paging.
 * The schemas here repeat the same limits so that a caller is told before the
 * wire. They are the shape the key accepts, not the shape a direct
 * subscription accepts. Not in the OpenAPI, because only this key has them:
 * `/v1/countries/{iso2}/<topic>` and `/profile`, `/v1/compare/<topic>`,
 * `/v1/lists/<list>`, `/v1/programmes/search` and `/v1/programmes/compare`. `/v1/changes` also takes `until`,
 * `/v1/matrix/countries/{iso2}` takes `fields`, and `/v1/coverage` answers a
 * shorter row.
 *
 * TOPICS. Each topic is its own address with its own fixed fields, because the
 * questions differ (a payroll question is not a pet question) and a caller
 * should not have to know field ids to ask one. Ten broad topics answer one
 * country (`endpoints/<topic>`) or two to ten (`endpoints/compare-<topic>`).
 * Fifteen narrow ones answer the single question people type, such as VAT or
 * dual citizenship, for one lookup. Where a broad topic holds the same facts,
 * its price is never higher than asking for them one question at a time.
 *
 * LISTS. `endpoints/list-<list>` turns a fact round: which countries have it.
 * The value and its qualifier are in every row, and conditional answers come
 * after plain ones, so a list never claims more than the country record does.
 *
 * BILLING. The pool is LOOKUPS, and no response carries a meter, so there is
 * no `consolidate`: the derived fold is the bill, and `provider.test.ts` holds
 * every draw as a literal. The price of a lookup is the broker card's, not the
 * doc's; no price has been agreed at the time of writing.
 */
export default defineProvider({
    name: "passportarchitect",
    meta: {
        displayName: "Passport Architect Data API",
        summary: "Dated tax, residency, citizenship and mobility facts by " +
            "country, with verification dates and qualifications.",
        description: "Structured country-level tax, residency, citizenship " +
            "and mobility observations for 66 countries and territories, " +
            "plus 30 named residence programme records in 16 countries. " +
            "Every verified observation carries its verification date and, " +
            "where it needs one, the qualification that changes how to read " +
            "it. " +
            "Look up one country by subject or by field, compare up to ten, " +
            "list, find or rank countries by a fact, open and compare residence " +
            "programmes, or read what changed in the dataset. This is factual, dated country " +
            "intelligence, not a personalized tax or eligibility decision.",
        homepageUrl: "https://www.passportarchitect.com",
        docsUrl: "https://www.passportarchitect.com/data-api.html",
        notes: [
            "Read each value with its `as_of` date and, when present, its " +
            "`qualifier`. `display` is the value as text. A null `value` is " +
            "not zero: `display` says what applies, and 'Not yet verified' " +
            "means the vendor makes no statement.",
            "Some facts are answered for US citizens or US passport " +
            "holders; the endpoint and the field definitions say which.",
            "Country facts, not tax, legal or immigration advice. No " +
            "endpoint calculates a person's tax or decides eligibility.",
            "HTTP 429 is returned as provider data and not charged. " +
            "`rate_limited` clears within a minute; `quota_exceeded` means " +
            "an allowance for the day or month is used, and the message says " +
            "which.",
        ],
    },
    auth: { inject: presets.auth.header("X-API-Key") },
    request: { baseUrl: "https://api.passportarchitect.com" },
    timeouts: { requestMs: 15_000, runMs: 20_000 },
    usage: {
        /** THE credit system: the vendor meters one pool of lookups. */
        credits: { default: { label: "Passport Architect lookups" } },
    },
});
