import { assert, assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import { getPath, type Json, type RunInput } from "@shared/core";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import {
    assertProviderError,
    assertSchemaGate,
    assertUsageShape,
} from "../../../test-helpers.ts";

const ID = "scrappa#web-scraper/crawl";
const FIXTURES = fromFileUrl(new URL("./fixtures/", import.meta.url));
const INPUT: RunInput = {
    "body": {
        "url": "https://scrappa.co/docs",
        "limit": 2,
        "max_depth": 1,
        "format": "markdown",
    },
};
/** Where the endpoint's main result sits in the vendor body. */
const RESULT_PATH = "$.data.pages";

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
        { credits: { default: 2 }, evidence: { PAGE: 2 } },
    );
    // no fromResponse: the body arrives exactly as the vendor sent it
    const body = fixture.calls[0].res.body;
    assertEquals(result.output, body);
    assert(
        present(getPath(body, RESULT_PATH)),
        "the fixture carries the result",
    );
});

Deno.test(`${ID} provider error: a 401 is data and bills nothing`, async () => {
    await assertProviderError(ID, FIXTURES);
});

Deno.test(`${ID} schema gate: a bad value is refused, its near-twin passes`, async () => {
    await assertSchemaGate(ID, { limit: 101 }, { limit: 100 }, "body");
});

Deno.test(`${ID} estimate: a crawl without a limit holds the vendor default of 10 pages`, async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(
        await estimateEndpoint(unit, { body: { url: "https://scrappa.co" } }),
        { credits: { default: 10 }, evidence: { PAGE: 10 } },
    );
    assertEquals(
        await estimateEndpoint(unit, {
            body: { url: "https://scrappa.co", limit: 3 },
        }),
        { credits: { default: 3 }, evidence: { PAGE: 3 } },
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
        assert(
            present(getPath(result.output, RESULT_PATH)),
            "the result is present",
        );
    },
});
