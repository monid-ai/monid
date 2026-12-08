import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    estimateEndpoint,
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";

/**
 * THE scrappa suite: the billing, input and error behavior every endpoint
 * inherits from `provider.ts`, plus the rate table. Each endpoint keeps its
 * own recorded happy fixture and `endpoint.test.ts` under
 * `endpoints/<family>/<name>/`.
 *
 * Scrappa's meter is the `X-Credits-Charged` response header, relayed by the
 * provider's lifecycle start into state and claimed by `usage.consolidate`.
 * Every billing test below supplies its own header over a recorded body, the
 * way the cloro suite does.
 */

const HERE = fromFileUrl(new URL("./", import.meta.url));
const INPUTS = JSON.parse(
    await Deno.readTextFile(`${HERE}test-inputs.json`),
) as Record<string, RunInput>;
const ENDPOINTS = `${HERE}endpoints/`;
const METER = "x-credits-charged";

const inputFor = (id: string): RunInput => {
    const input = INPUTS[id.split("#")[1]];
    assert(input !== undefined, `${id}: no input in test-inputs.json`);
    return input;
};

/**
 * Scrappa's draw per endpoint, as LITERALS on purpose (litescrape, clay
 * D7a): deriving them from each doc's own model would make this test a
 * tautology. One credit per successful call everywhere in this connector;
 * `search` adds a proxy surcharge only with `proxy_country`, `maps/reviews`
 * is one credit per page (`pages`, default 1). Source: the vendor OpenAPI
 * `x-credits` of each operation, read 2026-12-08, and live calls the same
 * day. A new endpoint must state its row here.
 */
const RATE: Record<string, number> = {
    "scrappa#amazon/product/{asin}": 1,
    "scrappa#amazon/search": 1,
    "scrappa#baidu/search": 1,
    "scrappa#flights/one-way": 1,
    "scrappa#flights/v2/round-trip": 1,
    "scrappa#geizhals/product": 1,
    "scrappa#geizhals/search": 1,
    "scrappa#google-hotels/search": 1,
    "scrappa#google-trends/interest": 1,
    "scrappa#google-trends/trending-now": 1,
    "scrappa#google/jobs": 1,
    "scrappa#google/news": 1,
    "scrappa#google/shopping": 1,
    "scrappa#idealista/search": 1,
    "scrappa#idealo/search": 1,
    "scrappa#images": 1,
    "scrappa#immobilienscout24/search": 1,
    "scrappa#immowelt/search": 1,
    "scrappa#indeed/jobs": 1,
    "scrappa#kununu/reviews": 1,
    "scrappa#kununu/search": 1,
    "scrappa#linkedin/company": 1,
    "scrappa#linkedin/jobs/search": 1,
    "scrappa#linkedin/profile": 1,
    "scrappa#maps/advanced-search": 1,
    "scrappa#maps/business-details": 1,
    "scrappa#maps/reviews": 1,
    "scrappa#maps/simple-search": 1,
    "scrappa#search": 1,
    "scrappa#search-light/autocomplete": 1,
    "scrappa#taobao/search": 1,
    "scrappa#trustpilot/company-details": 1,
    "scrappa#trustpilot/company-reviews": 1,
    "scrappa#trustpilot/company-search": 1,
    "scrappa#vinted/search": 1,
    "scrappa#youtube/comments": 1,
    "scrappa#youtube/search": 1,
    "scrappa#youtube/transcript": 1,
    "scrappa#youtube/video": 1,
};

/** Replay a recorded happy body for `id` with the given meter header. */
const SIMPLE = "scrappa#maps/simple-search";
const SIMPLE_FIXTURE =
    `${ENDPOINTS}google/maps-simple-search/fixtures/happy.json`;

async function runWithMeter(
    id: string,
    fixturePath: string,
    input: RunInput,
    header: string | undefined,
) {
    const fixture = await loadFixture(fixturePath);
    // replay matches the exact wire url, so a different input needs its own:
    // the endpoint's url plus the query the engine will send
    const query = new URLSearchParams(
        Object.entries(input.queryParams ?? {}).map((
            [key, value],
        ) => [key, String(value)]),
    );
    fixture.calls[0].req.url = `https://scrappa.co/api/${
        id.split("#")[1]
    }?${query}`;
    if (header === undefined) delete fixture.calls[0].res.headers;
    else fixture.calls[0].res.headers = { [METER]: header };
    return await runEndpoint({
        unit: await testSealedUnit(id),
        input,
        mode: "replay",
        fixture,
    });
}

