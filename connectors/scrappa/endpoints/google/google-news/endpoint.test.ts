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

const ID = "scrappa#google/news";
const FIXTURES = fromFileUrl(new URL("./fixtures/", import.meta.url));
/** Where the endpoint's main result sits in the vendor body. */
const RESULT_PATH = "$.news_results";

Deno.test(`${ID} happy (recorded): one credit, the vendor body relayed untouched`, async () => {
    const fixture = await loadFixture(`${FIXTURES}happy.json`);
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { queryParams: { "q": "openai" } },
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

Deno.test(`${ID} provider error: the shared 401 replays as recorded through its url binding`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { queryParams: { q: "coffee" } },
        mode: "replay",
        fixture: await loadFixture(
            `${FIXTURES}../../../../fixtures/unauthorized.json`,
        ),
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test(`${ID} schema gate: a bad value is refused, its near-twin passes`, async () => {
    await assertSchemaGate(ID, { gl: "u" }, { gl: "us" });
    await assertSchemaGate(ID, { q: "" }, { q: "nasa" });
});

Deno.test(`${ID} input gate: a token-only browse needs a non-empty token`, async () => {
    const tokens = [
        "topic_token",
        "publication_token",
        "section_token",
        "story_token",
    ];
    await assertInputGate(
        ID,
        [
            ...tokens.map((token) => ({ queryParams: { [token]: "" } })),
            { queryParams: { kgmid: "" } },
            { queryParams: { kgmid: "m/0k8z" } },
        ],
        [
            ...tokens.map((token) => ({ queryParams: { [token]: "abc" } })),
            { queryParams: { kgmid: "/m/0k8z" } },
            { queryParams: { topic_token: "abc", page: 2 } },
        ],
    );
});

Deno.test({
    name: `${ID} live (gated on SCRAPPA_CREDENTIALS_API_KEY)`,
    ignore: liveSkip("scrappa"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        let result = await runEndpoint({
            unit,
            input: { queryParams: { "q": "openai" } },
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
                input: { queryParams: { "q": "openai" } },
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
