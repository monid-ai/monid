import { assert, assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import { getPath } from "@shared/core";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import {
    assertInputGate,
    assertProviderError,
    assertSchemaGate,
    assertUsageShape,
} from "../../../test-helpers.ts";

const ID = "scrappa#google/jobs";
const FIXTURES = fromFileUrl(new URL("./fixtures/", import.meta.url));
/** Where the endpoint's main result sits in the vendor body. */
const RESULT_PATH = "$.jobs_results";

Deno.test(`${ID} happy (recorded): one credit, the vendor body relayed untouched`, async () => {
    const fixture = await loadFixture(`${FIXTURES}happy.json`);
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { queryParams: { "q": "barista new york" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(
        result.usage,
        { credits: { default: 1 }, evidence: { RESULT: 1 } },
    );
    // no fromResponse: the body arrives exactly as the vendor sent it
    const body = fixture.calls[0].res.body;
    assertEquals(result.output, body);
    const found = getPath(body, RESULT_PATH);
    assert(
        Array.isArray(found) && found.length > 0,
        "the fixture carries results",
    );
});

Deno.test(`${ID} provider error: a 401 is data and bills nothing`, async () => {
    await assertProviderError(ID, FIXTURES);
});

Deno.test(`${ID} schema gate: a bad value is refused, its near-twin passes`, async () => {
    await assertSchemaGate(ID, { q: "x".repeat(501) }, { q: "x".repeat(500) });
    await assertSchemaGate(ID, { q: "" }, { q: "x" });
    await assertSchemaGate(ID, { next_page_token: "" }, {
        next_page_token: "abc",
    });
    await assertSchemaGate(ID, { uule: "" }, { uule: "w+CAIQICIGQmVybGlu" });
    await assertSchemaGate(ID, { uds: "" }, { uds: "abc" });
    await assertSchemaGate(ID, { google_domain: "" }, {
        google_domain: "google.de",
    });
    await assertSchemaGate(ID, { lrad: "7" }, {
        lrad: "25",
        uule: "w+CAIQICIGQmVybGlu",
    });
});

Deno.test(`${ID} input gate: a search needs q or a next_page_token`, async () => {
    await assertInputGate(
        ID,
        [{ queryParams: {} }, { queryParams: { hl: "de" } }],
        [{ queryParams: { q: "barista new york" } }, {
            queryParams: { next_page_token: "dG9rZW4=" },
        }, { queryParams: { q: "barista", next_page_token: "dG9rZW4=" } }],
    );
});

Deno.test({
    name: `${ID} live (gated on SCRAPPA_CREDENTIALS_API_KEY)`,
    ignore: liveSkip("scrappa"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        let result = await runEndpoint({
            unit,
            input: { queryParams: { "q": "barista new york" } },
            mode: "live",
        });
        // a briefly unavailable upstream answers a free, retryable 503
        for (
            let attempt = 0;
            attempt < 3 && result.httpStatus === 503;
            attempt++
        ) {
            await new Promise((resolve) => setTimeout(resolve, 3_000));
            result = await runEndpoint({
                unit,
                input: { queryParams: { "q": "barista new york" } },
                mode: "live",
            });
        }
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertUsageShape(result.usage);
        const found = getPath(result.output, RESULT_PATH);
        assert(Array.isArray(found), "the result group is an array");
    },
});
