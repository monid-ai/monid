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
import { MAX_TTS_CHARS, TTS_MODELS } from "./schema/inputs.ts";

/**
 * Text-to-speech: the per-character card, the model as its selector, and
 * the gate as this endpoint meets it. The gate's own cases, on all three
 * endpoints that share it, are in provider.test.ts.
 */

const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const ID = "heygen#text-to-speech";
const PUBLIC_VOICE = "83548de556df48ba8c09c42a57c51d85";
const CLONE = "c10e0000000000000000000000000001";
const TEXT = "The tide came in slow."; // 22 characters
const OWNED: OwnedResource[] = [{
    resource: "heygen/voice",
    externalId: CLONE,
    data: { name: "Brand narrator (English)" },
}];

const speak = async (
    body: RunInput["body"],
    fixture: string,
    resources: OwnedResource[] = OWNED,
) => await runEndpoint({
    unit: await testSealedUnit(ID),
    input: { body },
    mode: "replay",
    fixture: await loadFixture(`${FIXTURES}${fixture}.json`),
    resources,
});

/** The pure estimate. A doc with a resource binding loads only with an
 *  ownership window, which `loadEndpoint` wires and `estimateEndpoint`
 *  does not. */
const promise = async (body: RunInput["body"]) =>
    (await loadEndpoint({
        unit: await testSealedUnit(ID),
        input: { body },
        mode: "replay",
    })).estimate({ body });

const rejects = async (body: RunInput["body"]) =>
    await assertRejects(
        async () => await promise(body),
        Error,
        "INVALID_INPUT",
        JSON.stringify(body),
    );

Deno.test("heygen#tts: bills the characters sent, on the default model's line", async () => {
    const result = await speak(
        { voice_id: CLONE, text: TEXT },
        "synthetic-speech-ok",
    );
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    // 22 characters x $0.000015
    assertEquals(result.usage, {
        credits: { default: 0.00033 },
        evidence: { "voice_1_character": 22 },
    });
    // the caller gets the speech itself, not HeyGen's envelope
    assertEquals(result.output, {
        audio_url: "https://files.example.com/synthetic/speech.wav",
        duration: 40.98396825396826,
    });
});

Deno.test("heygen#tts: the model routes the count, and the unselected line is absent", async () => {
    const result = await speak(
        { voice_id: CLONE, text: TEXT, model: "heygen-voice-1-turbo" },
        "synthetic-speech-ok",
    );
    // 22 characters x $0.000004
    assertEquals(result.usage, {
        credits: { default: 0.000088 },
        evidence: { "voice_1_turbo_character": 22 },
    });
});

Deno.test("heygen#tts: characters, not bytes", async () => {
    // 4 CJK characters and 4 ASCII: 16 UTF-8 bytes, 8 characters
    assertEquals(
        (await promise({
            voice_id: CLONE,
            text: "\u4f60\u597d\u4e16\u754cabcd",
        })).evidence,
        { "voice_1_character": 8 },
    );
});

Deno.test("heygen#tts: a character outside the basic plane is one character, in the limit and on the bill", async () => {
    // U+20BB7 is one character and two UTF-16 units. The schema's limit
    // counts characters, so 5,000 of them pass and 5,001 do not, and the
    // estimate and the settle count the same 5,000, never 10,000.
    const rare = "\u{20BB7}";
    assertEquals(rare.length, 2);
    const full = { voice_id: CLONE, text: rare.repeat(MAX_TTS_CHARS) };
    assertEquals((await promise(full)).evidence, {
        "voice_1_character": MAX_TTS_CHARS,
    });
    await rejects({ ...full, text: rare.repeat(MAX_TTS_CHARS + 1) });

    // an emoji beside plain text, on both lines and at the settle
    const mixed = { voice_id: CLONE, text: "ok \u{1F600}!" };
    assertEquals((await promise(mixed)).evidence, { "voice_1_character": 5 });
    assertEquals(
        (await promise({ ...mixed, model: "heygen-voice-1-turbo" })).evidence,
        { "voice_1_turbo_character": 5 },
    );
    const settled = await speak(mixed, "synthetic-speech-ok");
    assertEquals(settled.usage.evidence, { "voice_1_character": 5 });
});

Deno.test("heygen#tts: EVERY accepted model has its own line", async () => {
    // the fns name the turbo model as a literal (a closed term cannot
    // import the enum), so a model added to the schema without a line
    // would silently bill at the heygen-voice-1 rate. This fails instead.
    assertEquals([...TTS_MODELS], ["heygen-voice-1", "heygen-voice-1-turbo"]);
    const lines = [];
    for (const model of TTS_MODELS) {
        const { evidence } = await promise({
            voice_id: CLONE,
            text: "hi",
            model,
        });
        lines.push(Object.keys(evidence)[0]);
    }
    assertEquals(lines, ["voice_1_character", "voice_1_turbo_character"]);
});

Deno.test("heygen#tts: a public voice is read once by id, then spoken with", async () => {
    const result = await speak(
        { voice_id: PUBLIC_VOICE, text: TEXT },
        "synthetic-speech-public-voice",
        [],
    );
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage.evidence, { "voice_1_character": 22 });
});

Deno.test("heygen#tts: another workspace's clone is a 404, uncharged", async () => {
    const result = await speak(
        { voice_id: CLONE, text: TEXT },
        "synthetic-voice-not-public",
        [],
    );
    assertEquals(result.httpStatus, 404);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("heygen#tts: a refusal from HeyGen is provider data, zero usage", async () => {
    const result = await speak(
        { voice_id: CLONE, text: TEXT },
        "synthetic-speech-voice-not-ready",
    );
    assertEquals(result.httpStatus, 409);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(
        ((result.output as Record<string, Json>).error as Record<string, Json>)
            .code,
        "voice_not_ready",
    );
});

Deno.test("heygen#tts: the schema gate, with passing near twins", async () => {
    const body = { voice_id: CLONE, text: TEXT };
    await rejects({ text: TEXT });
    await rejects({ ...body, text: "" });
    await rejects({ ...body, text: "x".repeat(MAX_TTS_CHARS + 1) });
    // 31 hex characters, and uppercase
    await rejects({ ...body, voice_id: CLONE.slice(1) });
    await rejects({ ...body, voice_id: CLONE.toUpperCase() });
    // the no-charge model has no rate line and is not offered
    await rejects({ ...body, model: "heygen-voice-1-turbo-free" });
    await rejects({ ...body, expressiveness_boost: 1.1 });
    await rejects({ ...body, speed: 1.1 });

    const unit = await testSealedUnit(ID);
    for (
        const accepted of [
            { ...body, text: "x".repeat(MAX_TTS_CHARS) },
            { ...body, expressiveness_boost: 1, language: "en" },
            { ...body, with_timestamps: true, model: "heygen-voice-1-turbo" },
        ]
    ) {
        await assertInputAccepted({
            unit,
            input: { body: accepted },
            mode: "replay",
            resources: OWNED,
        });
    }
});

Deno.test({
    name: "heygen#tts live (gated on HEYGEN_API_KEY)",
    ignore: liveSkip("heygen"),
    fn: async () => {
        // a public voice on the cheaper model: 22 characters, well under
        // a cent
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: {
                body: {
                    voice_id: PUBLIC_VOICE,
                    text: TEXT,
                    model: "heygen-voice-1-turbo",
                },
            },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        const speech = result.output as Record<string, Json>;
        assert(typeof speech.audio_url === "string");
        assert(typeof speech.duration === "number");
        assertEquals(result.usage.evidence, { "voice_1_turbo_character": 22 });
    },
});
