import { assert, assertEquals } from "@std/assert";
import { testBundle } from "@shared/testing";

/**
 * String's PUBLISHED Growth-tier rates, in US dollars —
 * https://docs.usestring.ai/get-started/pricing (retrieved
 * 2026-12-04): a search is $0.70 per 1,000, and `aiOverview` costs one
 * search more; a fetch is $0.16, $0.90, $0.80 or $3.25 per 1,000 by the
 * billed request type the response names, or the search rate for a
 * Google results URL answered through Search. A request with a body can
 * only take the two request-based types, and browser steps only the two
 * browser-based ones. String sends no billing
 * receipt, so the derived fold is the settled answer and this table is
 * the only thing standing between a typo and a wrong bill. Written as
 * LITERALS on purpose: deriving them from each doc's own model would make
 * the test a tautology. A new endpoint or billed line must state its row
 * here.
 */
const RATE: Record<string, Record<string, number>> = {
    "string#search": { search: 0.0007, ai_overview: 0.0007 },
    "string#fetch": {
        request_standard: 0.00016,
        request_premium: 0.0009,
        browser_standard: 0.0008,
        browser_premium: 0.00325,
        search: 0.0007,
    },
    "string#request": {
        request_standard: 0.00016,
        request_premium: 0.0009,
    },
    "string#interact": {
        browser_standard: 0.0008,
        browser_premium: 0.00325,
    },
};

Deno.test("string: the literal rate table covers exactly the compiled endpoints", async () => {
    const bundle = await testBundle();
    const ids = Object.keys(bundle.endpoints)
        .filter((id) => id.startsWith("string#"))
        .sort();
    assertEquals(ids, Object.keys(RATE).sort());
});

Deno.test("string: every billed line consumes its published rate", async () => {
    const bundle = await testBundle();
    for (const [id, rates] of Object.entries(RATE)) {
        const model = bundle.endpoints[id].usage.model;
        assert(model.kind === "COMPOSITE", id);
        assertEquals(
            Object.fromEntries(
                Object.entries(model.components).map((
                    [line, component],
                ) => [line, component.consumes.amount]),
            ),
            rates,
            id,
        );
    }
});
