import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    assertInputAccepted,
    liveSkip,
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";

const ID = "anubis#v1/models";
const CHAT = "anubis#v1/chat/completions";
const chains = fromFileUrl(new URL("../../fixtures/", import.meta.url));

Deno.test("anubis: catalog contains exactly the chat and models endpoints", async () => {
    const bundle = await testBundle();
    const ids = Object.keys(bundle.endpoints).filter((id) =>
        id.startsWith("anubis#")
    );
    assertEquals(ids.sort(), [CHAT, ID]);
});

Deno.test("anubis: auth and consolidate are provider-shared fns", async () => {
    const bundle = await testBundle();
    const chat = bundle.endpoints[CHAT];
    const models = bundle.endpoints[ID];
    // one bearer auth entry and one vendor-meter entry, both inherited
    // from the provider (content addressing interns each once)
    assertEquals(chat.auth.inject.$fn.key, models.auth.inject.$fn.key);
    assert(chat.usage.consolidate !== undefined);
    assertEquals(
        chat.usage.consolidate?.$fn.key,
        models.usage.consolidate?.$fn.key,
    );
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

Deno.test(`${ID} provider error: relayed as data, zero usage`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: {},
        mode: "replay",
        fixture: await loadFixture(`${chains}synthetic-models-error.json`),
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test(`${ID} schema gate: unknown query params rejected, empty query passes`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${chains}synthetic-models-ok.json`);
    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: { queryParams: { unexpected: true } },
                mode: "replay",
                fixture,
            }),
        Error,
        "INVALID_INPUT",
    );
    // near-twin: an explicit empty query clears the same gate
    await assertInputAccepted({
        unit,
        input: { queryParams: {} },
        mode: "replay",
        fixture,
    });
});

Deno.test({
    name: `${ID} live (gated on ANUBIS_API_KEY)`,
    ignore: liveSkip("anubis"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({ unit, input: {}, mode: "live" });
        assertEquals(result.isProviderError, false);
        const output = result.output as { data: { id?: unknown }[] };
        assert(Array.isArray(output.data) && output.data.length > 0);
        assertEquals(typeof output.data[0].id, "string");
    },
});
