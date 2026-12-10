import { assert, assertAlmostEquals, assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    assertInputAccepted,
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import { directTransport, Engine } from "@monid/connector-engine";
import type { Json } from "@shared/core";

const ID = "anubis#v1/chat/completions";
const chains = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const INPUT = {
    model: "anthropic/claude-sonnet-5.5",
    messages: [{ role: "user", content: "What is the capital of France?" }],
    max_tokens: 64,
};

async function run(fixture: string, body: Json = INPUT) {
    const unit = await testSealedUnit(ID);
    return await runEndpoint({
        unit,
        input: { body },
        mode: "replay",
        fixture: await loadFixture(`${chains}${fixture}.json`),
    });
}

Deno.test(`${ID} happy: billed at the reported usage.cost, receipt lifted out`, async () => {
    const result = await run("synthetic-chat-ok");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    // claim and derived fold agree, so no mismatch rides out
    assertEquals(result.usage, {
        credits: { default: 0.000198 },
        evidence: { CREDIT: 198000 },
    });
    const output = result.output as {
        choices: { message: { content: string } }[];
        usage: Record<string, unknown>;
    };
    assertEquals(
        output.choices[0].message.content,
        "Paris is the capital of France.",
    );
    // the cost receipt is consolidated out of the payload; tokens stay
    assertEquals(output.usage, {
        prompt_tokens: 21,
        completion_tokens: 9,
        total_tokens: 30,
    });
});

Deno.test(`${ID} wire: bearer key, always non-streamed, body otherwise verbatim`, async () => {
    const unit = await testSealedUnit(ID);
    let url = "";
    let auth: string | null = null;
    let sent: unknown = null;
    const loaded = await new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: (target, init) => {
                url = String(target);
                auth = new Headers(init?.headers).get("authorization");
                sent = JSON.parse(String(init?.body));
                return Promise.resolve(Response.json({
                    choices: [{
                        message: { role: "assistant", content: "ok" },
                    }],
                    usage: { prompt_tokens: 1, completion_tokens: 1, cost: 0 },
                }));
            },
        }),
    }).load(unit);
    await loaded.run({ body: { ...INPUT, temperature: 0.2 } });
    assertEquals(url, "https://api.anubisrouter.com/v1/chat/completions");
    assertEquals(auth, "Bearer test-key");
    assertEquals(sent, { ...INPUT, temperature: 0.2, stream: false });
});

Deno.test(`${ID} free model: a zero receipt settles with no credits`, async () => {
    const result = await run("synthetic-chat-free", {
        ...INPUT,
        model: "qwen/qwen3.8-flash",
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: { CREDIT: 0 } });
});

Deno.test(`${ID} missing receipt: a 2xx without usage.cost is a zero-billed 502`, async () => {
    const result = await run("synthetic-chat-no-cost");
    assertEquals(result.httpStatus, 502);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test(`${ID} provider error: relayed as data, zero usage`, async () => {
    const result = await run("synthetic-chat-error", {
        ...INPUT,
        model: "nobody/nothing",
    });
    assertEquals(result.httpStatus, 404);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test(`${ID} estimate: per-request ceiling floors a small call`, async () => {
    const unit = await testSealedUnit(ID);
    const estimate = await estimateEndpoint(unit, { body: INPUT });
    assertEquals(estimate.evidence, { CREDIT: 120000000 });
    assertAlmostEquals(estimate.credits.default, 0.12, 1e-12);
});

Deno.test(`${ID} estimate: token ceiling counts UTF-8 bytes and max_tokens`, async () => {
    const unit = await testSealedUnit(ID);
    const messages = [{ role: "user", content: "猫🐶" }];
    const bytes = new TextEncoder().encode(JSON.stringify(messages)).length;
    const estimate = await estimateEndpoint(unit, {
        body: { ...INPUT, messages, max_tokens: 20000 },
    });
    assertEquals(estimate.evidence, {
        CREDIT: bytes * 3500 + 20000 * 15000,
    });
    assert(estimate.credits.default > 0.3);
});

Deno.test(`${ID} estimate: tool and response_format definitions count as prompt bytes`, async () => {
    const unit = await testSealedUnit(ID);
    const tools = [{
        type: "function",
        function: {
            name: "lookup",
            description: "x".repeat(50000),
            parameters: { type: "object", properties: {} },
        },
    }];
    const response_format = { type: "json_object" };
    const size = (value: unknown) =>
        new TextEncoder().encode(JSON.stringify(value)).length;
    const estimate = await estimateEndpoint(unit, {
        body: { ...INPUT, tools, response_format },
    });
    assertEquals(estimate.evidence, {
        CREDIT: (size(INPUT.messages) + size(tools) + size(response_format)) *
                3500 + 64 * 15000,
    });
    // the definitions alone lift the hold past the per-request floor
    assert(estimate.evidence.CREDIT > 120000000);
});

Deno.test(`${ID} schema gate: model, messages and max_tokens are required; unknown keys rejected`, async () => {
    const fixture = await loadFixture(`${chains}synthetic-chat-ok.json`);
    const unit = await testSealedUnit(ID);
    const bad: Json[] = [
        { messages: INPUT.messages, max_tokens: 64 },
        { model: INPUT.model, max_tokens: 64 },
        { model: INPUT.model, messages: INPUT.messages },
        { ...INPUT, max_tokens: 0 },
        { ...INPUT, messages: [] },
        { ...INPUT, stream: true },
        { ...INPUT, messages: [{ role: "robot", content: "hi" }] },
    ];
    for (const body of bad) {
        let error: unknown;
        try {
            await runEndpoint({
                unit,
                input: { body },
                mode: "replay",
                fixture,
            });
        } catch (e) {
            error = e;
        }
        assert(
            error instanceof Error && error.message.includes("INVALID_INPUT"),
            `expected INVALID_INPUT for ${JSON.stringify(body)}`,
        );
    }
    // near-twin: tools, images and structured output pass the same gate
    await assertInputAccepted({
        unit,
        input: {
            body: {
                ...INPUT,
                messages: [
                    { role: "system", content: "Be brief." },
                    {
                        role: "user",
                        content: [
                            { type: "text", text: "Describe it." },
                            {
                                type: "image_url",
                                image_url: { url: "https://example.com/a.png" },
                            },
                        ],
                    },
                ],
                tools: [{
                    type: "function",
                    function: {
                        name: "lookup",
                        parameters: { type: "object", properties: {} },
                    },
                }],
                tool_choice: "auto",
                response_format: { type: "json_object" },
            },
        },
        mode: "replay",
        fixture,
    });
});

Deno.test({
    name: `${ID} live (gated on ANUBIS_API_KEY)`,
    ignore: liveSkip("anubis"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: {
                body: {
                    model: "deepseek/deepseek-v4-flash",
                    messages: [{ role: "user", content: "Reply with: ok" }],
                    max_tokens: 16,
                },
            },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        // shape, not amounts: one assistant completion with text content
        const output = result.output as {
            choices?: {
                message?: { role?: unknown; content?: unknown };
                finish_reason?: unknown;
            }[];
        };
        assert(Array.isArray(output.choices) && output.choices.length > 0);
        assertEquals(output.choices[0].message?.role, "assistant");
        assertEquals(typeof output.choices[0].message?.content, "string");
        assertEquals(typeof output.choices[0].finish_reason, "string");
        // a live success always carries a receipt (else it is a 502),
        // and the fold agrees with it
        assertEquals("mismatch" in result.usage, false);
    },
});
