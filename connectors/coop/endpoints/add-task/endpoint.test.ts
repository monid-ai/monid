import { assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import { loadFixture, runEndpoint, testSealedUnit } from "@shared/testing";

const FIXTURE = fromFileUrl(
    new URL("../../fixtures/add-task-happy.json", import.meta.url),
);
const LEO = "coop-demo-leo-seat-code";

Deno.test("coop#add_task happy: the tool's structured data and text, free", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("coop#add_task"),
        input: {
            body: {
                code: LEO,
                title: "Add a map to the contact page",
                detail: "Embed the bakery's location from Google Maps",
                assign_to_me: true,
            },
        },
        mode: "replay",
        fixture: await loadFixture(FIXTURE),
    });

    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    // every structured field comes through exactly as recorded (so each
    // list keeps the fixture's count), plus ok and the readable text
    const recorded = JSON.parse(await Deno.readTextFile(FIXTURE)).calls[0].res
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
