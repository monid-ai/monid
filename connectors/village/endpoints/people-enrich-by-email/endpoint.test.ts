import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "village#v2/people/enrich/by-email";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const EMAIL = "alex.sample@example.com";

Deno.test(`${ID} realtime_only (synthetic): a person found bills 1 + 1 for the live profile`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    const result = await runEndpoint({
        unit,
        input: { body: { email: EMAIL, mode: "realtime_only" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, {
        credits: { default: 2 },
        evidence: { person: 1, realtime_profile: 1 },
    });
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test(`${ID} cached_only (synthetic): bills nothing`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    const result = await runEndpoint({
        unit,
        input: { body: { email: EMAIL, mode: "cached_only" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, {
        credits: {},
        evidence: { person: 0, realtime_profile: 0 },
    });
});

Deno.test(`${ID} no match (synthetic 404): zero usage`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-no-match.json`);
    const result = await runEndpoint({
        unit,
        input: { body: { email: "nobody@example.com", mode: "realtime_only" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 404);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test(`${ID}: a valid email and a priced mode are required`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    for (
        const bad of [
            { email: EMAIL },
            { email: EMAIL, mode: "cached_first" },
            { email: "not-an-email", mode: "cached_only" },
            { mode: "cached_only" },
        ]
    ) {
        await assertRejects(
            () =>
                runEndpoint({
                    unit,
                    input: { body: bad as Record<string, Json> },
                    mode: "replay",
                    fixture,
                }),
            Error,
            "INVALID_INPUT",
        );
    }
});

Deno.test({
    name: `${ID} live (gated on VILLAGE_API_KEY)`,
    ignore: liveSkip("village"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: {
                body: { email: "nobody@example.com", mode: "cached_only" },
            },
            mode: "live",
        });
        // shape, not amounts: a 200 carries the person's profile; a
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
