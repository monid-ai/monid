import { assertEquals } from "@std/assert";
import { liveSkip } from "@shared/testing";
import { runEndpoint, testSealedUnit } from "@shared/testing";
import { accepts, FREE, rejects, replay, replayError } from "../../testing.ts";

const ID = "rewuu#events";
const FORM_ID = "2b9e7c1f-4d5a-4e8b-a3c6-7f0d1e2b9a58";
const MISSING = "00000000-0000-4000-8000-000000000000";
const BODY = {
    form_id: FORM_ID,
    type: "visit.completed",
    details: { visit: "Breakfast at the cafe" },
};

Deno.test(`${ID} happy: a started conversation carries its link`, async () => {
    const result = await replay(ID, { body: BODY }, "synthetic-event-started");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, FREE);
    const output = result.output as Record<string, unknown>;
    assertEquals(output.started, true);
    assertEquals(
        (output.conversation as Record<string, unknown>).link,
        "https://rewuu.com/e/sample-token",
    );
});

Deno.test(`${ID} happy: repeat protection answers started false`, async () => {
    const result = await replay(ID, { body: BODY }, "synthetic-event-repeat");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, FREE);
    assertEquals(result.output, { started: false, repeat: true });
});

Deno.test(`${ID} provider error: a closed form is data at zero usage`, async () => {
    const result = await replayError(ID, { body: BODY }, {
        method: "POST",
        path: "/api/rest/v1/events",
        status: 409,
        code: "form_closed",
        message: "This form is not taking conversations now.",
    });
    assertEquals(result.httpStatus, 409);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, FREE);
});

Deno.test(`${ID} schema gate: the published event grammar and bounds`, async () => {
    await accepts(ID, {
        body: { form_id: FORM_ID, type: "a", details: "x" },
    });
    await accepts(ID, {
        body: { form_id: FORM_ID, type: "a".padEnd(200, "b"), details: "x" },
    });
    await accepts(ID, {
        body: {
            form_id: FORM_ID,
            type: "order.delivered",
            details: "x".repeat(4000),
        },
    });
    await accepts(ID, {
        body: {
            form_id: FORM_ID,
            type: "order.delivered",
            details: { order: "A-1" },
            customer: { reference: "customer-42" },
            references: Object.fromEntries(
                Array.from({ length: 20 }, (_, i) => [`k${i}`, "v"]),
            ),
        },
    });
    await rejects(ID, {
        body: { form_id: FORM_ID, type: ".bad", details: "x" },
    });
    await rejects(ID, {
        body: { form_id: FORM_ID, type: "a b", details: "x" },
    });
    await rejects(ID, {
        body: { form_id: FORM_ID, type: "a", details: "x".repeat(4001) },
    });
    await rejects(ID, { body: { form_id: FORM_ID, type: "a" } });
    await rejects(ID, { body: { ...BODY, unknown: true } });
    await rejects(ID, {
        body: {
            ...BODY,
            references: Object.fromEntries(
                Array.from({ length: 21 }, (_, i) => [`k${i}`, "v"]),
            ),
        },
    });
});

Deno.test({
    name:
        `${ID} live (gated on the rewuu credentials; an absent form answers 404)`,
    ignore: liveSkip("rewuu"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: {
                body: {
                    form_id: MISSING,
                    type: "visit.completed",
                    details: "Connector check",
                },
            },
            mode: "live",
        });
        assertEquals(result.httpStatus, 404);
        assertEquals(result.isProviderError, true);
        assertEquals(result.usage, FREE);
    },
});
