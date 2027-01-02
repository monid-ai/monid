import { assert, assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import { pcm, wav } from "../../test-data.ts";

const ID = "function-voice#v1/audio/transcribe";
const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));
// A WAV with speech in it, for the live test to check the text too.
const LIVE_WAV = Deno.env.get("FUNCTION_VOICE_E2E_WAV");

const replay = async (body: Json, fixture: string) =>
    await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body },
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}${fixture}.json`),
    });

Deno.test(`${ID} verbose_json (recorded): every word as said; the claim settles beside the whole-second fold`, async () => {
    const result = await replay(
        {
            input_audio: { data: wav(11.09), format: "wav" },
            keyterms: ["Superwall"],
            response_format: "verbose_json",
        },
        "transcribe-verbose",
    );
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    // Function charged 11.09 s at $0.39/h; the fold bills whole seconds
    // (12 × 0.39 / 3600), so the claim wins and the fold is said beside it
    assertEquals(result.usage.credits, { default: 0.00120185 });
    assertEquals(result.usage.evidence, { SECOND: 11.09 });
    assert(
        Math.abs(
            (result.usage.mismatch?.derived.default ?? 0) - 12 * 0.39 / 3600,
        ) < 1e-12,
    );
    assertEquals(result.output, {
        task: "transcribe",
        language: "en",
        duration: 11.09,
        text:
            "Um, so can you send the quarterly report to Dana on Tuesday? No, actually Wednesday. And, uh-huh, remind her about the Superwall launch. Thanks.",
    });
});

Deno.test(`${ID} raw PCM, short (recorded): billed at the 10-second minimum`, async () => {
    const result = await replay(
        {
            input_audio: { data: pcm(2.37), format: "pcm" },
            response_format: "verbose_json",
        },
        "transcribe-short",
    );
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 0.0010833333 },
        evidence: { SECOND: 10 },
    });
    assertEquals(
        (result.output as { text: string }).text,
        "Remind me to call the dentist tomorrow morning.",
    );
});

Deno.test({
    name: `${ID} live (gated on FUNCTION_VOICE_CREDENTIALS_API_KEY)`,
    ignore: liveSkip("function-voice"),
    fn: async () => {
        const data = LIVE_WAV
            ? btoa(
                Array.from(
                    await Deno.readFile(LIVE_WAV),
                    (b) => String.fromCharCode(b),
                ).join(""),
            )
            : wav(3);
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { body: { input_audio: { data, format: "wav" } } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        const output = result.output as Record<string, unknown>;
        assertEquals(typeof output.text, "string");
        assertEquals("usage" in output, false);
        if (LIVE_WAV) assert((output.text as string).length > 0);
        assert(result.usage.evidence.SECOND >= 10);
        assert(result.usage.credits.default > 0);
    },
});
