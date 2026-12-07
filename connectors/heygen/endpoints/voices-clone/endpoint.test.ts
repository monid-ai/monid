import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { RunInput } from "@shared/core";
import {
    assertInputAccepted,
    loadEndpoint,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

/**
 * Cloning a voice: the provision seed (what the host persists as the owned
 * resource) and the caller's label. What goes on the wire, the run id as
 * the upstream name and as the idempotency key, is in provider.test.ts.
 * No live test: a clone is durable state in the HeyGen workspace and
 * needs a caller-supplied recording.
 */

const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const ID = "heygen#voices/clone";
const CLONE = "c10e0000000000000000000000000001";
const BODY = {
    name: "Brand narrator (English)",
    audio: [{ type: "url", url: "https://cdn.example.com/me.wav" }],
};

const rejects = async (body: RunInput["body"]) =>
    await assertRejects(
        async () =>
            (await loadEndpoint({
                unit: await testSealedUnit(ID),
                input: { body },
                mode: "replay",
            })).estimate({ body }),
        Error,
        "INVALID_INPUT",
        JSON.stringify(body),
    );

Deno.test("heygen#voices/clone: a 202 provisions the voice under the caller's label", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: BODY },
        mode: "replay",
        fixture: await loadFixture(
            `${FIXTURES}synthetic-voice-clone-accepted.json`,
        ),
    });
    assertEquals(result.httpStatus, 202);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        voice_id: CLONE,
        name: "Brand narrator (English)",
    });
    // the host's work order: one owned voice, free to hold
    assertEquals(result.resources, {
        provisions: [{
            resource: "heygen/voice",
            externalId: CLONE,
            identifier: "Brand narrator (English)",
            data: { name: "Brand narrator (English)" },
        }],
    });
});

Deno.test("heygen#voices/clone: a refusal provisions nothing", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: { ...BODY, gender: "female" } },
        mode: "replay",
        fixture: await loadFixture(
            `${FIXTURES}synthetic-voice-clone-rejected.json`,
        ),
    });
    assertEquals(result.httpStatus, 400);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.resources, undefined);
});

Deno.test("heygen#voices/clone: a 2xx with no voice id is never 'nothing provisioned'", async () => {
    const unit = await testSealedUnit(ID);
    const error = await runEndpoint({
        unit,
        input: { body: BODY },
        mode: "replay",
        fixture: {
            name: "accepted-without-id",
            description:
                "a 202 whose voice_id is null: HeyGen says it created a " +
                "voice that cannot be named, so the run must fail loudly " +
                "instead of leaving an untracked clone",
            calls: [{
                req: { method: "POST", url: unit.doc.request.url },
                res: { status: 202, body: { data: { voice_id: null } } },
            }],
        },
    }).catch((caught: Error) => caught);
    assert(error instanceof Error, "the run must not complete");
});

Deno.test("heygen#voices/clone: the schema gate, with passing near twins", async () => {
    const { name: _name, ...noName } = BODY;
    await rejects(noName);
    await rejects({ ...BODY, name: "" });
    await rejects({ ...BODY, name: "x".repeat(101) });
    // exactly one recording
    await rejects({ ...BODY, audio: [] });
    await rejects({ ...BODY, audio: [...BODY.audio, ...BODY.audio] });
    await rejects({
        ...BODY,
        audio: [{ type: "asset_id", asset_id: "abc" }],
    });
    // a designed voice has no rate here and is not offered
    await rejects({ ...BODY, mode: "design" });
    // a similarity HeyGen offered briefly and withdrew
    await rejects({ ...BODY, similarity: "mel" });

    const unit = await testSealedUnit(ID);
    for (
        const body of [
            { ...BODY, name: "x".repeat(100) },
            { ...BODY, similarity: "max", remove_background_noise: false },
            {
                ...BODY,
                image: { type: "url", url: "https://cdn.example.com/me.jpg" },
            },
        ]
    ) {
        await assertInputAccepted({ unit, input: { body }, mode: "replay" });
    }
});
