import {
    assert,
    assertAlmostEquals,
    assertEquals,
    assertRejects,
    assertThrows,
} from "@std/assert";
import { testBundle, testSealedUnit } from "@shared/testing";
import { directTransport, Engine, EngineError } from "@monid/connector-engine";
import type { Json } from "@shared/core";

// Synthetic Qufas envelopes. Exercise the compiled hooks, including transport auth,
// without a real key, network access or paid inference.
const run = { runId: "qufas-test-123" };
const url = "https://example.com/asset";
const messages = [{ role: "user", content: "Hello" }];
const chatBody = { messages, max_tokens: 100 };
const reply = {
    created: Date.parse("2026-12-16T01:00:00Z") / 1000,
    choices: [{ message: { role: "assistant", content: "Hello" } }],
    usage: {
        prompt_tokens: 100,
        completion_tokens: 20,
        total_tokens: 120,
        prompt_tokens_details: { cached_tokens: 10 },
    },
};
const id = "req_abc123";
const task = (model: string, status = "in_progress") => ({ id, model, status });
const finish = (model: string, cost: number, served_model = model) => ({
    ...task(model, "completed"),
    cost_usd: String(cost),
    served_model,
    video_url: url,
    usage: { input_video_duration: 0, output_video_duration: 5, SR: 720 },
});
async function load(
    kind: string,
    model: string,
    ...responses: [number, Json][]
) {
    const unit = await testSealedUnit("qufas#v1/" + kind + "/" + model);
    const calls: {
        method: string;
        url: string;
        headers: Headers;
        body?: Record<string, Json>;
    }[] = [];
    const loaded = await new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "placeholder" }),
            fetch: (url, init) => {
                const next = responses.shift();
                assert(next, "unexpected network call");
                calls.push({
                    method: init!.method!,
                    url: String(url),
                    headers: new Headers(init!.headers),
                    body: init?.body
                        ? JSON.parse(String(init.body))
                        : undefined,
                });
                return Promise.resolve(
                    Response.json(next[1], { status: next[0] }),
                );
            },
        }),
    }).load(unit);
    return { loaded, calls };
}
// Qufas USD rates, verified 2026-12-18 against https://qufas.ai/docs/models-and-pricing
const chatPrices: Record<string, number> = {
    "qwen4-max": 0.0001918875,
    "qwen3.8-flash": 0.000012683,
    "glm-5.3": 0.000110568,
    "deepseek-v4-pro": 0.00016014,
    "deepseek-v4.1-flash-1017": 0.0000199134,
    "deepseek-v4.1-flash-1214": 0.0000199134,
};
const imagePrices: Record<string, number> = {
    "qwen-image-3.0": 0.027,
    "qwen-image-3.0-pro": 0.06075,
    "qwen-image-2.1-turbo": 0.0104,
};
const videoPrices: Record<string, number> = {
    "wan3.0-video": 0.225,
    "wan3.0-video-prime": 0.315,
    happywan: 0.425,
    "happywan-prime": 0.665,
};
Deno.test("qufas: published model coverage", async () => {
    const ids = Object.keys((await testBundle()).endpoints).filter((id) =>
        id.startsWith("qufas#")
    );
    const expected = Object.entries({
        chat: chatPrices,
        image: imagePrices,
        video: videoPrices,
    }).flatMap(([kind, models]) =>
        Object.keys(models).map((model) => "qufas#v1/" + kind + "/" + model)
    );
    assertEquals(ids.sort(), expected.sort());
});
for (const [model, price] of Object.entries(chatPrices)) {
    Deno.test(
        "qufas: " + model + " pins JSON, authenticates, splits cached tokens",
        async () => {
            const { loaded, calls } = await load("chat", model, [
                200,
                model.startsWith("deepseek-v4.1-flash-")
                    ? { ...reply, cost_usd: price }
                    : reply,
            ]);
            const result = await loaded.start({ body: chatBody }, run);
            assert(result.kind === "COMPLETED");
            assertEquals(calls.length, 1);
            assertEquals(calls[0].url, "https://qufas.ai/v1/chat/completions");
            assertEquals(
                calls[0].headers.get("Authorization"),
                "Bearer placeholder",
            );
            assertEquals(calls[0].headers.get("Idempotency-Key"), run.runId);
            assertEquals(calls[0].body, { ...chatBody, model, stream: false });
            assertEquals(result.usage.evidence, {
                input: 90,
                cached: 10,
                output: 20,
            });
            assertAlmostEquals(result.usage.credits.default, price, 1e-12);
            assertEquals(
                loaded.estimate({ body: chatBody }).evidence.output,
                100,
            );
        },
    );
}
for (const [model, price] of Object.entries(imagePrices)) {
    Deno.test(
        "qufas: " + model + " prices reference images and delivered size",
        async () => {
            const receipt = {
                ...task(model, "completed"),
                data: [{ url }],
                cost_usd: price,
                usage: {
                    image_count: 1,
                    output_image_count: 1,
                    input_image_count: 2,
                    output_image_type: "qima_output_2k",
                },
            };
            const { loaded, calls } = await load("image", model, [
                200,
                receipt,
            ]);
            const input = {
                body: { prompt: "Edit", size: "2048x2048", image: [url, url] },
            };
            assertAlmostEquals(
                loaded.estimate(input).credits.default,
                price,
                1e-12,
            );
            const result = await loaded.start(input, run);
            assert(result.kind === "COMPLETED");
            assertEquals(
                calls[0].url,
                "https://qufas.ai/v1/images/generations",
            );
            assertEquals(calls[0].body?.model, model);
            assertEquals(result.usage.mismatch, undefined);
            assertAlmostEquals(result.usage.credits.default, price, 1e-12);
        },
    );
}
for (const [model, price] of Object.entries(videoPrices)) {
    Deno.test(
        "qufas: " + model +
            " posts once and resumes GET after a transient error",
        async () => {
            const { loaded, calls } = await load(
                "video",
                model,
                [202, task(model, "pending")],
                [503, {}],
                [202, task(model)],
                [200, finish(model, price)],
            );
            const input = { body: { prompt: "Ocean" } };
            assertAlmostEquals(
                loaded.estimate(input).credits.default,
                price,
                1e-12,
            );
            const start = await loaded.start(input, run);
            assert(start.kind === "RUNNING");
            assertEquals(start.state.externalRunId, id);
            await assertRejects(() => loaded.poll(input, start.state, run));
            const again = await loaded.poll(input, start.state, run);
            assert(again.kind === "RUNNING");
            const end = await loaded.poll(input, again.state, run);
            assert(end.kind === "COMPLETED");
            assertEquals(end.usage.mismatch, undefined);
            assertAlmostEquals(end.usage.credits.default, price, 1e-12);
            assertEquals(calls[0].body?.model, model);
            assertEquals(calls.map((c) => c.method), [
                "POST",
                "GET",
                "GET",
                "GET",
            ]);
            for (const call of calls.slice(1)) {
                assertEquals(call.url, "https://qufas.ai/v1/videos/" + id);
                assertEquals(
                    call.headers.get("Authorization"),
                    "Bearer placeholder",
                );
            }
        },
    );
}
Deno.test("qufas: 1017 low tariff, cache hits and receipt override", async () => {
    const { loaded } = await load("chat", "deepseek-v4.1-flash-1017", [200, {
        ...reply,
        cost_usd: 0.0000099567,
        created: Date.parse("2026-12-16T04:00:00Z") / 1000,
    }], [200, { ...reply, cost_usd: "0.00001" }]);
    const low = await loaded.run({ body: chatBody });
    assertAlmostEquals(low.usage.credits.default, 0.0000099567, 1e-12);
    const actual = await loaded.run({ body: chatBody });
    assertEquals(actual.usage.credits.default, 0.00001);
    assert(actual.usage.mismatch);
});
Deno.test("qufas: reject malformed usage, untrusted model, invalid streaming or forced GLM switch", async () => {
    const { loaded, calls } = await load("chat", "glm-5.3", [200, {
        ...reply,
        usage: { ...reply.usage, prompt_cache_hit_tokens: 500 },
    }]);
    const overrides: Record<string, Json>[] = [
        { model: "anything" },
        { stream: "yes" },
        { max_tokens: 0 },
        { enable_thinking: false },
    ];
    for (const override of overrides) {
        assertThrows(() =>
            loaded.estimate({ body: { ...chatBody, ...override } })
        );
    }
    assertEquals(calls.length, 0);
    await assertRejects(() => loaded.run({ body: chatBody }));
});
Deno.test("qufas: Wan Prime fallback settles at Standard rates", async () => {
    const model = "wan3.0-video-prime";
    const { loaded } = await load("video", model, [
        200,
        finish(model, 0.225, "wan3.0-video"),
    ]);
    const result = await loaded.run({ body: { prompt: "Ocean" } });
    assertEquals(result.usage.evidence.standard_output_720p, 5);
    assertEquals(result.usage.mismatch, undefined);
});
Deno.test("qufas: HappyWan 4K HDR and automatic duration", async () => {
    const model = "happywan-prime";
    const { loaded } = await load("video", model, [200, {
        ...finish(model, 3.3915),
        usage: {
            input_video_duration: 2,
            output_video_duration: 5,
            SR: 2160,
            dynamic_range: "hdr",
        },
    }]);
    const body = {
        prompt: "Ocean",
        resolution: "4K",
        duration: -1,
        dynamic_range: "hdr",
        media: [{ type: "reference_video", url }],
    };
    assertEquals(loaded.estimate({ body }).evidence, {
        input_4k_hdr: 45,
        output_4k_hdr: 45,
    });
    const result = await loaded.run({ body });
    assertEquals(result.usage.mismatch, undefined);
    const standard = await load("video", "happywan");
    assertEquals(
        standard.loaded.estimate({ body: { prompt: "Ocean", duration: -1 } })
            .evidence.output_720p,
        45,
    );
});
Deno.test("qufas: terminal refusals never settle, mismatched jobs fail closed", async () => {
    const model = "happywan";
    const input = { body: { prompt: "Ocean" } };
    const { loaded } = await load(
        "video",
        model,
        [202, task(model)],
        [200, { ...task(model), id: "req_wrong" }],
        [422, { error: { code: "generation_failed" } }],
        [403, {}],
    );
    const start = await loaded.start(input, run);
    assert(start.kind === "RUNNING");
    await assertRejects(() => loaded.poll(input, start.state, run));
    const end = await loaded.poll(input, start.state, run);
    assert(end.kind === "COMPLETED");
    assertEquals(end.httpStatus, 422);
    assertEquals(end.usage, { credits: {}, evidence: {} });
    assertEquals((await loaded.run(input)).usage.credits, {});
});
Deno.test("qufas: invalid 4K and Qwen combinations stay local", async () => {
    const { loaded, calls } = await load("video", "happywan-prime");
    const input = {
        body: { prompt: "Waves", resolution: "720P", dynamic_range: "hdr" },
    };
    loaded.estimate(input);
    assertEquals((await loaded.run(input)).httpStatus, 400);
    assertEquals(calls.length, 0);
    const qwen = await load("chat", "qwen4-max");
    const error = await assertRejects(() =>
        qwen.loaded.run({
            body: { ...chatBody, max_tokens: 131073, enable_thinking: false },
        }), EngineError);
    assertEquals(error.code, "INVALID_INPUT");
    assertEquals(qwen.calls.length, 0);
});
Deno.test("qufas: forward multimodal prompts and function definitions as data", async () => {
    const { loaded, calls } = await load("chat", "qwen3.8-flash", [200, {
        ...reply,
        choices: [{
            message: {
                role: "assistant",
                content: null,
                tool_calls: [{ id: "call_1" }],
            },
        }],
    }]);
    const body = {
        messages: [{
            role: "user",
            content: [{ type: "image_url", image_url: { url } }],
        }],
        max_tokens: 100,
        tools: [{
            type: "function",
            function: {
                name: "label",
                parameters: {
                    type: "object",
                    properties: { tag: { type: "string" } },
                },
            },
        }],
    };
    await loaded.run({ body });
    assertEquals(calls[0].body?.tools, body.tools);
    assertEquals(calls[0].body?.messages, body.messages);
});
Deno.test("qufas: pending image resumes with the original ID", async () => {
    const model = "qwen-image-2.1-turbo";
    const { loaded, calls } = await load("image", model, [
        202,
        task(model, "pending"),
    ], [200, {
        ...task(model, "completed"),
        data: [{ url }],
        cost_usd: "0.0104",
        usage: { image_count: 1 },
    }]);
    const input = { body: { prompt: "Ocean" } };
    const start = await loaded.start(input, run);
    assert(start.kind === "RUNNING");
    const end = await loaded.poll(input, start.state, run);
    assert(end.kind === "COMPLETED");
    assertEquals(end.usage.credits.default, 0.0104);
    assertEquals(calls[1].url, "https://qufas.ai/v1/images/generations/" + id);
});

