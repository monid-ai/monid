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

const ID = "unassuming#chat-completions";
const fixtures = fromFileUrl(new URL("../../fixtures/", import.meta.url));

Deno.test(`${ID} provenance: bearer POST to multi-model gateway, token composite model`, async () => {
    const bundle = await testBundle();
    const doc = bundle.endpoints[ID];
    assertEquals(doc.request.method, "POST");
    assertEquals(
        doc.request.url,
        "https://api.unassuming.ai/v1/chat/completions",
    );
    assertEquals(Object.keys(doc.usage.credits), ["default"]);
    assertEquals(doc.usage.model.kind, "COMPOSITE");
});

Deno.test(`${ID} wire: bearer auth and stream=false forwarded`, async () => {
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
                            id: "chatcmpl-2",
                            choices: [{
                                message: { role: "assistant", content: "OK" },
                            }],
                            usage: { prompt_tokens: 12, completion_tokens: 3 },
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
            model: "deepseek-v4.1-flash",
            messages: [{ role: "user", content: "Ping" }],
        },
    });
    assertEquals(sent, [
        {
            auth: "Bearer test-key",
            body: {
                model: "deepseek-v4.1-flash",
                messages: [{ role: "user", content: "Ping" }],
                max_tokens: 1024,
                stream: false,
            },
        },
    ]);
});

Deno.test(`${ID} happy (synthetic): bills prompt_tokens and completion_tokens`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixtures}synthetic-chat-ok.json`);
    const result = await runEndpoint({
        unit,
        input: {
            body: {
                model: "deepseek-v4.1-flash",
                messages: [{ role: "user", content: "Hello" }],
                max_tokens: 512,
            },
        },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage.evidence, {
        input_token: 2000,
        output_token: 500,
    });
    // 2000 * $0.05/1M + 500 * $0.20/1M = 0.0001 + 0.0001 = 0.0002
    assertAlmostEquals(result.usage.credits.default, 0.0002, 1e-12);
});

Deno.test(`${ID} estimate: derives input and output token counts`, async () => {
    const unit = await testSealedUnit(ID);
    const est = await estimateEndpoint(unit, {
        body: {
            model: "kimi-k3.2-flash",
            messages: [{ role: "user", content: "123456789012" }],
            max_tokens: 200,
        },
    });
    assertEquals(est.evidence, { input_token: 3, output_token: 200 });
    assertAlmostEquals(
        est.credits.default,
        3 * 0.00000005 + 200 * 0.0000002,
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
                model: "glm-5.4",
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
