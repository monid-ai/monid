import {
    assert,
    assertAlmostEquals,
    assertEquals,
    assertRejects,
} from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import { directTransport, Engine } from "@monid/connector-engine";
import { MAX_TTS_CHARS } from "./schema/inputs.ts";

const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const ID = "telnyx#text-to-speech/speech";
const ULTRA = "Telnyx.Ultra.002622d8-19d0-4567-a16a-f99c7397c062";

/** The credits fold is plain float arithmetic (23 x 0.0000055 lands
 *  within ~1e-18 of 0.0001265), so credits are asserted to a tolerance
 *  and evidence exactly. */
const EPS = 1e-12;

/** estimate is PURE: a transport that rejects proves no IO happens. */
const estimateFor = async (body: RunInput["body"]) => {
    const loaded = await new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: () => Promise.reject(new Error("estimate must not do IO")),
        }),
    }).load(await testSealedUnit(ID));
    return loaded.estimate({ body });
};

Deno.test("telnyx#text-to-speech/speech: compiled wire form and per-voice-family rate card", async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(
        unit.doc.request.url,
        "https://api.telnyx.com/v2/text-to-speech/speech",
    );
    assertEquals(unit.doc.request.method, "POST");
    const model = unit.doc.usage.model as {
        kind: string;
        components: Record<
            string,
            { unit: string; consumes: { credit: string; amount: number } }
        >;
    };
    assertEquals(model.kind, "COMPOSITE");
    const rates = Object.fromEntries(
        Object.entries(model.components).map((
            [id, line],
        ) => [id, [line.unit, line.consumes.credit, line.consumes.amount]]),
    );
    // amounts are the live voice-api pricing rows (2026-12-09)
    assertEquals(rates, {
        ultra_character: ["CHARACTER", "default", 0.000032],
        inworld_max_character: ["CHARACTER", "default", 0.00001],
        inworld_mini_character: ["CHARACTER", "default", 0.0000055],
    });
    // no vendor meter on the wire: the derived fold is the bill
    assertEquals(unit.doc.usage.consolidate, undefined);
    const body = unit.doc.input.schema.body as {
        additionalProperties: boolean;
        required: string[];
        properties: Record<string, Record<string, Json>>;
    };
    assertEquals(body.additionalProperties, false);
    assertEquals([...body.required].sort(), ["text", "voice"]);
    assertEquals(body.properties.output_type.default, "base64_output");
    assertEquals(body.properties.text.maxLength, MAX_TTS_CHARS);
});

Deno.test("telnyx#text-to-speech/speech happy (recorded 2026-12-09): Inworld Mini bills 23 characters, body passes through", async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${FIXTURES}text-to-speech.json`);
    const result = await runEndpoint({
        unit,
        input: {
            body: {
                voice: "Inworld.Mini.Aanya",
                text: "Your order has shipped.",
            },
        },
        mode: "replay",
        fixture,
    });

    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    // 23 characters x $0.0000055, compared within EPS, then the whole
    // usage object so no extra credit pool or evidence line slips by
    const charged = result.usage.credits.default;
    assertAlmostEquals(charged, 0.0001265, EPS);
    assertEquals(result.usage, {
        credits: { default: charged },
        evidence: { inworld_mini_character: 23 },
    });
    // no `data` envelope: the provider's fromResponse leaves it untouched
    assertEquals(result.output, fixture.calls[0].res.body);
    const audio = (result.output as { base64_audio: string }).base64_audio;
    assert(audio.length > 0, "base64_audio present");
});

Deno.test("telnyx#text-to-speech/speech: the voice prefix routes the count to its rate line", async () => {
    const cases: [string, string, number][] = [
        [ULTRA, "ultra_character", 0.000032],
        ["Inworld.Max.Aanya", "inworld_max_character", 0.00001],
        ["Inworld.Max.Hélène", "inworld_max_character", 0.00001],
        ["Inworld.Mini.Aanya", "inworld_mini_character", 0.0000055],
    ];
    for (const [voice, line, rate] of cases) {
        const estimate = await estimateFor({ voice, text: "Hello there." });
        assertEquals(estimate.evidence, { [line]: 12 }, voice);
        assertAlmostEquals(estimate.credits.default, 12 * rate, EPS, voice);
    }
});

Deno.test("telnyx#text-to-speech/speech: a character is a code point, so an emoji counts once", async () => {
    const estimate = await estimateFor({ voice: ULTRA, text: "Hi 😀" });
    assertEquals(estimate.evidence, { ultra_character: 4 });
});

Deno.test("telnyx#text-to-speech/speech 400 (recorded): unknown voice digested from errors[], zero usage", async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${FIXTURES}text-to-speech-unknown-voice.json`,
    );
    const result = await runEndpoint({
        unit,
        input: { body: { voice: "Inworld.Mini.Nobody", text: "Hello." } },
        mode: "replay",
        fixture,
    });

    assertEquals(result.httpStatus, 400);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const message = (result.output as { message: string }).message;
    assert(message.includes("Unknown voice: Nobody"), message);
});

