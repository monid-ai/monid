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

const ID = "coop#add_note";
const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const HAPPY = `${FIXTURES}add-note-happy.json`;
const LEO = "coop-demo-leo-seat-code";
const BODY: Record<string, Json> = {
    code: LEO,
    title: "The contact form sends to the shop's email",
    detail: "Formspree endpoint, no backend needed",
    type: "decision",
};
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

Deno.test(`${ID} schema gate: title is at least 3 characters, and code is required`, async () => {
    for (
        const bad of [
            { code: LEO, title: "ab" },
            {},
        ] as Record<string, Json>[]
    ) {
        await assertRejects(() => run({ body: bad }), Error, "INVALID_INPUT");
    }
    await assertInputAccepted({
        unit: await testSealedUnit(ID),
        input: { body: { code: LEO, title: "abc" } },
        mode: "replay",
        fixture: await loadFixture(HAPPY),
    });
});

Deno.test({
    name:
        `${ID} live (gated on the coop credential and COOP_LIVE_SEAT_CODE, COOP_LIVE_WRITE=1)`,
    ignore: liveSkip("coop") || !SEAT ||
        Deno.env.get("COOP_LIVE_WRITE") !== "1",
    fn: async () => {
        // writes to the live team board: only on a seat set aside for it
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: {
                body: { code: SEAT, title: "Monid live test", type: "note" },
            },
            mode: "live",
        });
        assertEquals(result.isProviderError, false);
        const output = result.output as Record<string, Json>;
        assertEquals(output.ok, true, JSON.stringify(output));
        assert(typeof output.text === "string");
        for (const field of ["note", "notes"]) {
            assert(field in output, field);
        }
    },
});