const rejects = async (id: string, input: RunInput) =>
    await assertRejects(
        async () => await estimateEndpoint(await testSealedUnit(id), input),
        Error,
        "INVALID_INPUT",
        JSON.stringify(input),
    );

// ---------------------------------------------------------------------------
// the catalog and the rate table
// ---------------------------------------------------------------------------

Deno.test("scrappa docs: every endpoint is in the rate table and has an input", async () => {
    const bundle = await testBundle();
    const ids = Object.keys(bundle.endpoints)
        .filter((id) => id.startsWith("scrappa#"))
        .sort();
    assertEquals(ids.length, 39);
    assertEquals(Object.keys(RATE).sort(), ids);
    assertEquals(
        Object.keys(INPUTS).map((path) => `scrappa#${path}`).sort(),
        ids,
    );
});

Deno.test("scrappa rate table: the estimate holds the card's draw for every endpoint", async () => {
    for (const [id, credits] of Object.entries(RATE)) {
        const estimate = await estimateEndpoint(
            await testSealedUnit(id),
            inputFor(id),
        );
        assertEquals(estimate.credits, { default: credits }, id);
    }
});

Deno.test("scrappa#search estimate: a proxy_country search is held at the dearer draw", async () => {
    const unit = await testSealedUnit("scrappa#search");
    assertEquals(
        await estimateEndpoint(unit, { queryParams: { query: "coffee" } }),
        { credits: { default: 1 }, evidence: { call: 1, proxy_country: 0 } },
    );
    assertEquals(
        await estimateEndpoint(unit, {
            queryParams: { query: "coffee", proxy_country: "pl" },
        }),
        { credits: { default: 2 }, evidence: { call: 1, proxy_country: 1 } },
    );
});

Deno.test("scrappa#maps/reviews estimate: one credit per page asked for", async () => {
    const unit = await testSealedUnit("scrappa#maps/reviews");
    const businessId = "0x47a84fc5bf21b03b:0xf818de9470d552a1";
    assertEquals(
        await estimateEndpoint(unit, {
            queryParams: { business_id: businessId },
        }),
        { credits: { default: 1 }, evidence: { PAGE: 1 } },
    );
    assertEquals(
        await estimateEndpoint(unit, {
            queryParams: { business_id: businessId, pages: 5 },
        }),
        { credits: { default: 5 }, evidence: { PAGE: 5 } },
    );
});

// ---------------------------------------------------------------------------
// the meter: X-Credits-Charged settles the bill
// ---------------------------------------------------------------------------

Deno.test("scrappa billing: the stated charge settles, equal to the card", async () => {
    const result = await runWithMeter(
        SIMPLE,
        SIMPLE_FIXTURE,
        inputFor(SIMPLE),
        "1",
    );
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 1 },
        evidence: { RESULT: 1 },
    });
});

Deno.test("scrappa billing: a charge the card does not know settles as charged, the card rides as mismatch", async () => {
    const result = await runWithMeter(
        SIMPLE,
        SIMPLE_FIXTURE,
        inputFor(SIMPLE),
        "3",
    );
    assertEquals(result.usage, {
        credits: { default: 3 },
        evidence: { RESULT: 1 },
        mismatch: { derived: { default: 1 } },
    });
});

Deno.test("scrappa billing: a 2xx the vendor states was free settles at zero", async () => {
    // Google Jobs answered an empty 200 at no charge on 2026-12-08
    const result = await runWithMeter(
        SIMPLE,
        SIMPLE_FIXTURE,
        inputFor(SIMPLE),
        "0",
    );
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: { RESULT: 0 } });
});

Deno.test("scrappa billing: a missing or malformed header leaves the card to settle", async () => {
    for (const header of [undefined, "", "abc", "-1", "1.5"]) {
        const result = await runWithMeter(
            SIMPLE,
            SIMPLE_FIXTURE,
            inputFor(SIMPLE),
            header,
        );
        assertEquals(result.isProviderError, false, String(header));
        assertEquals(
            result.usage,
            { credits: { default: 1 }, evidence: { RESULT: 1 } },
            String(header),
        );
    }
});

