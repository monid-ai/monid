import { assert, assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import { getPath, type Json, type RunInput } from "@shared/core";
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

const ID = "scrappa#facebook-ad-library/search";
const FIXTURES = fromFileUrl(new URL("./fixtures/", import.meta.url));
const INPUT: RunInput = {
    "queryParams": {
        "query": "nike",
        "country": "US",
        "active_status": "ACTIVE",
    },
};
/** Where the endpoint's main result sits in the vendor body. */
const RESULT_PATH = "$.ads";

const present = (value: Json | undefined): boolean =>
    typeof value === "string"
        ? value.length > 0
        : Array.isArray(value)
        ? value.length > 0
        : typeof value === "object" && value !== null
        ? Object.keys(value).length > 0
        : typeof value === "number" || typeof value === "boolean";

Deno.test(`${ID} happy (recorded): the vendor body relayed untouched`, async () => {
    const fixture = await loadFixture(`${FIXTURES}happy.json`);
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: INPUT,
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
    const main = getPath(body, RESULT_PATH);
    assert(Array.isArray(main), "the result is a list");
    assert(present(main), "the fixture carries the result");
});

Deno.test(`${ID} provider error: a 401 is data and bills nothing`, async () => {
    await assertProviderError(ID, FIXTURES);
});

Deno.test(`${ID} schema gate: a bad value is refused, its near-twin passes`, async () => {
    await assertSchemaGate(ID, { page_id: "12a" }, { page_id: "123" });
    await assertSchemaGate(ID, { query: "" }, { query: "n" });
    await assertSchemaGate(ID, { "sort_data[mode]": "newest" }, {
        "sort_data[mode]": "total_impressions",
    });
});

Deno.test(`${ID} input gate: a search needs a query or a page_id`, async () => {
    await assertInputGate(
        ID,
        [{ queryParams: {} }, { queryParams: { query: "" } }],
        [{ queryParams: { query: "nike" } }, {
            queryParams: { page_id: "123456789" },
        }, { queryParams: { query: "nike", page_id: "123456789" } }],
    );
});

Deno.test({
    name: `${ID} live (gated on SCRAPPA_CREDENTIALS_API_KEY)`,
    ignore: liveSkip("scrappa"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        let result = await runEndpoint({ unit, input: INPUT, mode: "live" });
        // a briefly unavailable upstream answers a free, retryable 503
        for (
            let attempt = 0;
            attempt < 3 && result.httpStatus === 503;
            attempt++
        ) {
            await new Promise((resolve) => setTimeout(resolve, 3_000));
            result = await runEndpoint({ unit, input: INPUT, mode: "live" });
        }
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertUsageShape(result.usage);
        const main = getPath(result.output, RESULT_PATH);
        assert(Array.isArray(main), "the result is a list");
        assert(present(main), "the result is present");
    },
});
