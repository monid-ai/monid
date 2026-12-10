import { assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import { loadFixture, runEndpoint, testSealedUnit } from "@shared/testing";

const FIXTURE = fromFileUrl(
    new URL("../../fixtures/add-note-happy.json", import.meta.url),
);
const LEO = "coop-demo-leo-seat-code";

Deno.test("coop#add_note happy: the tool's structured data and text, free", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("coop#add_note"),
        input: {
            body: {
                code: LEO,
                title: "The contact form sends to the shop's email",
                detail: "Formspree endpoint, no backend needed",
                type: "decision",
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