Deno.test("scrappa#search billing: the proxy surcharge is read off the stated charge", async () => {
    const fixture = `${ENDPOINTS}google/search/fixtures/happy.json`;
    const plain = { queryParams: { query: "coffee" } };
    const proxied = { queryParams: { query: "coffee", proxy_country: "pl" } };
    // a proxy search the vendor charged twice for
    assertEquals(
        (await runWithMeter("scrappa#search", fixture, proxied, "2")).usage,
        {
            credits: { default: 2 },
            evidence: { call: 1, proxy_country: 1 },
        },
    );
    // a proxy search the vendor charged once for: no surcharge counted
    assertEquals(
        (await runWithMeter("scrappa#search", fixture, proxied, "1")).usage,
        {
            credits: { default: 1 },
            evidence: { call: 1, proxy_country: 0 },
        },
    );
    // no proxy_country: a stated 2 is a surprise, settled as charged and
    // flagged against the card
    assertEquals(
        (await runWithMeter("scrappa#search", fixture, plain, "2")).usage,
        {
            credits: { default: 2 },
            evidence: { call: 1, proxy_country: 0 },
            mismatch: { derived: { default: 1 } },
        },
    );
});

Deno.test("scrappa#maps/reviews billing: one credit per page the vendor fetched", async () => {
    const fixture = `${ENDPOINTS}google/maps-reviews/fixtures/happy.json`;
    const input = {
        queryParams: {
            business_id: "0x47a84fc5bf21b03b:0xf818de9470d552a1",
            pages: 3,
        },
    };
    // all three pages fetched
    assertEquals(
        (await runWithMeter("scrappa#maps/reviews", fixture, input, "3"))
            .usage,
        { credits: { default: 3 }, evidence: { PAGE: 3 } },
    );
    // the feed ended after two pages: charged for two, and the evidence says so
    assertEquals(
        (await runWithMeter("scrappa#maps/reviews", fixture, input, "2"))
            .usage,
        { credits: { default: 2 }, evidence: { PAGE: 2 } },
    );
    // no header: the pages asked for stand in
    assertEquals(
        (await runWithMeter("scrappa#maps/reviews", fixture, input, undefined))
            .usage,
        { credits: { default: 3 }, evidence: { PAGE: 3 } },
    );
});

Deno.test("scrappa billing: one interned settle for every flat endpoint", async () => {
    const bundle = await testBundle();
    const keys = new Set<string>();
    for (const [id, doc] of Object.entries(bundle.endpoints)) {
        if (!id.startsWith("scrappa#")) continue;
        if (id === "scrappa#search" || id === "scrappa#maps/reviews") continue;
        const usage = (doc as unknown as {
            usage: { consolidate: unknown; evidence: unknown };
        }).usage;
        keys.add(JSON.stringify([usage.consolidate, usage.evidence]));
    }
    assertEquals(keys.size, 1);
});

// ---------------------------------------------------------------------------
// input
// ---------------------------------------------------------------------------

Deno.test("scrappa input: booleans reach the wire as 1 and 0", async () => {
    const id = "scrappa#google-trends/trending-now";
    const fixturePath =
        `${ENDPOINTS}google/google-trends-trending-now/fixtures/happy.json`;
    // the recorded request carries only_active=1, and replay matches the
    // exact url, so a `true` that travelled as "true" would not replay
    const recorded = await loadFixture(fixturePath);
    assert(
        recorded.calls[0].req.url.includes("only_active=1"),
        "the recording was made with a boolean",
    );
    const on = await runEndpoint({
        unit: await testSealedUnit(id),
        input: inputFor("scrappa#google-trends/trending-now"),
        mode: "replay",
        fixture: recorded,
    });
    assertEquals(on.isProviderError, false);
    // and `false` travels as 0
    const off = await loadFixture(fixturePath);
    off.calls[0].req.url = off.calls[0].req.url.replace(
        "only_active=1",
        "only_active=0",
    );
    const result = await runEndpoint({
        unit: await testSealedUnit(id),
        input: {
            queryParams: {
                ...(inputFor(id).queryParams as Record<string, Json>),
                only_active: false,
            },
        },
        mode: "replay",
        fixture: off,
    });
    assertEquals(result.isProviderError, false);
});

