import { assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";

const ID = "anubis#v1/models";
const chains = fromFileUrl(new URL("../../fixtures/", import.meta.url));

Deno.test("anubis: catalog contains exactly the chat and models endpoints", async () => {
    const bundle = await testBundle();
    const ids = Object.keys(bundle.endpoints).filter((id) =>
        id.startsWith("anubis#")
    );
    assertEquals(ids.sort(), ["anubis#v1/chat/completions", ID]);
});

Deno.test(`${ID} happy: free list with prices and capabilities`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: {},
        mode: "replay",
        fixture: await loadFixture(`${chains}synthetic-models-ok.json`),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const output = result.output as { data: { id: string }[] };
    assertEquals(output.data.map((model) => model.id), [
        "anthropic/claude-sonnet-5.5",
        "openai/gpt-6-sol",
    ]);
});

Deno.test({
    name: `${ID} live (gated on ANUBIS_API_KEY)`,
    ignore: liveSkip("anubis"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({ unit, input: {}, mode: "live" });
        assertEquals(result.isProviderError, false);
        const output = result.output as { data: unknown[] };
        assertEquals(output.data.length > 0, true);
    },
});
