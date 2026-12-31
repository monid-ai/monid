import { assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));

Deno.test("olliereadslabels#agent-search: compiled contract is FREE", async () => {
    const bundle = await testBundle();
    const doc = bundle.endpoints["olliereadslabels#agent-search"];
    assertEquals(
        doc.request.url,
        "https://olliereadslabels.com/api/agent-search",
    );
    assertEquals(doc.request.method, "GET");
    assertEquals(doc.usage.model.kind, "FREE");
    assertEquals(doc.usage.consolidate, undefined);
});

Deno.test("olliereadslabels#agent-search happy (recorded): free discovery settles at zero", async () => {
    const unit = await testSealedUnit("olliereadslabels#agent-search");
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    const result = await runEndpoint({
        unit,
        input: {
            queryParams: {
                q: "xylitol",
                limit: 2,
                format: "json",
            },
        },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, fixture.calls[0].res.body);
});
