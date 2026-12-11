import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    estimateEndpoint,
    type Fixture,
    liveSkip,
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";

const ID = "sosfinder#search";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const BY_ID = {
    state: "FL",
    business_name: "F09000002525",
    by: "documentNumber",
};
const CHARGED = { credits: { default: 1 }, evidence: { RESULT: 1 } };

/** One 200 exchange for `query`, answering `body` — the billing table's
 *  replay chain (the engine issues exactly this url for these params). */
const answer = (query: Record<string, string>, body: Json): Fixture => ({
    name: "inline",
    description: "inline 200 envelope for the charge-policy table",
    calls: [{
        req: {
            method: "GET",
            url: `https://api.sosfinder.com/search?${
                new URLSearchParams(query).toString()
            }`,
        },
        res: { status: 200, body },
    }],
});

Deno.test("sosfinder: compiled docs — one host, one shared charge-policy fn, a free coverage list", async () => {
    const bundle = await testBundle();
    const search = bundle.endpoints["sosfinder#search"];
    const ucc = bundle.endpoints["sosfinder#ucc/search"];
    const states = bundle.endpoints["sosfinder#ucc/states"];
    assertEquals(search.request.url, "https://api.sosfinder.com/search");
    assertEquals(ucc.request.url, "https://api.sosfinder.com/ucc/search");
    assertEquals(states.request.url, "https://api.sosfinder.com/ucc/states");
    // the same SOSfinder charge policy settles both metered endpoints, and
    // byte-identical sources intern to ONE fnTable entry
    assertEquals(search.usage.evidence.$fn.key, ucc.usage.evidence.$fn.key);
    assertEquals(search.usage.estimate.$fn.key, ucc.usage.estimate.$fn.key);
    // no body meter (SOSfinder reports its charge in a header only)
    assertEquals(search.usage.consolidate, undefined);
    assertEquals(ucc.usage.consolidate, undefined);
    assertEquals(
        bundle.fnTable[states.usage.evidence.$fn.key].provenance,
        "core#usage.synthesizedEmpty",
    );
});

Deno.test(`${ID} happy (recorded 2026-12-08): a by-id lookup is one lookup`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    const result = await runEndpoint({
        unit,
        input: { queryParams: BY_ID },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, CHARGED);
    // no output projection: the normalized envelope IS the contract
    assertEquals(result.output, fixture.calls[0].res.body);
    const output = result.output as {
        count: number;
        bestMatch: { name: string; entityId: string };
    };
    assertEquals(output.count, 1);
    assertEquals(output.bestMatch.entityId, "F09000002525");
});

Deno.test(`${ID}: SOSfinder's charge policy, case by case`, async (t) => {
    const unit = await testSealedUnit(ID);
    const query = { state: "TX", business_name: "Acme" };
    const cases: [string, Json, number][] = [
        ["records returned", {
            success: true,
            count: 1,
            bestMatch: { name: "ACME LLC" },
            results: [{ name: "ACME LLC" }],
            error: null,
            blocked: false,
        }, 1],
        ["a genuine no-match (the registry answered)", {
            success: false,
            count: 0,
            bestMatch: null,
            results: [],
            error: "No matching entity found for 'Acme'",
            blocked: false,
        }, 1],
        ["a caller error: unsupported state", {
            ErrorMessage: "Unsupported state: 'Atlantis'",
            supportedStates: ["texas"],
        }, 1],
        ["a caller error: query too broad", {
            success: false,
            results: [],
            error: "Search too broad — refine the name",
            blocked: false,
        }, 1],
        ["the registry blocked us", {
            success: false,
            results: [],
            error: "Registry answered with a challenge",
            blocked: true,
        }, 0],
        ["registry maintenance", {
            success: false,
            results: [],
            error: "Scheduled maintenance",
            blocked: false,
            maintenance: true,
            availableAt: "2026-12-09T06:00:00Z",
        }, 0],
        ["our scraper failed", {
            success: false,
            results: [],
            error: "Search request failed: 404 Not Found",
            blocked: false,
        }, 0],
        ["an endpoint exception caught into ErrorMessage", {
            ErrorMessage: "list index out of range",
        }, 0],
        ["an unexplained success:false", {
            success: false,
            results: [],
            error: "Something odd",
            blocked: false,
        }, 0],
    ];
    for (const [label, body, lookups] of cases) {
        await t.step(`${label} → ${lookups}`, async () => {
            const result = await runEndpoint({
                unit,
                input: { queryParams: query },
                mode: "replay",
                fixture: answer(query, body),
            });
            assertEquals(result.httpStatus, 200);
            assertEquals(result.usage.evidence, { RESULT: lookups });
            assertEquals(
                result.usage.credits,
                lookups === 0 ? {} : { default: lookups },
            );
        });
    }
});

Deno.test(`${ID} provider error (synthetic 401): zero usage, the {error} envelope digested`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture: Fixture = {
        name: "synthetic-provider-error",
        description: "SYNTHETIC — SOSfinder's key middleware answer to a " +
            "request with no x-api-key (api/main.py): 401 {error}.",
        calls: [{
            req: {
                method: "GET",
                url: "https://api.sosfinder.com/search?state=FL&business_name=" +
                    "F09000002525&by=documentNumber",
            },
            res: {
                status: 401,
                body: { error: "Missing API key in the header" },
            },
        }],
    };
    const result = await runEndpoint({
        unit,
        input: { queryParams: BY_ID },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const output = result.output as { message: string };
    assertEquals(output.message, "Missing API key in the header");
});

Deno.test(`${ID}: the schema gate — required fields and strictness`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    for (
        const bad of [
            {},
            { state: "FL" },
            { business_name: "Tesla" },
            { state: "", business_name: "Tesla" },
            { state: "FL", business_name: "Tesla", raw: "true" },
        ]
    ) {
        await assertRejects(
            () =>
                runEndpoint({
                    unit,
                    input: { queryParams: bad as Record<string, Json> },
                    mode: "replay",
                    fixture,
                }),
            Error,
            "INVALID_INPUT",
        );
    }
    // the passing near-twins (pure estimate — no fixture, no IO)
    for (
        const good of <Record<string, Json>[]> [
            { state: "FL", business_name: "Tesla" },
            { state: "new york", business_name: "123456", by: "entityId" },
        ]
    ) {
        assertEquals(
            await estimateEndpoint(unit, { queryParams: good }),
            CHARGED,
        );
    }
});

Deno.test({
    name: `${ID} live (gated on SOSFINDER_API_KEY)`,
    ignore: liveSkip("sosfinder"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: { queryParams: BY_ID },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output).slice(0, 500),
        );
        assert(
            Array.isArray((result.output as { results?: unknown }).results),
            "results array present",
        );
    },
});
