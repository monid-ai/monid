import { assertEquals } from "@std/assert";
import { liveSkip } from "@shared/testing";
import { runEndpoint, testSealedUnit } from "@shared/testing";
import { accepts, FREE, rejects, replay, replayError } from "../../testing.ts";

const ID = "rewuu#conversations/{conversation_id}";
const CONVERSATION_ID = "6f1d2c4a-8b3e-4f7a-9c21-5d0e8a7b3f14";
const MISSING = "00000000-0000-4000-8000-000000000000";

Deno.test(`${ID} happy: every question and answer`, async () => {
    const result = await replay(
        ID,
        { pathParams: { conversation_id: CONVERSATION_ID } },
        "synthetic-conversation",
    );
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, FREE);
    const conversation = result.output as Record<string, unknown>;
    assertEquals(conversation.id, CONVERSATION_ID);
    assertEquals((conversation.messages as unknown[]).length, 4);
});

Deno.test(`${ID} provider error: 404 is data at zero usage`, async () => {
    const result = await replayError(
        ID,
        { pathParams: { conversation_id: MISSING } },
        {
            method: "GET",
            path: `/api/rest/v1/conversations/${MISSING}`,
            status: 404,
            code: "not_found",
            message: "No such conversation.",
        },
    );
    assertEquals(result.httpStatus, 404);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, FREE);
});

Deno.test(`${ID} schema gate: a UUID passes, anything else does not`, async () => {
    await accepts(ID, { pathParams: { conversation_id: CONVERSATION_ID } });
    await rejects(ID, { pathParams: { conversation_id: "not-a-uuid" } });
    await rejects(ID, {
        pathParams: { conversation_id: CONVERSATION_ID, extra: "x" },
    });
    await rejects(ID, {
        pathParams: { conversation_id: CONVERSATION_ID },
        queryParams: { form_id: CONVERSATION_ID },
    });
});

Deno.test({
    name:
        `${ID} live (gated on the rewuu credentials; an absent id answers 404)`,
    ignore: liveSkip("rewuu"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { pathParams: { conversation_id: MISSING } },
            mode: "live",
        });
        assertEquals(result.httpStatus, 404);
        assertEquals(result.isProviderError, true);
        assertEquals(result.usage, FREE);
    },
});
