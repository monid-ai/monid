import { assertEquals } from "@std/assert";
import { liveSkip } from "@shared/testing";
import { runEndpoint, testSealedUnit } from "@shared/testing";
import { accepts, FREE, rejects, replay, replayError } from "../../testing.ts";

const ID = "rewuu#forms/options";

Deno.test(`${ID} happy: every choice list is present`, async () => {
    const result = await replay(ID, {}, "synthetic-form-options");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, FREE);
    const output = result.output as Record<string, unknown>;
    assertEquals((output.opening_question_languages as unknown[]).length, 2);
    assertEquals((output.tones as unknown[]).length, 3);
    assertEquals((output.customer_name_formats as unknown[]).length, 2);
    assertEquals((output.rule_sets as unknown[]).length, 1);
});

Deno.test(`${ID} provider error: 403 is data at zero usage`, async () => {
    const result = await replayError(ID, {}, {
        method: "GET",
        path: "/api/rest/v1/forms/options",
        status: 403,
        code: "forbidden",
        message: "This API key cannot do that (needs forms:read).",
    });
    assertEquals(result.httpStatus, 403);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, FREE);
});

Deno.test(`${ID} schema gate: no query is the only accepted input`, async () => {
    await accepts(ID, {});
    await rejects(ID, { queryParams: { limit: 1 } });
});

Deno.test({
    name: `${ID} live (gated on the rewuu credentials)`,
    ignore: liveSkip("rewuu"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: {},
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(result.usage, FREE);
        // shape, not counts: a live business's own choices move
        const output = result.output as Record<string, unknown>;
        for (
            const key of [
                "opening_question_languages",
                "tones",
                "customer_name_formats",
                "rule_sets",
            ]
        ) {
            assertEquals(
                Array.isArray(output[key]),
                true,
                `${key}: ${JSON.stringify(result.output)}`,
            );
        }
    },
});
