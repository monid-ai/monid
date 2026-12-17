import { assertEquals, assertRejects } from "@std/assert";
import type { OwnedResource, RunInput } from "@shared/core";
import { loadEndpoint, runEndpoint, testSealedUnit } from "@shared/testing";

/**
 * Deleting a cloned voice. Every test here runs WITHOUT a fixture, which
 * is the assertion that the run makes no upstream call: the delete itself
 * is the resource def's `release`, driven by the host from the settle
 * mark (resources/voice/resource.test.ts). For the same reason there is
 * no provider-error case and no live test: HeyGen is never asked.
 */

const ID = "heygen#voices/delete";
const PUBLIC_VOICE = "83548de556df48ba8c09c42a57c51d85";
const CLONE = "c10e0000000000000000000000000001";
const OWNED: OwnedResource[] = [{
    resource: "heygen/voice",
    externalId: CLONE,
    data: { name: "Brand narrator (English)" },
}];

const remove = async (voiceId: string, resources: OwnedResource[]) =>
    await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { pathParams: { voice_id: voiceId } },
        mode: "replay",
        resources,
    });

Deno.test("heygen#voices/delete: an owned voice is acknowledged and marked for release", async () => {
    const result = await remove(CLONE, OWNED);
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        voice_id: CLONE,
        status: "release_scheduled",
        note: "The voice is released from your workspace and is being " +
            "deleted at HeyGen.",
    });
    // the host's work order: release exactly this voice
    assertEquals(result.resources, {
        releases: [{ resource: "heygen/voice", externalId: CLONE }],
    });
});

Deno.test("heygen#voices/delete: a voice that is not the caller's is a 404 and marks nothing", async () => {
    // another workspace's clone, and a public voice nobody may delete
    for (const voiceId of [CLONE, PUBLIC_VOICE]) {
        const result = await remove(voiceId, []);
        assertEquals(result.httpStatus, 404, voiceId);
        assertEquals(result.isProviderError, true, voiceId);
        assertEquals(result.usage, { credits: {}, evidence: {} }, voiceId);
        assertEquals(result.resources, undefined, voiceId);
    }
});

Deno.test("heygen#voices/delete: the schema gate", async () => {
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
    await rejects({});
    // v1 carried the id in a body; here it is the path parameter it is
    await rejects({ body: { voice_id: CLONE } });
    await rejects({ pathParams: { voice_id: CLONE.slice(1) } });
    await rejects({ pathParams: { voice_id: CLONE, force: "true" } });
    // the passing twin is the first test: the same shape, one character
    // longer than the rejected id
});
