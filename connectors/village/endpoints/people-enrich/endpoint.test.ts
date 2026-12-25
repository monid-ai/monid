import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "village#v2/people/enrich";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const URL_ = "https://www.linkedin.com/in/alex-sample-example";

Deno.test(`${ID} realtime_only (synthetic): a live profile bills 1 credit`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    const result = await runEndpoint({
        unit,
        input: { body: { linkedin_url: URL_, mode: "realtime_only" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, {
        credits: { default: 1 },
        evidence: { RESULT: 1 },
    });
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test(`${ID} cached_only (synthetic): the same profile from the cache bills nothing`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    const result = await runEndpoint({
        unit,
        input: { body: { url: URL_, mode: "cached_only" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, { credits: {}, evidence: { RESULT: 0 } });
});

Deno.test(`${ID}: the estimate is the mode's price`, async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(
        (await estimateEndpoint(unit, {
            body: { linkedin_url: URL_, mode: "realtime_only" },
        })).credits,
        { default: 1 },
    );
    assertEquals(
        (await estimateEndpoint(unit, {
            body: { linkedin_url: URL_, mode: "cached_only" },
        })).credits,
        {},
    );
});

Deno.test(`${ID} no match (synthetic 404): zero usage`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-no-match.json`);
    const result = await runEndpoint({
        unit,
        input: { body: { linkedin_url: URL_, mode: "realtime_only" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 404);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test(`${ID}: mode is required and cached_first is not offered`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    const run = (body: Record<string, unknown>) =>
        runEndpoint({
            unit,
            input: { body: body as Record<string, Json> },
            mode: "replay",
            fixture,
        });
    for (
        const bad of [
            { linkedin_url: URL_ },
            { linkedin_url: URL_, mode: "cached_first" },
            { mode: "realtime_only" },
            { linkedin_url: URL_, url: URL_, mode: "realtime_only" },
            { linkedin_url: "", mode: "realtime_only" },
        ]
    ) {
        await assertRejects(() => run(bad), Error, "INVALID_INPUT");
    }
});

Deno.test({
    name: `${ID} live (gated on VILLAGE_API_KEY)`,
    ignore: liveSkip("village"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        // cached_only: a live check that costs nothing; a 404 (not cached)
        // is an acceptable answer too
        const result = await runEndpoint({
            unit,
            input: {
                body: {
                    linkedin_url: "https://www.linkedin.com/in/satyanadella",
                    mode: "cached_only",
                },
            },
            mode: "live",
        });
        // shape, not amounts: a 200 carries a person profile; a
        // cache miss is a 404 error body; anything else (401, 403, 5xx)
        // fails the test
        const seen = JSON.stringify(result.output);
        const output = result.output as Record<string, unknown>;
        if (result.httpStatus === 200) {
            assertEquals(result.isProviderError, false, seen);
            const data = output.data as Record<string, unknown>;
            assertEquals(typeof data.full_name, "string", seen);
            assertEquals(typeof data.linkedin_url, "string", seen);
        } else {
            assertEquals(result.httpStatus, 404, seen);
            assertEquals(result.isProviderError, true, seen);
            // Village nests the problem under `error`
            const error = output.error as Record<string, unknown>;
            assertEquals(error.type, "not_found", seen);
            assertEquals(error.status, 404, seen);
            assertEquals(typeof error.detail, "string", seen);
            assertEquals(result.usage, { credits: {}, evidence: {} });
        }
    },
});
