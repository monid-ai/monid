import { assertAlmostEquals, assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    estimateEndpoint,
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";
import { directTransport, Engine } from "@monid/connector-engine";

const ID = "unassuming#qwen3-8-27b";
const fixtures = fromFileUrl(new URL("../../fixtures/", import.meta.url));

Deno.test(`${ID} provenance: bearer POST to self-hosted Quebec endpoint, token composite model`, async () => {
    const bundle = await testBundle();
    const doc = bundle.endpoints[ID];
    assertEquals(doc.request.method, "POST");
    assertEquals(doc.request.url, "https://unassuming.ai/v1/chat/completions");
    assertEquals(Object.keys(doc.usage.credits), ["default"]);
    assertEquals(doc.usage.model.kind, "COMPOSITE");
});

Deno.test(`${ID} wire: bearer auth, default model and max_tokens, stream=false`, async () => {
    const sent: { auth: string | null; body: unknown }[] = [];
    const engine = new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: (_input, init) => {
                sent.push({
                    auth: new Headers(init?.headers).get("authorization"),
                    body: JSON.parse(String(init?.body)),
                });
                return Promise.resolve(
                    new Response(
                        JSON.stringify({
                            id: "chatcmpl-1",
                            choices: [{
                                message: { role: "assistant", content: "OK" },
                            }],
                            usage: { prompt_tokens: 10, completion_tokens: 2 },
                        }),
                        {
                            status: 200,
                            headers: { "content-type": "application/json" },
                        },
                    ),
                );
            },
        }),
    });
    const loaded = await engine.load(await testSealedUnit(ID));
    await loaded.run({
        body: {
            messages: [{ role: "user", content: "Hello" }],
        },
    });
    assertEquals(sent, [
        {
            auth: "Bearer test-key",
            body: {
                model: "Qwen/Qwen3.8-27B",
                messages: [{ role: "user", content: "Hello" }],
                max_tokens: 1024,
                stream: false,
            },
        },
    ]);
});

Deno.test(`${ID} happy (synthetic): bills prompt_tokens and completion_tokens`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixtures}synthetic-qwen-ok.json`);
    const result = await runEndpoint({
        unit,
        input: {
            body: {
                messages: [{ role: "user", content: "Say hello" }],
                max_tokens: 256,
            },
        },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage.evidence, {
        input_token: 1000,
        output_token: 250,
    });
    // 1000 * $0.03/1M + 250 * $0.40/1M = 0.00003 + 0.00010 = 0.00013
    assertAlmostEquals(result.usage.credits.default, 0.00013, 1e-12);
});

Deno.test(`${ID} estimate: derives input tokens from message length and output from max_tokens`, async () => {
    const unit = await testSealedUnit(ID);
    const est = await estimateEndpoint(unit, {
        body: {
            messages: [{ role: "user", content: "12345678" }],
            max_tokens: 500,
        },
    });
    assertEquals(est.evidence, { input_token: 2, output_token: 500 });
    assertAlmostEquals(
        est.credits.default,
        2 * 0.00000003 + 500 * 0.0000004,
        1e-12,
    );
});

Deno.test(`${ID} error (synthetic): non-2xx relays with zero usage`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixtures}synthetic-http-error.json`);
    const result = await runEndpoint({
        unit,
        input: {
            body: {
                messages: [{ role: "user", content: "Hello" }],
            },
        },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 429);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});
