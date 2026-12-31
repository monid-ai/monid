import { assert, assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const chains = fromFileUrl(new URL("../../fixtures/", import.meta.url));

Deno.test("pressfront#instant/{handle}: answers from the newest trace, bills $0.49", async () => {
    const unit = await testSealedUnit("pressfront#instant/{handle}");
    assertEquals(unit.doc.request.method, "GET");
    const result = await runEndpoint({
        unit,
        input: { pathParams: { handle: "quillandclaw.bsky.social" } },
        mode: "replay",
        fixture: await loadFixture(`${chains}instant-ok.json`),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage.credits, { default: 0.49 });
    const out = result.output as Record<string, unknown>;
    assert(String(out.headline).startsWith("Of 187 accounts"));
    assert(
        typeof out.brief === "string" && out.brief.includes("## What happened"),
    );
});

Deno.test("pressfront#instant/{handle}: the caller's maxAgeHours reaches the wire", async () => {
    const unit = await testSealedUnit("pressfront#instant/{handle}");
    // the replay matches urls exactly, so this passing proves the wire call
    // is ?maxAgeHours=1&wait=20
    const result = await runEndpoint({
        unit,
        input: {
            pathParams: { handle: "quillandclaw.bsky.social" },
            queryParams: { maxAgeHours: 1 },
        },
        mode: "replay",
        fixture: await loadFixture(`${chains}instant-max-age.json`),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage.credits, { default: 0.49 });
});

Deno.test("pressfront#instant/{handle}: not traced today, searches, polls to the answer, bills $0.49", async () => {
    const unit = await testSealedUnit("pressfront#instant/{handle}");
    const result = await runEndpoint({
        unit,
        input: { pathParams: { handle: "newname.bsky.social" } },
        mode: "replay",
        fixture: await loadFixture(`${chains}synthetic-instant-search.json`),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage.credits, { default: 0.49 });
    const out = result.output as Record<string, unknown>;
    assertEquals(out.depth, "quick");
    // the page links are passed through with the answer
    assert(String(out.page).startsWith("https://pressfront.co/c/"));
    assert(String(out.spreadsheet).endsWith("/sheet.csv"));
    assert(String(out.picture).endsWith("/picture.png"));
    assertEquals(out.pageUntil, "2026-11-22");
});

Deno.test("pressfront#instant/{handle}: a 404 (the demo key's other names) is zero-billed", async () => {
    const unit = await testSealedUnit("pressfront#instant/{handle}");
    const result = await runEndpoint({
        unit,
        input: { pathParams: { handle: "someoneelse.bsky.social" } },
        mode: "replay",
        fixture: await loadFixture(`${chains}instant-none.json`),
    });
    assertEquals(result.httpStatus, 404);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test({
    name: "pressfront#instant/{handle}: live, against the public demo key",
    ignore: liveSkip("pressfront"),
    fn: async () => {
        const unit = await testSealedUnit("pressfront#instant/{handle}");
        const result = await runEndpoint({
            unit,
            input: { pathParams: { handle: "quillandclaw.bsky.social" } },
            mode: "live",
        });
        assertEquals(result.httpStatus, 200);
    },
});
