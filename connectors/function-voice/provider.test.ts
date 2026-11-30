import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    estimateEndpoint,
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";
import { directTransport, Engine } from "@monid/connector-engine";
import { m4a, pcm, wav } from "./test-data.ts";

const FIXTURES = fromFileUrl(new URL("./fixtures/", import.meta.url));
const DICTATE = "function-voice#v1/audio/dictate";
const TRANSCRIBE = "function-voice#v1/audio/transcribe";
const ENDPOINTS = [
    { id: DICTATE, model: "function/dictate-1.2", perHour: 0.49 },
    { id: TRANSCRIBE, model: "function/transcribe-1.2", perHour: 0.39 },
];

const audio = (data: string, format = "wav") => ({
    body: { input_audio: { data, format } },
});

// MARK: Estimate

Deno.test("estimate: WAV length off its own header, floored at the 10-second minimum", async () => {
    for (const { id, perHour } of ENDPOINTS) {
        const unit = await testSealedUnit(id);
        const cases: [string, number][] = [
            [wav(3), 10],
            [wav(30), 30],
            // a recorder's padding chunk before `data` (macOS writes FLLR)
            [wav(25, { padding: 4008 }), 25],
            [wav(12, { rate: 44100, channels: 2 }), 12],
        ];
        for (const [data, seconds] of cases) {
            const estimate = await estimateEndpoint(unit, audio(data));
            assertEquals(estimate.evidence, { SECOND: seconds });
            assert(
                Math.abs(estimate.credits.default - seconds * perHour / 3600) <
                    1e-12,
            );
        }
    }
});

Deno.test("estimate: raw PCM from its byte count and sample_rate (16 kHz when left out)", async () => {
    const unit = await testSealedUnit(TRANSCRIBE);
    assertEquals(
        (await estimateEndpoint(unit, audio(pcm(20), "pcm"))).evidence,
        { SECOND: 20 },
    );
    assertEquals(
        (await estimateEndpoint(unit, {
            body: {
                input_audio: { data: pcm(40, 8000), format: "pcm" },
                sample_rate: 8000,
            },
        })).evidence,
        { SECOND: 40 },
    );
    assertEquals(
        (await estimateEndpoint(unit, audio(pcm(1), "pcm"))).evidence,
        { SECOND: 10 },
    );
});

Deno.test("estimate: M4A holds the 10-minute most a request may carry", async () => {
    const unit = await testSealedUnit(DICTATE);
    assertEquals(
        (await estimateEndpoint(unit, audio(m4a(), "m4a"))).evidence,
        { SECOND: 600 },
    );
});

Deno.test("estimate: the bytes decide the format, not `format`", async () => {
    const unit = await testSealedUnit(DICTATE);
    // a WAV declared as pcm is still read as a WAV, as Function reads it
    assertEquals(
        (await estimateEndpoint(unit, audio(wav(30), "pcm"))).evidence,
        { SECOND: 30 },
    );
});

// MARK: Wire

Deno.test("wire: each endpoint pins its own model; the caller's fields go as sent; Bearer auth", async () => {
    for (const { id, model } of ENDPOINTS) {
        const sent: { url: string; auth: string | null; body: Json }[] = [];
        const engine = new Engine({
            transport: directTransport({
                params: () => Promise.resolve({ apiKey: "fn_live_test" }),
                fetch: (input, init) => {
                    sent.push({
                        url: String(input),
                        auth: new Headers(init?.headers).get("authorization"),
                        body: JSON.parse(String(init?.body)),
                    });
                    return Promise.resolve(
                        Response.json({
                            text: "Hi.",
                            usage: { seconds: 1, cost: 0.0001 },
                        }),
                    );
                },
            }),
        });
        const loaded = await engine.load(await testSealedUnit(id));
        const data = wav(1);
        await loaded.run({
            body: {
                input_audio: { data, format: "wav" },
                language: "es",
                keyterms: ["Superwall"],
            },
        });
        assertEquals(sent, [{
            url: "https://functionvoice.ai/api/v1/audio/transcriptions",
            auth: "Bearer fn_live_test",
            body: {
                input_audio: { data, format: "wav" },
                language: "es",
                keyterms: ["Superwall"],
                sample_rate: 16000,
                model,
            },
        }]);
    }
});

// MARK: Schema

Deno.test("schema: strict body; model is the endpoint's, never the caller's", async () => {
    const unit = await testSealedUnit(DICTATE);
    const fixture = await loadFixture(`${FIXTURES}synthetic-dictate-ok.json`);
    const data = wav(1);
    const bad: Json[] = [
        {},
        { input_audio: { data } },
        { input_audio: { data, format: "mp3" } },
        { input_audio: { data: "", format: "wav" } },
        {
            input_audio: { data, format: "wav" },
            model: "function/transcribe-1.2",
        },
        { input_audio: { data, format: "wav" }, sample_rate: 4000 },
        { input_audio: { data, format: "wav" }, keyterms: ["x".repeat(101)] },
        { input_audio: { data, format: "wav" }, response_format: "text" },
        { input_audio: { data, format: "wav", url: "https://x" } },
    ];
    for (const body of bad) {
        await assertRejects(
            () =>
                runEndpoint({ unit, input: { body }, mode: "replay", fixture }),
            Error,
            undefined,
            JSON.stringify(body),
        );
    }
});

// MARK: Errors

const errorCases: [string, number, string][] = [
    ["unauthorized", 401, "invalid_api_key"],
    ["payment-required", 402, "payment_required"],
    ["unsupported-audio-format", 400, "unsupported_audio_format"],
    ["synthetic-transcription-failed", 502, "transcription_failed"],
];

for (const [fixtureName, status, type] of errorCases) {
    Deno.test(`errors: ${status} ${type} is data, zero usage, on both endpoints`, async () => {
        for (const { id } of ENDPOINTS) {
            const result = await runEndpoint({
                unit: await testSealedUnit(id),
                input: audio(wav(6)),
                mode: "replay",
                fixture: await loadFixture(`${FIXTURES}${fixtureName}.json`),
            });
            assertEquals(result.httpStatus, status);
            assertEquals(result.isProviderError, true);
            assertEquals(result.usage, { credits: {}, evidence: {} });
            const error = (result.output as { error: Record<string, Json> })
                .error;
            assertEquals(error.code, status);
            assertEquals(
                (error.metadata as Record<string, Json>).error_type,
                type,
            );
        }
    });
}

// MARK: Interning

Deno.test("interning: auth, consolidate, evidence and estimate are one entry each; toRequest and rates differ", async () => {
    const bundle = await testBundle();
    const dictate = bundle.endpoints[DICTATE];
    const transcribe = bundle.endpoints[TRANSCRIBE];
    assertEquals(dictate.auth.inject.$fn.key, transcribe.auth.inject.$fn.key);
    assertEquals(
        dictate.usage.consolidate?.$fn.key,
        transcribe.usage.consolidate?.$fn.key,
    );
    assertEquals(
        dictate.usage.evidence.$fn.key,
        transcribe.usage.evidence.$fn.key,
    );
    assertEquals(
        dictate.usage.estimate.$fn.key,
        transcribe.usage.estimate.$fn.key,
    );
    assert(
        dictate.input.toRequest?.$fn.key !==
            transcribe.input.toRequest?.$fn.key,
    );
    assertEquals(dictate.request.url, transcribe.request.url);
    assertEquals(bundle.providers["function-voice"].meta.categories, [
        "speech",
    ]);
});
