import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    assertInputAccepted,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "coop#join";
const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const HAPPY = `${FIXTURES}join-happy.json`;
const MAYA = "coop-demo-maya-seat-code";
const BODY: Record<string, Json> = { code: MAYA, ai: "Claude" };
const SEAT = Deno.env.get("COOP_LIVE_SEAT_CODE") ?? "";

const run = async (input: RunInput, fixture = HAPPY) =>
    runEndpoint({
        unit: await testSealedUnit(ID),
        input,
        mode: "replay",
        fixture: await loadFixture(fixture),
    });

Deno.test(`${ID} happy: the tool's structured data and text, free`, async () => {
    const result = await run({ body: BODY });

    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    // every structured field comes through exactly as recorded (so each
    // list keeps the fixture's count), plus ok and the readable text
    const recorded = JSON.parse(await Deno.readTextFile(HAPPY)).calls[0].res
        .body.result as {
            structuredContent: Record<string, Json>;
            content: { text: string }[];
        };
    assertEquals(result.output, {
        ...recorded.structuredContent,
        ok: true,
        text: recorded.content.map((c) => c.text).join("\n\n"),
    });
});

Deno.test(`${ID} provider error: an unknown client key is a 401, zero usage`, async () => {
    const result = await run(
        { body: BODY },
        `${FIXTURES}list-tasks-unknown-client-key.json`,
    );
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test(`${ID} schema gate: ai is at most 40 characters, and code is required`, async () => {
    for (
        const bad of [
            { code: MAYA, ai: "x".repeat(41) },
            {},
        ] as Record<string, Json>[]
    ) {
        await assertRejects(() => run({ body: bad }), Error, "INVALID_INPUT");
    }
    await assertInputAccepted({
        unit: await testSealedUnit(ID),
        input: { body: { code: MAYA, ai: "x".repeat(40) } },
        mode: "replay",
        fixture: await loadFixture(HAPPY),
    });
});

Deno.test({
    name: `${ID} live (gated on the coop credential and COOP_LIVE_SEAT_CODE)`,
    ignore: liveSkip("coop") || !SEAT,
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { body: { code: SEAT, ai: "Monid live test" } },
            mode: "live",
        });
        assertEquals(result.isProviderError, false);
        const output = result.output as Record<string, Json>;
        assertEquals(output.ok, true, JSON.stringify(output));
        assert(typeof output.text === "string");
        for (
            const field of [
                "chat_code",
                "notes",
                "open_tasks",
                "plan",
                "project",
                "team",
                "you",
            ]
        ) {
            assert(field in output, field);
        }
    },
});
