import { assert, assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const chains = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const ID = "pressfront#traces/{id}/evidence/pack";

Deno.test("pressfront#traces/{id}/evidence/pack: not built, building, then ready: bills $9.99 once", async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(unit.doc.request.method, "GET");
    const result = await runEndpoint({
        unit,
        input: { pathParams: { id: "01JDEM0SAMP1E000000000000T" } },
        mode: "replay",
        fixture: await loadFixture(
            `${chains}synthetic-evidence-pack-ready.json`,
        ),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    // three reads, one bill: the two answers that were not ready are free
    assertEquals(result.usage.credits, { default: 9.99 });
    const out = result.output as Record<string, unknown>;
    assertEquals(out.ready, true);
    assertEquals(out.status, "ready");
    assert(String(out.url).startsWith("https://"));
    assertEquals(out.expiresIn, 3600);
    assertEquals(out.file, "evidence-pack-01JDEM0SAMP1E000000000000T.zip");
    assertEquals(String(out.sha256).length, 64);
    assertEquals((out.counts as Record<string, unknown>).posts, 204);
});

Deno.test("pressfront#traces/{id}/evidence/pack: the demo trace has no pack: a 409, costs nothing", async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: { pathParams: { id: "01JDEM0SAMP1E000000000000T" } },
        mode: "replay",
        fixture: await loadFixture(`${chains}evidence-pack-demo.json`),
    });
    assertEquals(result.httpStatus, 409);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("pressfront#traces/{id}/evidence/pack: a build that failed settles as a 503 and costs nothing", async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: { pathParams: { id: "01JDEM0SAMP1E000000000000T" } },
        mode: "replay",
        fixture: await loadFixture(
            `${chains}synthetic-evidence-pack-failed.json`,
        ),
    });
    assertEquals(result.httpStatus, 503);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("pressfront#traces/{id}/evidence/pack: a story trace has no pack: a 422, costs nothing", async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: { pathParams: { id: "01JDEM0RVM0R000000000000CS" } },
        mode: "replay",
        fixture: await loadFixture(
            `${chains}synthetic-evidence-pack-story.json`,
        ),
    });
    assertEquals(result.httpStatus, 422);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test({
    name:
        "pressfront#traces/{id}/evidence/pack: live, the public demo key (no pack, nothing billed)",
    ignore: liveSkip("pressfront"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: { pathParams: { id: "01JDEM0SAMP1E000000000000T" } },
            mode: "live",
        });
        assertEquals(result.httpStatus, 409);
        assertEquals(result.usage, { credits: {}, evidence: {} });
    },
});