import { streamingTransport } from "./streaming.ts";

Deno.test("qufas: SSE preserves split UTF-8, function deltas and the matched debit", async () => {
    const model = "deepseek-v4.1-flash-1017";
    const unit = await testSealedUnit("qufas#v1/chat/" + model);
    const pieces = [
        { choices: [{ delta: { reasoning_content: "核对" } }] },
        {
            choices: [{
                delta: {
                    tool_calls: [{
                        index: 0,
                        id: "c",
                        function: { name: "sum", arguments: '{"x":' },
                    }],
                },
            }],
        },
        {
            choices: [{
                delta: {
                    tool_calls: [{ index: 0, function: { arguments: "42}" } }],
                },
                finish_reason: "tool_calls",
            }],
        },
        { choices: [], usage: reply.usage },
    ];
    const source =
        pieces.map((chunk) => "data: " + JSON.stringify(chunk) + "\r\n\r\n")
            .join("") + "data: [DONE]\n\n";
    const received: unknown[] = [];
    let posts = 0;
    const loaded = await new Engine({
        transport: streamingTransport((chunk) => received.push(chunk), {
            params: async () => ({ apiKey: "placeholder" }),
            fetch: async (target, init) => {
                if (init?.method === "GET") {
                    assertEquals(
                        String(target),
                        "https://qufas.ai/v1/generations/" + id,
                    );
                    assertEquals(received, pieces);
                    return Response.json({
                        ...task(model, "completed"),
                        cost: { total: "0.000010000", currency: "USD" },
                    });
                }
                posts++;
                const sent = JSON.parse(String(init?.body));
                assertEquals(sent.stream_options, { include_usage: true });
                return new Response(
                    new ReadableStream({
                        start(c) {
                            for (const b of new TextEncoder().encode(source)) {
                                c.enqueue(Uint8Array.of(b));
                            }
                            c.close();
                        },
                    }),
                    {
                        headers: {
                            "content-type": "text/event-stream",
                            "x-request-id": id,
                        },
                    },
                );
            },
        }),
    }).load(unit);
    const result = await loaded.run({ body: { ...chatBody, stream: true } });
    assertEquals(posts, 1);
    assertEquals(result.usage.credits.default, 0.00001);
    assertEquals(
        (result.output as any).choices[0].message.tool_calls[0].function
            .arguments,
        '{"x":42}',
    );
    assertEquals(
        (result.output as any).choices[0].message.reasoning_content,
        "核对",
    );
});
Deno.test("qufas: interrupted streams and missing Flash receipts fail closed", async () => {
    const model = "deepseek-v4.1-flash-1017";
    const { loaded } = await load("chat", model, [200, reply], [
        200,
        'data: {"choices":[]}\n\n',
    ], [
        200,
        'data: {"error":{"code":"stream_unconfirmed"}}\n\ndata: [DONE]\n\n',
    ]);
    await assertRejects(() => loaded.run({ body: chatBody }));
    for (let i = 0; i < 2; i++) {
        await assertRejects(() =>
            loaded.run({ body: { ...chatBody, stream: true } })
        );
    }
});
Deno.test("qufas: cross-field validation prevents invalid media and reasoning submissions", async () => {
    const samples: [string, string, Json][] = [
        ["chat", "qwen4-max", {
            ...chatBody,
            thinking_budget: 50,
            reasoning_effort: "low",
        }],
        ["chat", "deepseek-v4-pro", {
            ...chatBody,
            enable_thinking: false,
            reasoning_effort: "high",
        }],
        ["chat", "glm-5.3", { ...chatBody, tool_stream: true }],
        ["image", "qwen-image-3.0", { prompt: "fox", size: "50x50" }],
        ["image", "qwen-image-3.0-pro", { prompt: "fox", size: "4096x4096" }],
        ["image", "qwen-image-3.0", {
            prompt: "fox",
            prompt_extend_mode: "agent",
            image: url,
        }],
        ["video", "wan3.0-video", {
            prompt: "fox",
            media: [{ type: "last_frame", url }],
        }],
        ["video", "wan3.0-video-prime", {
            prompt: "fox",
            media: [{ type: "file", url }, { type: "link", url }],
        }],
        ["video", "happywan", {
            prompt: "fox",
            reference_task_type: "edit",
            duration: 4,
            media: [{ type: "reference_video", url }],
        }],
        ["video", "happywan", {
            prompt: "fox",
            reference_task_type: "extend",
            media: [{ type: "reference_image", url }],
        }],
        ["video", "happywan-prime", {
            prompt: "fox",
            resolution: "4K",
            media: [{ type: "first_frame", url }],
        }],
    ];
    for (const [kind, model, body] of samples) {
        const { loaded, calls } = await load(kind, model);
        assertEquals((await loaded.run({ body })).httpStatus, 400, model);
        assertEquals(calls.length, 0);
    }
});
Deno.test("qufas: custom image dimensions and base64 output", async () => {
    const model = "qwen-image-3.0-pro";
    const { loaded, calls } = await load("image", model, [200, {
        ...task(model, "completed"),
        data: [{ b64_json: "aGVsbG8=" }],
        cost_usd: "0.0585",
        usage: {
            input_image_count: 1,
            output_image_count: 1,
            output_image_type: "qima_output_2k",
        },
    }]);
    const body = {
        prompt: "Edit",
        image: "data:image/png;base64,aGVsbG8=",
        size: "1600x960",
        response_format: "b64_json",
    };
    assertAlmostEquals(loaded.estimate({ body }).credits.default, 0.03225);
    const result = await loaded.run({ body });
    assertEquals(calls[0].body?.size, "1600x960");
    // The returned 2K receipt overrides the estimated 1K request.
    assertAlmostEquals(result.usage.credits.default, 0.0585);
    assertEquals(result.usage.mismatch, undefined);
});

Deno.test("qufas: fractional edit seconds settle on the exact USD receipt", async () => {
    const model = "happywan";
    const { loaded } = await load("video", model, [200, {
        ...finish(model, 0.1615),
        usage: { input_video_duration: 2, output_video_duration: 1.8, SR: 480 },
    }]);
    const result = await loaded.run({
        body: {
            prompt: "Make the fox blue",
            resolution: "480P",
            media: [{ type: "reference_video", url }],
            duration: -1,
            reference_task_type: "edit",
        },
    });
    assertEquals(result.usage.evidence.output_480p, 1.8);
    assertAlmostEquals(result.usage.credits.default, 0.1615, 1e-12);
    assertAlmostEquals(result.usage.mismatch!.derived.default, 0.17, 1e-12);
});