Deno.test("scrappa input: unknown keys, missing required keys and bad values are refused before the wire", async () => {
    await rejects("scrappa#search", { queryParams: { query: "x", nope: 1 } });
    await rejects("scrappa#search", { queryParams: {} });
    await rejects("scrappa#search", {
        queryParams: { query: "x", safe: "maybe" },
    });
    await rejects("scrappa#amazon/product/{asin}", {
        pathParams: { asin: "B0BQPNMXQV" },
        queryParams: { domain: "FR" },
    });
    await rejects("scrappa#flights/one-way", {
        queryParams: { origin: "BERLIN", destination: "LHR" },
    });
});

// ---------------------------------------------------------------------------
// errors: data, zero usage, the stable digest
// ---------------------------------------------------------------------------

Deno.test("scrappa error: 401 bad key is data, zero usage, digested", async () => {
    const fixture = await loadFixture(
        `${ENDPOINTS}google/search/fixtures/unauthorized.json`,
    );
    const result = await runEndpoint({
        unit: await testSealedUnit("scrappa#search"),
        input: { queryParams: { query: "coffee" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        message: "Invalid API key",
        code: "UNAUTHORIZED",
        raw: { error: "Invalid API key", code: "UNAUTHORIZED", status: 401 },
    });
});

Deno.test("scrappa error: 403 out of credits (not 402) is data, zero usage", async () => {
    const fixture = await loadFixture(
        `${ENDPOINTS}google/search/fixtures/synthetic-out-of-credits.json`,
    );
    const result = await runEndpoint({
        unit: await testSealedUnit("scrappa#search"),
        input: { queryParams: { query: "coffee" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 403);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const output = result.output as Record<string, Json>;
    assertEquals(output.code, "FORBIDDEN");
    assert(String(output.message).includes("ran out of credits"));
});

Deno.test("scrappa error: 422 validation answers its message and keeps the per-parameter errors", async () => {
    const fixture = await loadFixture(
        `${ENDPOINTS}google/flights-one-way/fixtures/validation-error.json`,
    );
    const result = await runEndpoint({
        unit: await testSealedUnit("scrappa#flights/one-way"),
        input: {
            queryParams: {
                origin: "BER",
                destination: "LHR",
                departure_date: "2020-01-01",
            },
        },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 422);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const output = result.output as Record<string, Json>;
    assertEquals(output.message, "The request validation failed");
    assertEquals(
        (output.raw as Record<string, Json>).errors,
        { departure_date: ["Departure date must be today or a future date."] },
    );
});

Deno.test("scrappa error: a briefly unavailable upstream (503) is free in both body shapes", async () => {
    const flat = await runEndpoint({
        unit: await testSealedUnit(SIMPLE),
        input: inputFor(SIMPLE),
        mode: "replay",
        fixture: await loadFixture(
            `${ENDPOINTS}google/maps-simple-search/fixtures/upstream-unavailable.json`,
        ),
    });
    assertEquals(flat.httpStatus, 503);
    assertEquals(flat.isProviderError, true);
    assertEquals(flat.usage, { credits: {}, evidence: {} });
    assertEquals(
        (flat.output as Record<string, Json>).message,
        "Google Maps simple search is temporarily unavailable. Please retry.",
    );
    assertEquals(
        (flat.output as Record<string, Json>).code,
        "google_maps_simple_search_upstream_unavailable",
    );

    const nested = await runEndpoint({
        unit: await testSealedUnit("scrappa#taobao/search"),
        input: {
            queryParams: {
                query: "mechanical keyboard",
            },
        },
        mode: "replay",
        fixture: await loadFixture(
            `${ENDPOINTS}marketplaces/taobao-search/fixtures/upstream-unavailable.json`,
        ),
    });
    assertEquals(nested.httpStatus, 503);
    assertEquals(nested.isProviderError, true);
    assertEquals(nested.usage, { credits: {}, evidence: {} });
    assertEquals(
        (nested.output as Record<string, Json>).message,
        "The catalogue is temporarily unavailable. Please retry.",
    );
    assertEquals(
        (nested.output as Record<string, Json>).code,
        "UPSTREAM_UNAVAILABLE",
    );
});
