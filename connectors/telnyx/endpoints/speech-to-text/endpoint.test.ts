import {
    assert,
    assertAlmostEquals,
    assertEquals,
    assertRejects,
} from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import { directTransport, Engine } from "@monid/connector-engine";

const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const ID = "telnyx#ai/audio/transcriptions";
const DISTIL = "distil-whisper/distil-large-v2";
const TURBO = "openai/whisper-large-v3-turbo";
const URL_OK =
    "https://raw.githubusercontent.com/openai/whisper/main/tests/jfk.flac";
const BODY = { file_url: URL_OK, model: DISTIL };
/** $0.003 per minute, per second. */
const PER_SECOND = 0.00005;
/** The fold is float arithmetic, so credits are compared within this. */
const EPS = 1e-12;

const run = async (
    body: Record<string, Json>,
    fixture: string,
    res?: { status: number; body: Json },
) => {
    const chain = await loadFixture(`${FIXTURES}${fixture}.json`);
    if (res) chain.calls[0].res = res;
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body },
        mode: "replay",
        fixture: chain,
    });
    return { result, recorded: chain.calls[0].res.body };
};

Deno.test("telnyx#ai/audio/transcriptions: compiled wire form, per-second rate card, 5 minute budget", async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(
        unit.doc.request.url,
        "https://api.telnyx.com/v2/ai/audio/transcriptions",
    );
    assertEquals(unit.doc.request.method, "POST");
    assertEquals(unit.doc.usage.model, {
        kind: "PER_UNIT",
        unit: "SECOND",
        every: 1,
        label: "seconds of audio",
        description: "seconds of audio transcribed ($0.003 / minute)",
        consumes: { credit: "default", amount: PER_SECOND },
    });
    // no vendor dollar receipt on the wire: the derived fold is the bill
    assertEquals(unit.doc.usage.consolidate, undefined);
    assertEquals(unit.doc.timeouts.requestMs, 300_000);
    assertEquals(unit.doc.timeouts.runMs, 300_000);
    assertEquals(unit.doc.input.schema.body?.additionalProperties, false);
    assertEquals(unit.doc.input.schema.body?.required, ["file_url", "model"]);
});

Deno.test("telnyx#ai/audio/transcriptions (recorded 2026-12-30): duration settles, body passes through", async () => {
    for (
        const [body, fixture, segments] of [
            [BODY, "speech-to-text", 2],
            [
                { ...BODY, model: TURBO, language: "en" },
                "speech-to-text-turbo",
                1,
            ],
        ] as const
    ) {
        const { result, recorded } = await run(body, fixture);
        assertEquals(result.httpStatus, 200);
        assertEquals(result.isProviderError, false);
        const charged = result.usage.credits.default;
        assertAlmostEquals(charged, 11 * PER_SECOND, EPS);
        assertEquals(result.usage, {
            credits: { default: charged },
            evidence: { SECOND: 11 },
        });
        assertEquals(result.output, recorded);
        const output = result.output as { text: string; segments: Json[] };
        assert(output.text.startsWith("And so, my fellow Americans"));
        assertEquals(output.segments.length, segments);
    }
});

Deno.test("telnyx#ai/audio/transcriptions: seconds round to the nearest, as Telnyx bills them", async () => {
    // duration in the response, billed seconds in Telnyx's usage records
    const cases = [[0.837375, 1], [1.112, 1], [373.9475, 374], [
        1109.6351875,
        1110,
    ], [4213.332, 4213]];
    for (const [duration, billed] of cases) {
        const { result } = await run(BODY, "speech-to-text", {
            status: 200,
            body: { text: "hello", duration, segments: [] },
        });
        assertEquals(result.usage.evidence, { SECOND: billed });
    }
});

Deno.test("telnyx#ai/audio/transcriptions: a 200 without the length or the text fails instead of settling at zero", async () => {
    const broken: Json[] = [
        { text: "hello" },
        { text: "hello", duration: null },
        { text: "hello", duration: "11" },
        { duration: 11 },
        { text: null, duration: 11 },
    ];
    for (const body of broken) {
        await assertRejects(
            () => run(BODY, "speech-to-text", { status: 200, body }),
            Error,
            undefined,
            JSON.stringify(body),
        );
    }
    // silence is an empty transcript, and its length still bills
    const { result } = await run(BODY, "speech-to-text", {
        status: 200,
        body: { text: "", duration: 3, segments: [] },
    });
    assertEquals(result.usage.evidence, { SECOND: 3 });
});

