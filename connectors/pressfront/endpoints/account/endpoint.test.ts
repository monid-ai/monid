import { assert, assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import { loadFixture, runEndpoint, testSealedUnit } from "@shared/testing";

const chains = fromFileUrl(new URL("../../fixtures/", import.meta.url));

Deno.test("pressfront#accounts/{handle}: an account seen before, without trace ids or links, bills $0.05", async () => {
    const unit = await testSealedUnit("pressfront#accounts/{handle}");
    assertEquals(unit.doc.request.method, "GET");
    const result = await runEndpoint({
        unit,
        input: { pathParams: { handle: "gravelmouth.bsky.social" } },
        mode: "replay",
        fixture: await loadFixture(`${chains}synthetic-account-seen.json`),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage.credits, { default: 0.05 });
    const out = result.output as Record<string, unknown>;
    assertEquals(out.seenIn, 1);
    const traces = out.traces as Record<string, unknown>[];
    assertEquals(traces[0].about, "@quillandclaw.bsky.social");
    assert(!("trace" in traces[0]));
});

Deno.test("pressfront#accounts/{handle}: an account never seen answers seenIn 0, bills $0.05", async () => {
    const unit = await testSealedUnit("pressfront#accounts/{handle}");
    const result = await runEndpoint({
        unit,
        input: { pathParams: { handle: "gravelmouth.bsky.social" } },
        mode: "replay",
        fixture: await loadFixture(`${chains}account-none.json`),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage.credits, { default: 0.05 });
    const out = result.output as Record<string, unknown>;
    assertEquals(out.seenIn, 0);
    assertEquals(out.traces, []);
});
