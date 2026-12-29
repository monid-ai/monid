import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    assertInputAccepted,
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

/**
 * The public voice list. That it can only ever ask for `type=public` is a
 * wire fact, asserted in provider.test.ts; the fixture's url here pins the
 * same query.
 */

const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const ID = "heygen#voices";

const rejects = async (input: RunInput) =>
    await assertRejects(
        async () => await estimateEndpoint(await testSealedUnit(ID), input),
        Error,
        "INVALID_INPUT",
        JSON.stringify(input),
    );

Deno.test("heygen#voices: a page is free and keeps its paging fields", async () => {
    const fixture = await loadFixture(`${FIXTURES}synthetic-voices-page.json`);
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { queryParams: { limit: 2 } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    // the one envelope that is NOT unwrapped: `data` is the list, and
    // has_more / next_token sit beside it
    assertEquals(result.output, fixture.calls[0].res.body);
    const page = result.output as Record<string, Json>;
    assertEquals((page.data as Json[]).length, 2);
    assertEquals(page.next_token, "tok-2");
});

Deno.test("heygen#voices: an error from HeyGen is provider data", async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: { queryParams: { token: "expired" } },
        mode: "replay",
        fixture: {
            name: "bad-token",
            description: "HeyGen refuses a paging token it does not know",
            calls: [{
                req: {
                    method: "GET",
                    url: `${unit.doc.request.url}?token=expired&type=public`,
                },
                res: {
                    status: 400,
                    body: {
                        error: {
                            code: "invalid_parameter",
                            message: "Invalid pagination token.",
                            param: "token",
                        },
                    },
                },
            }],
        },
    });
    assertEquals(result.httpStatus, 400);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("heygen#voices: the schema gate, with passing near twins", async () => {
    await rejects({ queryParams: { limit: 0 } });
    await rejects({ queryParams: { limit: 101 } });
    await rejects({ queryParams: { limit: 2.5 } });
    await rejects({ queryParams: { token: "" } });
    // the public-list filters are not offered yet
    await rejects({ queryParams: { language: "en" } });

    const unit = await testSealedUnit(ID);
    const accepted: RunInput[] = [
        {},
        { queryParams: {} },
        { queryParams: { limit: 1 } },
        { queryParams: { limit: 100, token: "tok-2" } },
    ];
    for (const input of accepted) {
        await assertInputAccepted({ unit, input, mode: "replay" });
    }
});

Deno.test({
    name: "heygen#voices live (gated on HEYGEN_API_KEY)",
    ignore: liveSkip("heygen"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { queryParams: { limit: 2 } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        const page = result.output as Record<string, Json>;
        assert(Array.isArray(page.data));
        for (const voice of page.data as Record<string, Json>[]) {
            assert(typeof voice.voice_id === "string");
        }
        assertEquals(result.usage, { credits: {}, evidence: {} });
    },
});