Deno.test("telnyx#ai/audio/transcriptions: verbose_json is sent on the wire, and the estimate reserves 2 hours", async () => {
    const unit = await testSealedUnit(ID);
    const sent: Json[] = [];
    const endpoint = await new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: (_input, init) => {
                sent.push(JSON.parse(String(init?.body)));
                return Promise.resolve(
                    Response.json({ text: "hi", duration: 2, segments: [] }),
                );
            },
        }),
    }).load(unit);
    const estimate = await endpoint.estimate({ body: BODY });
    assertEquals(sent, []);
    assertEquals(estimate.evidence, { SECOND: 7200 });
    assertAlmostEquals(estimate.credits.default, 0.36, EPS);
    await endpoint.run({ body: BODY });
    // without it Telnyx answers `{text}` alone, with no length to bill
    assertEquals(sent, [{ ...BODY, response_format: "verbose_json" }]);
});

Deno.test("telnyx#ai/audio/transcriptions errors: the caller sees why, and nothing bills", async () => {
    const recorded = await run(BODY, "speech-to-text-unfetchable");
    assertEquals(recorded.result.httpStatus, 400);
    assertEquals(recorded.result.isProviderError, true);
    assertEquals(recorded.result.usage, { credits: {}, evidence: {} });
    assertEquals(recorded.result.output, {
        message:
            "failed to get file_url https://github.com/openai/whisper/raw/main/tests/jfk.flac",
        raw: recorded.recorded,
    });
    // the other answers seen live on 2026-12-30
    const error = (message: string) => ({
        error: {
            code: null,
            message,
            type: "invalid_request_error",
            param: null,
        },
    });
    const cases: [number, Json, string][] = [
        [
            400,
            error("file_url is too large 112794308 bytes"),
            "file_url is too large 112794308 bytes",
        ],
        [
            422,
            error("ffmpeg failed to decode the given file"),
            "ffmpeg failed to decode the given file",
        ],
        [502, "error code: 502\n", "Telnyx error"],
    ];
    for (const [status, body, message] of cases) {
        const { result } = await run(BODY, "speech-to-text", { status, body });
        assertEquals(result.httpStatus, status);
        assertEquals(result.usage, { credits: {}, evidence: {} });
        assertEquals((result.output as { message: string }).message, message);
    }
    const denied = await run(BODY, "unauthorized");
    assertEquals(denied.result.httpStatus, 401);
    assertEquals(denied.result.usage, { credits: {}, evidence: {} });
});

Deno.test("telnyx#ai/audio/transcriptions: the schema gate, with passing near-twins", async () => {
    const unit = await testSealedUnit(ID);
    const bad: Record<string, Json>[] = [
        { file_url: URL_OK },
        { model: DISTIL },
        { ...BODY, file_url: "ftp://example.com/a.mp3" },
        { ...BODY, file_url: "example.com/a.mp3" },
        { ...BODY, file_url: "https://" },
        { ...BODY, file_url: "https://example.com/a b.mp3" },
        // no confirmed output shape on this connector yet
        { ...BODY, model: "deepgram/nova-3" },
        { ...BODY, model: "openai/whisper-1" },
        // carries no duration, so it could not be settled
        { ...BODY, response_format: "json" },
        { ...BODY, model: TURBO, language: "en-US" },
        { ...BODY, model: TURBO, language: "english" },
        { ...BODY, model_config: { diarize: true } },
        // the service ignores unknown keys, so a typo must fail here
        { ...BODY, lang: "en" },
    ];
    for (const body of bad) {
        await assertRejects(
            () => estimateEndpoint(unit, { body }),
            Error,
            "INVALID_INPUT",
            JSON.stringify(body),
        );
    }
    const good: Record<string, Json>[] = [
        BODY,
        { ...BODY, response_format: "verbose_json" },
        { ...BODY, file_url: "http://example.com/a.mp3?sig=x%20y" },
        { ...BODY, model: TURBO },
        { ...BODY, model: TURBO, language: "es" },
    ];
    for (const body of good) {
        await estimateEndpoint(unit, { body });
    }
});

Deno.test({
    name: "telnyx#ai/audio/transcriptions live (gated on TELNYX_API_KEY)",
    ignore: liveSkip("telnyx"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { body: BODY },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(result.usage.evidence, { SECOND: 11 });
        assert((result.output as { text: string }).text.length > 0);
    },
});
