import { assert, assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import { wav } from "../../test-data.ts";

const ID = "function-voice#v1/audio/dictate";
const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));
// A WAV with speech in it, for the live test to check the text too.
const LIVE_WAV = Deno.env.get("FUNCTION_VOICE_E2E_WAV");

Deno.test(`${ID} happy (synthetic): the receipt's cost settles at the 10-second minimum and leaves the output`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: { input_audio: { data: wav(6.07), format: "wav" } } },
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}synthetic-dictate-ok.json`),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    // the claim (0.0013611111) and the fold (10 × 0.49 / 3600) agree
    // within 1e-9, so no mismatch rides out
    assertEquals(result.usage, {
        credits: { default: 0.0013611111 },
        evidence: { SECOND: 10 },
    });
    assertEquals(result.output, {
        text: "Send the report to Dana on Wednesday. Thanks.",
    });
});

Deno.test(`${ID} verbose_json (synthetic): task, language and duration ride through`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {
            body: {
                input_audio: { data: wav(12), format: "wav" },
                response_format: "verbose_json",
            },
        },
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}synthetic-verbose.json`),
    });
    assertEquals(result.usage, {
        credits: { default: 0.0016333333 },
        evidence: { SECOND: 12 },
    });
    assertEquals(result.output, {
        task: "transcribe",
        language: "en",
        duration: 12,
        text: "Remind me to call the dentist tomorrow morning.",
    });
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
