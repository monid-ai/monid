import { assert, assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import { getPath, type RunInput } from "@shared/core";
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

const ID = "scrappa#x-twitter/profile";
const FIXTURES = fromFileUrl(new URL("./fixtures/", import.meta.url));
const INPUT: RunInput = { "queryParams": { "handle": "NASA" } };
/** Where the endpoint's main result sits in the vendor body. */
const RESULT_PATH = "$.user";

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
    const found = getPath(body, RESULT_PATH);
    assert(
        typeof found === "object" && found !== null &&
            !Array.isArray(found) && Object.keys(found).length > 0,
        "the fixture carries the object",
    );
});

Deno.test(`${ID} provider error: a 401 is data and bills nothing`, async () => {
    await assertProviderError(ID, FIXTURES);
});

Deno.test(`${ID} schema gate: a bad value is refused, its near-twin passes`, async () => {
    await assertSchemaGate(ID, { handle: "toolonghandle12345" }, {
        handle: "NASA",
    });
});

Deno.test(`${ID} input gate: a post needs a handle or a rest_id`, async () => {
    await assertInputGate(
        ID,
        [{ queryParams: {} }],
        [{ queryParams: { handle: "NASA" } }, {
            queryParams: { rest_id: "11348282" },
        }, { queryParams: { handle: "NASA", rest_id: "11348282" } }],
    );
});

Deno.test(`${ID} input gate: an empty handle or rest_id is refused, a filled one passes`, async () => {
    await assertInputGate(
        ID,
        [{ queryParams: { handle: "" } }, { queryParams: { rest_id: "" } }],
        [{ queryParams: { handle: "NASA" } }],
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
        const found = getPath(result.output, RESULT_PATH);
        assert(
            typeof found === "object" && found !== null &&
                !Array.isArray(found),
            "the result group is an object",
        );
    },
});
