import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, OwnedResource, RunInput } from "@shared/core";
import {
    assertInputAccepted,
    liveSkip,
    loadEndpoint,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

/**
 * Reading one voice. The key reads every voice of the workspace behind
 * it, so what matters here is who may read which; the gate's cases on all
 * three endpoints that share it are in provider.test.ts.
 */

const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const ID = "heygen#voices/get";
const PUBLIC_VOICE = "83548de556df48ba8c09c42a57c51d85";
const CLONE = "c10e0000000000000000000000000001";
const OWNED: OwnedResource[] = [{
    resource: "heygen/voice",
    externalId: CLONE,
    data: { name: "Brand narrator (English)" },
}];

const read = async (
    voiceId: string,
    fixture: string,
    resources: OwnedResource[],
) => await runEndpoint({
    unit: await testSealedUnit(ID),
    input: { pathParams: { voice_id: voiceId } },
    mode: "replay",
    fixture: await loadFixture(`${FIXTURES}${fixture}.json`),
    resources,
});

const rejects = async (input: RunInput) =>
    await assertRejects(
        async () =>
            (await loadEndpoint({
                unit: await testSealedUnit(ID),
                input,
                mode: "replay",
            })).estimate(input),
        Error,
        "INVALID_INPUT",
        JSON.stringify(input),
    );

Deno.test("heygen#voices/get: the owner reads their clone, free", async () => {
    const fixture = await loadFixture(`${FIXTURES}synthetic-voice-read.json`);
    const result = await read(CLONE, "synthetic-voice-read", OWNED);
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    // the voice itself, not HeyGen's envelope
    assertEquals(
        result.output,
        (fixture.calls[0].res.body as Record<string, Json>).data,
    );
});

Deno.test("heygen#voices/get: the same id read by anyone else does not exist", async () => {
    const result = await read(CLONE, "synthetic-voice-not-public", []);
    assertEquals(result.httpStatus, 404);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        error: { code: "voice_not_found", message: "Voice not found." },
    });
});

Deno.test("heygen#voices/get: HeyGen's own 404 is provider data", async () => {
    const unit = await testSealedUnit(ID);
    const origin = new URL(unit.doc.request.url).origin;
    const result = await runEndpoint({
        unit,
        input: { pathParams: { voice_id: CLONE } },
        mode: "replay",
        resources: OWNED,
        fixture: {
            name: "voice-deleted-upstream",
            description:
                "an owned voice that no longer exists at HeyGen: the read " +
                "answers HeyGen's 404",
            calls: [{
                req: {
                    method: "GET",
                    url: `${origin}/v3/models/audio/voices/${CLONE}`,
                },
                res: {
                    status: 404,
                    // HeyGen's shape, recorded 2026-12-02 (the request id
                    // zeroed)
                    body: {
                        error: {
                            code: "voice_not_found",
                            doc_url:
                                "https://developers.heygen.com/docs/error-codes#voice-not-found",
                            message: "Voice not found",
                            request_id: "00000000000000000000000000000000",
                        },
                    },
                },
            }],
        },
    });
    assertEquals(result.httpStatus, 404);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("heygen#voices/get: the schema gate, with a passing near twin", async () => {
    await rejects({});
    // v1 carried the id in a body; here it is the path parameter it is
    await rejects({ body: { voice_id: CLONE } });
    await rejects({ pathParams: { voice_id: CLONE.slice(1) } });
    await rejects({ pathParams: { voice_id: `${CLONE}/../` } });
    await rejects({ pathParams: { voice_id: CLONE, type: "private" } });
    await assertInputAccepted({
        unit: await testSealedUnit(ID),
        input: { pathParams: { voice_id: PUBLIC_VOICE } },
        mode: "replay",
        resources: OWNED,
    });
});

Deno.test({
    name: "heygen#voices/get live (gated on HEYGEN_API_KEY)",
    ignore: liveSkip("heygen"),
    fn: async () => {
        // a public voice named in HeyGen's own documentation
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { pathParams: { voice_id: PUBLIC_VOICE } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        const voice = result.output as Record<string, Json>;
        assertEquals(voice.voice_id, PUBLIC_VOICE);
        assert(typeof voice.status === "string");
    },
});