Deno.test("telnyx#text-to-speech/speech 401 (recorded, shared chain): gateway errors[] digested, zero usage", async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${FIXTURES}unauthorized.json`);
    const result = await runEndpoint({
        unit,
        input: { body: { voice: ULTRA, text: "Hello." } },
        mode: "replay",
        fixture,
    });

    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(
        (result.output as { message: string }).message,
        "The API key looks malformed. Check that you copied it correctly.",
    );
});

Deno.test("telnyx#text-to-speech/speech: unpriced voices and bad bounds fail before the wire", async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${FIXTURES}text-to-speech.json`);
    const bad: Record<string, Json>[] = [
        { text: "Hello." },
        // families with no confirmed rate
        {
            voice: "Minimax.speech-2.8-turbo.English_radiant_girl",
            text: "Hi",
        },
        { voice: "Google.gemini-2.5-flash-tts.Achernar", text: "Hi" },
        { voice: "Telnyx.Qwen3TTS.9950aef7", text: "Hi" },
        { voice: "Telnyx.KokoroTTS.af_alloy", text: "Hi" },
        { voice: "XAI.eve", text: "Hi" },
        { voice: "Inworld.TTS2.Aanya", text: "Hi" },
        // the pricing selector is case-exact
        { voice: "telnyx.ultra.abc", text: "Hi" },
        { voice: ULTRA, text: "" },
        { voice: ULTRA, text: "x".repeat(MAX_TTS_CHARS + 1) },
        { voice: ULTRA, text: "Hi", output_type: "binary_output" },
        { voice: ULTRA, text: "Hi", provider: "minimax" },
        { voice: ULTRA, text: "Hi", telnyx: { voice_speed: 0.5 } },
        { voice: ULTRA, text: "Hi", telnyx: { voice_speed: 1.6 } },
        { voice: ULTRA, text: "Hi", telnyx: { volume: 0.4 } },
        { voice: ULTRA, text: "Hi", telnyx: { volume: 2.1 } },
        { voice: ULTRA, text: "Hi", telnyx: { sampling_rate: 44100 } },
        { voice: ULTRA, text: "Hi", telnyx: { response_format: "mp3" } },
    ];
    for (const body of bad) {
        await assertRejects(
            () =>
                runEndpoint({
                    unit,
                    input: { body },
                    mode: "replay",
                    fixture,
                }),
            Error,
            "INVALID_INPUT",
            JSON.stringify(body),
        );
    }
    // passing near-twins: every priced family and the documented edges
    const good: Record<string, Json>[] = [
        { voice: ULTRA, text: "x".repeat(MAX_TTS_CHARS) },
        { voice: "Inworld.Max.Aanya", text: "Hi" },
        { voice: "Inworld.Mini.Aanya", text: "Hi" },
        { voice: ULTRA, text: "Hi", output_type: "base64_output" },
        {
            voice: ULTRA,
            text: "Hi",
            telnyx: { voice_speed: 1.5, volume: 0.5, sampling_rate: 24000 },
        },
        {
            voice: ULTRA,
            text: "Hi",
            telnyx: { voice_speed: 0.6, volume: 2 },
        },
    ];
    for (const body of good) {
        await estimateEndpoint(unit, { body });
    }
});

Deno.test("telnyx#text-to-speech/speech: output_type is sent on the wire, and a 200 without audio fails", async () => {
    const unit = await testSealedUnit(ID);
    const sent: Json[] = [];
    const answer = (body: Json) =>
        new Engine({
            transport: directTransport({
                params: () => Promise.resolve({ apiKey: "test-key" }),
                fetch: (_input, init) => {
                    sent.push(JSON.parse(String(init?.body)));
                    return Promise.resolve(Response.json(body));
                },
            }),
        }).load(unit);
    const input = { body: { voice: ULTRA, text: "Hi" } };

    const result = await (await answer({ base64_audio: "AAAA" })).run(input);
    assertEquals(result.usage.evidence, { ultra_character: 2 });
    // without it Telnyx answers raw audio bytes instead of JSON
    assertEquals(sent[0], {
        voice: ULTRA,
        text: "Hi",
        output_type: "base64_output",
    });

    const silent = await answer({});
    await assertRejects(() => silent.run(input));
});

Deno.test("telnyx#text-to-speech/speech 422: the field-map error is digested, zero usage", async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${FIXTURES}unauthorized.json`);
    // the body the service answered live for a non-string `text`
    const body = { errors: { text: ["is invalid"] } };
    fixture.calls[0].res = { status: 422, body };
    const result = await runEndpoint({
        unit,
        input: { body: { voice: ULTRA, text: "Hello." } },
        mode: "replay",
        fixture,
    });

    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, { message: "text: is invalid", raw: body });
});

Deno.test({
    name: "telnyx#text-to-speech/speech live (gated on TELNYX_API_KEY)",
    ignore: liveSkip("telnyx"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: { body: { voice: "Inworld.Mini.Aanya", text: "Hi." } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(result.usage.evidence, { inworld_mini_character: 3 });
        const output = result.output as { base64_audio?: string };
        assert(
            typeof output.base64_audio === "string" &&
                output.base64_audio.length > 0,
            "base64_audio present",
        );
    },
});
