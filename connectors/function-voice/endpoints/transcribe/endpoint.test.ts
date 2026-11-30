import { assert, assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import { wav } from "../../test-data.ts";

const ID = "function-voice#v1/audio/transcribe";
const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));
// A WAV with speech in it, for the live test to check the text too.
const LIVE_WAV = Deno.env.get("FUNCTION_VOICE_E2E_WAV");

Deno.test(`${ID} happy (synthetic): the receipt settles; the whole-second fold rides out as the mismatch`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: { input_audio: { data: wav(42.37), format: "wav" } } },
        mode: "replay",
        fixture: await loadFixture(
            `${FIXTURES}synthetic-transcribe-long.json`,
        ),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    // Function bills by the millisecond (42.37 s at $0.39/h); the fold
    // bills whole seconds (43 × 0.39 / 3600), so the claim wins and the
    // fold is said beside it
    assertEquals(result.usage.credits, { default: 0.0045900833 });
    assertEquals(result.usage.evidence, { SECOND: 42.37 });
    assert(
        Math.abs(
            (result.usage.mismatch?.derived.default ?? 0) - 43 * 0.39 / 3600,
        ) < 1e-12,
    );
    assertEquals(result.output, {
        text:
            "So the first thing on the agenda is the launch date, and then we can go through the budget.",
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
