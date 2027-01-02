import { assert, assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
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

const replay = async (body: Json, fixture: string) =>
    await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body },
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}${fixture}.json`),
    });

Deno.test(`${ID} short clip (recorded): billed at the 10-second minimum; claim and fold agree`, async () => {
    const result = await replay(
        { input_audio: { data: wav(2.37), format: "wav" } },
        "dictate-short",
    );
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    // 10 s at $0.49/h, as Function charged it; the fold (10 × 0.49 / 3600)
    // agrees within 1e-9, so no mismatch rides out
    assertEquals(result.usage, {
        credits: { default: 0.0013611111 },
        evidence: { SECOND: 10 },
    });
    assertEquals(result.output, {
        text: "Remind me to call the dentist tomorrow morning.",
    });
});

Deno.test(`${ID} polished text (recorded): fillers and the self-correction gone; the claim settles beside the whole-second fold`, async () => {
    const result = await replay(
        {
            input_audio: { data: wav(11.09), format: "wav" },
            keyterms: ["Superwall"],
        },
        "dictate-long",
    );
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage.credits, { default: 0.0015100167 });
    assertEquals(result.usage.evidence, { SECOND: 11.09 });
    assert(
        Math.abs(
            (result.usage.mismatch?.derived.default ?? 0) - 12 * 0.49 / 3600,
        ) < 1e-12,
    );
    const text = (result.output as { text: string }).text;
    assertEquals(
        text,
        "Can you send the quarterly report to Dana on Wednesday and remind her about the Superwall launch? Thanks.",
    );
    assertEquals(Object.keys(result.output as object), ["text"]);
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
