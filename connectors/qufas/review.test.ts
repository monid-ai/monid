import {
    assert,
    assertAlmostEquals,
    assertEquals,
    assertRejects,
    assertThrows,
} from "@std/assert";
import { directTransport, Engine, EngineError } from "@monid/connector-engine";
import { testSealedUnit } from "@shared/testing";
import type { Json } from "@shared/core";
import { streamingTransport } from "./streaming.ts";

const flash = "deepseek-v4.1-flash-1017";
const messages = [{ role: "user", content: "Hi" }];
const body = { messages, max_tokens: 120 };
const usage = { prompt_tokens: 10, completion_tokens: 2, total_tokens: 12 };
const reply = {
    choices: [{ message: { role: "assistant", content: "ok" } }],
    usage,
};
const id = "req_fixture";
const debit = {
    id,
    status: "completed",
    model: flash,
    cost: { total: "0.001", currency: "USD" },
};
const url = "https://media.example.org:443/clip.mp4";
const video = "happywan";
const pending = { id, model: video, status: "in_progress" };
const clip = {
    ...pending,
    status: "completed",
    video_url: "https://example.org/done",
    served_model: video,
    usage: { input_video_duration: 0, output_video_duration: 5, SR: 720 },
};
const img = {
    id,
    model: "qwen-image-3.0-pro",
    status: "completed",
    data: [{ url: "https://example.org/out.png" }],
    usage: {
        input_image_count: 0,
        output_image_count: 1,
        output_image_type: "qima_output_1k",
    },
};
const prompt = { body: { prompt: "Ocean" } };
const event = (data: unknown) => "data: " + JSON.stringify(data) + "\n\n";
const done = "data: [DONE]\n\n";
const textEvent = event({
    choices: [{ delta: { content: "ok" }, finish_reason: "stop" }],
});
const endEvent = (request_id: string) =>
    event({ choices: [], usage, metadata: { request_id } }) + done;
function sse(raw: string, header?: string) {
    return new Response(raw, {
        headers: {
            "content-type": "text/event-stream",
            ...(header ? { "x-qufas-request-id": header } : {}),
        },
    });
}
const paid = () => Response.json(reply, { headers: { "x-request-id": id } });
type Stub = Response | Error | number | Record<string, unknown>;
async function setup(model: string, ...stubs: Stub[]) {
    const kind = model.startsWith("qwen-image")
        ? "image"
        : model.startsWith("happywan") || model.startsWith("wan3.")
        ? "video"
        : "chat";
    const calls: {
        method: string;
        url: string;
        headers: Headers;
        body?: Record<string, Json>;
    }[] = [];
    const delays: number[] = [];
    const frames: Json[] = [];
    const opts = {
        params: async () => ({ apiKey: "placeholder" }),
        fetch: async (target: RequestInfo | URL, init?: RequestInit) => {
            calls.push({
                method: init!.method!,
                url: String(target),
                headers: new Headers(init?.headers),
                body: init?.body ? JSON.parse(String(init.body)) : undefined,
            });
            const v = stubs.shift();
            assert(v !== undefined, "unplanned request");
            if (v instanceof Error) throw v;
            if (v instanceof Response) return v;
            return typeof v === "number"
                ? Response.json({}, { status: v })
                : Response.json(v);
        },
    };
    const loaded = await new Engine({
        sleep: async (ms) => {
            delays.push(ms);
        },
        transport: kind === "chat"
            ? streamingTransport((v) => frames.push(v), opts)
            : directTransport(opts),
    }).load(await testSealedUnit("qufas#v1/" + kind + "/" + model));
    return { loaded, calls, frames, delays };
}
const stream = { body: { ...body, stream: true } };
Deno.test("qufas R01 Flash output boundary and estimate", async () => {
    const { loaded, calls } = await setup(flash);
    assertEquals(
        loaded.estimate({ body: { ...body, max_tokens: 384000 } }).evidence
            .output,
        384000,
    );
    assertThrows(() =>
        loaded.estimate({ body: { ...body, max_tokens: 384001 } })
    );
    await assertRejects(() =>
        loaded.run({ body: { ...body, max_tokens: 393216 } })
    );
    assertEquals(calls, []);
});
Deno.test("qufas R02 local run resumes the same job after read failures", async () => {
    for (const transient of [408, 429, 503, new TypeError("network")]) {
        const { loaded, calls } = await setup(
            video,
            Response.json(pending, { status: 202 }),
            transient,
            { ...clip, cost_usd: "0.425" },
        );
        assertEquals((await loaded.run(prompt)).output, {
            ...clip,
            cost_usd: "0.425",
        });
        assertEquals(calls.map((c) => c.method), ["POST", "GET", "GET"]);
        assertEquals(
            calls.slice(1).map((c) => c.url),
            Array(2).fill("https://qufas.ai/v1/videos/" + id),
        );
    }
});
Deno.test("qufas R03 terminal usage carries the request ID unless a header wins", async () => {
    for (const header of [undefined, id]) {
        const { loaded, calls } = await setup(
            flash,
            sse(textEvent + endEvent(header ? "req_other" : id), header),
            debit,
        );
        const result = await loaded.run(stream);
        assertEquals(calls[1].url, "https://qufas.ai/v1/generations/" + id);
        assertEquals(
            (result.output as Record<string, Json>).qufas_request_id,
            id,
        );
        assertEquals(result.usage.credits.default, 0.001);
    }
});
Deno.test("qufas R04 multiline SSE works in the tap and sealed hook", async () => {
    for (const eol of ["\n", "\r\n", "\r"]) {
        const raw = [
            ": ping",
            "event: chunk",
            'data: {"choices":',
            'data: [{"delta":{"content":"你好"},"finish_reason":"stop"}]}',
            "",
            "data: " + JSON.stringify({ choices: [], usage }),
            "",
            "data: [DONE]",
            "",
            "",
        ].join(eol);
        const { loaded, frames } = await setup("qwen4-max", sse(raw));
        const result = await loaded.run(stream);
        assertEquals(frames.length, 2);
        assert(JSON.stringify(result.output).includes("你好"));
    }
});
Deno.test("qufas R05 malformed tool patches are deterministic failures", async () => {
    for (
        const tool_calls of [[null], {}, [false], [{
            index: 0,
            id: "c",
            function: { name: "x", arguments: {} },
        }], null]
    ) {
        const { loaded, calls } = await setup(
            "qwen4-max",
            sse(
                event({ choices: [{ delta: { tool_calls } }] }) + textEvent +
                    endEvent(""),
            ),
        );
        const e = await assertRejects(() => loaded.run(stream), EngineError);
        assertEquals(e.retriable, false);
        assertEquals(calls.length, 1);
    }
});
Deno.test("qufas R06 bounded receipt retries never repeat the paid POST", async () => {
    for (
        const first of [408, 429, 503, new TypeError("timeout"), {
            ...debit,
            status: "pending",
        }]
    ) {
        const { loaded, calls, delays } = await setup(
            flash,
            paid(),
            first,
            debit,
        );
        const result = await loaded.run({ body });
        assertEquals(result.usage.credits.default, 0.001);
        assertEquals(calls.map((c) => c.method), ["POST", "GET", "GET"]);
        assertEquals(calls[1].url, calls[2].url);
        assert(delays.length > 0);
    }
});
Deno.test("qufas R07 a tool result may include its name but needs an ID", async () => {
    const { loaded, calls } = await setup("qwen3.8-flash", reply);
    const result = {
        role: "tool",
        name: "sum",
        tool_call_id: "call_sum",
        content: "42",
    };
    const history = [...messages, {
        role: "assistant",
        content: null,
        tool_calls: [{
            id: "call_sum",
            type: "function",
            function: { name: "sum", arguments: "{}" },
        }],
    }];
    await loaded.run({ body: { ...body, messages: [...history, result] } });
    assertEquals(calls[0].body?.messages, [...history, result]);
    assertThrows(() =>
        loaded.estimate({
            body: {
                ...body,
                messages: [{ role: "tool", name: "sum", content: "42" }],
            },
        })
    );
});
const imagePart = (url: string) => ({ type: "image_url", image_url: { url } });
const parts = (...content: Json[]) => ({
    body: { ...body, messages: [{ role: "user", content }] },
});
Deno.test("qufas R08 Flash accepts image parts, not video or Qwen controls", async () => {
    const { loaded, calls } = await setup(flash, {
        ...reply,
        cost_usd: "0.001",
    });
    const input = parts(
        { type: "text", text: "Describe" },
        imagePart("https://example.org/image.png"),
    );
    await loaded.run(input);
    assertEquals(calls[0].body?.messages, input.body.messages);
    assertThrows(() =>
        loaded.estimate(
            parts({
                type: "video_url",
                video_url: { url: "https://example.org/v" },
            }),
        )
    );
    assertThrows(() =>
        loaded.estimate({ body: { ...input.body, thinking_budget: 1 } })
    );
});
Deno.test("qufas R09 Qwen4 output aliases are exclusive and equivalent", async () => {
    const { loaded, calls } = await setup("qwen4-max", reply);
    for (const cap of ["max_tokens", "max_completion_tokens"]) {
        const modes: Record<string, Json>[] = [{ enable_thinking: false }, {
            reasoning_effort: "none",
        }];
        for (const mode of modes) {
            const standard = { messages, ...mode };
            assertThrows(() =>
                loaded.estimate({ body: { ...standard, [cap]: 131073 } })
            );
            assertEquals(
                loaded.estimate({ body: { ...standard, [cap]: 131072 } })
                    .evidence.output,
                131072,
            );
        }
    }
    const alias = {
        messages,
        max_completion_tokens: 768,
        thinking_budget: 128,
    };
    assertEquals(loaded.estimate({ body: alias }).evidence.output, 768);
    await loaded.run({ body: alias });
    assertEquals(calls[0].body?.max_tokens, 768);
    assert(!("max_completion_tokens" in calls[0].body!));
    for (
        const invalid of [{ ...alias, max_tokens: 768 }, {
            messages,
            max_completion_tokens: 262145,
        }]
    ) {
        assertThrows(() => loaded.estimate({ body: invalid as Json }));
    }
    const error = await assertRejects(() =>
        loaded.run({
            body: {
                messages,
                enable_thinking: false,
                max_completion_tokens: 131073,
            },
        }), EngineError);
    assertEquals(error.code, "INVALID_INPUT");
    assertEquals(calls.length, 1);
});
Deno.test("qufas R10 HTTPS port validation for input and delivered output", async () => {
    const { loaded } = await setup("qwen3.8-flash", reply);
    const videoPart = (url: string) =>
        parts({ type: "video_url", video_url: { url } });
    await loaded.run(videoPart(url));
    assertThrows(() =>
        loaded.estimate(videoPart("https://media.example.org:8443/v"))
    );
    for (
        const u of [
            "http://media.example.org:443/v",
            "https://a:b@example.org/v",
            "https://example.org:65536/v",
            "https://example.org:0/v",
            "https://example.org:bad/v",
        ]
    ) assertThrows(() => loaded.estimate(videoPart(u)));
    const media = await setup(video, {
        ...clip,
        cost_usd: "0.425",
        video_url: "https://media.example.org:8443/output.mp4",
    });
    assertEquals((await media.loaded.run(prompt)).httpStatus, 200);
});
Deno.test("qufas R11 media without a debit derives USD for immediate and polled output", async () => {
    for (const output of [img, clip]) {
        for (const asyncJob of [true, false]) {
            const { loaded } = await setup(
                output.model,
                ...(asyncJob ? [{ ...pending, model: output.model }] : []),
                output,
            );
            const result = await loaded.run(prompt);
            assertEquals(result.output, output);
            assertAlmostEquals(
                result.usage.credits.default,
                output === img ? 0.03 : 0.425,
                1e-12,
            );
        }
    }
});
Deno.test("qufas R12 custom sizes use the published 2250000 pixel boundary", async () => {
    const { loaded } = await setup(img.model);
    for (const size of ["1152x896", "1600x960", "1500*1500"]) {
        const estimate = loaded.estimate({ body: { prompt: "ocean", size } });
        assertEquals(estimate.evidence.output, 1);
        assertAlmostEquals(estimate.credits.default, 0.03, 1e-12);
    }
    for (const size of ["1501x1500", "2048x2048", "auto"]) {
        assertAlmostEquals(
            loaded.estimate({ body: { prompt: "ocean", size } }).credits
                .default,
            0.05625,
            1e-12,
        );
    }
});
Deno.test("qufas R13 HappyWan Standard takes explicit SDR only", async () => {
    const { loaded, calls } = await setup(video, {
        ...clip,
        cost_usd: "0.425",
    });
    await loaded.run({ body: { prompt: "ocean", dynamic_range: "sdr" } });
    assertEquals(calls[0].body?.dynamic_range, "sdr");
    assertThrows(() =>
        loaded.estimate({ body: { prompt: "ocean", dynamic_range: "hdr" } })
    );
});
Deno.test("qufas R14 skip an oversized tap event and resume at the next boundary", async () => {
    const source =
        event({ choices: [{ delta: { content: "a".repeat(1100000) } }] }) +
        textEvent + event({ choices: [], usage }) + done;
    const bytes = new TextEncoder().encode(source);
    let offset = 0;
    const response = new Response(
        new ReadableStream({
            pull(c) {
                if (offset >= bytes.length) {
                    c.close();
                    return;
                }
                c.enqueue(bytes.subarray(offset, offset + 4096));
                offset += 4096;
            },
        }),
        { headers: { "content-type": "text/event-stream" } },
    );
    const { loaded, frames } = await setup("qwen4-max", response);
    const result = await loaded.run(stream);
    assertEquals(frames.length, 2);
    assertEquals(
        (result.output as any).choices[0].message.content.length,
        1100002,
    );
});

Deno.test("qufas R02 transient recovery is bounded and excludes permanent failures", async () => {
    for (const job of [pending, { ...pending, model: img.model }]) {
        const { loaded, calls } = await setup(job.model, job, 503, 429, 503);
        const e = await assertRejects(() => loaded.run(prompt), EngineError);
        assert(e.message.includes(id));
        assertEquals(calls.map((c) => c.method), ["POST", "GET", "GET", "GET"]);
        assertEquals(new Set(calls.slice(1).map((c) => c.url)).size, 1);
        const forbidden = await setup(job.model, job, 403);
        assertEquals((await forbidden.loaded.run(prompt)).httpStatus, 403);
        assertEquals(forbidden.calls.length, 2);
        const invalid = await setup(job.model, job, {
            ...job,
            id: "req_other",
        });
        await assertRejects(() => invalid.loaded.run(prompt));
        assertEquals(invalid.calls.length, 2);
    }
});
Deno.test("qufas R02 cancellations do not start another read", async () => {
    const session = await setup(video, pending, 503, clip);
    const controller = new AbortController();
    controller.abort();
    await assertRejects(() =>
        session.loaded.run(prompt, { signal: controller.signal })
    );
    assert(session.calls.length <= 2);
});
Deno.test("qufas R03 invalid IDs never select a receipt URL", async () => {
    for (
        const bad of [
            "req_x/other",
            "other",
            "req_x?next",
            "req_" + "z".repeat(97),
        ]
    ) {
        const { loaded, calls } = await setup(
            flash,
            sse(textEvent + endEvent(bad)),
        );
        await assertRejects(() => loaded.run(stream));
        assertEquals(calls.length, 1);
    }
});
Deno.test("qufas R06 receipt exhaustion is non-retriable and identifies the original job", async () => {
    const { loaded, calls, delays } = await setup(flash, paid(), 503, 429, 503);
    const e = await assertRejects(() => loaded.run({ body }), EngineError);
    assertEquals(e.retriable, false);
    assert(e.message.includes(id));
    assertEquals(calls.map((c) => c.method), ["POST", "GET", "GET", "GET"]);
    assertEquals(delays, [250, 500]);
});
Deno.test("qufas R06 permanent and mismatched receipts do not trigger another read", async () => {
    for (
        const invalid of [403, { ...debit, id: "req_other" }, {
            ...debit,
            model: "qwen4-max",
        }, { ...debit, cost: { currency: "EUR", total: "1" } }]
    ) {
        const { loaded, calls } = await setup(flash, paid(), invalid);
        await assertRejects(() => loaded.run({ body }));
        assertEquals(calls.length, 2);
    }
});
Deno.test("qufas R08 both Flash editions enforce image count, size and format", async () => {
    for (const model of [flash, "deepseek-v4.1-flash-1214"]) {
        const { loaded, calls } = await setup(model, {
            ...reply,
            cost_usd: "0.001",
        });
        const item = imagePart("https://example.org:443/image.png");
        await loaded.run(parts(...Array(8).fill(item)));
        assertEquals(
            (await loaded.run(parts(...Array(9).fill(item)))).httpStatus,
            400,
        );
        assertThrows(() =>
            loaded.estimate(parts(imagePart("data:image/gif;base64,QQ==")))
        );
        assertThrows(() =>
            loaded.estimate(parts(imagePart("https://example.org:8443/a.png")))
        );
        const big = imagePart(
            "data:image/png;base64," + "AAAA".repeat(1800000),
        );
        assertEquals((await loaded.run(parts(big, big))).httpStatus, 400);
        assertEquals(calls.length, 1);
    }
});
Deno.test("qufas R11 bad media prices cannot be treated as missing", async () => {
    for (const cost_usd of [0, -1, "-1", "abc", "0", false, null]) {
        const { loaded } = await setup(img.model, { ...img, cost_usd });
        await assertRejects(() => loaded.run(prompt));
    }
});
Deno.test("qufas 1214 combines image input, tools, schema and receipt with fixed identity", async () => {
    const model = "deepseek-v4.1-flash-1214";
    const { loaded, calls } = await setup(model, paid(), { ...debit, model });
    const input = {
        ...parts(
            imagePart("data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB"),
        ).body,
        reasoning_effort: "high",
        parallel_tool_calls: true,
        tool_choice: "required",
        tools: [{
            type: "function",
            function: { name: "report", parameters: { type: "object" } },
        }],
        response_format: {
            type: "json_schema",
            json_schema: {
                name: "result",
                strict: true,
                schema: { type: "object" },
            },
        },
    };
    assertEquals(
        loaded.estimate({ body: { ...input, max_tokens: 384000 } }).evidence
            .output,
        384000,
    );
    assertThrows(() =>
        loaded.estimate({ body: { ...input, max_tokens: 384001 } })
    );
    assertThrows(() => loaded.estimate({ body: { ...input, model: flash } }));
    assertThrows(() =>
        loaded.estimate(parts({ type: "video_url", video_url: { url } }))
    );
    const result = await loaded.run({ body: input });
    assertEquals(result.usage.credits.default, 0.001);
    assertEquals(calls[0].body, { ...input, model, stream: false });
    assertEquals(calls[1].url, "https://qufas.ai/v1/generations/" + id);
});

Deno.test("qufas alignment: both Flash versions accept inclusive temperature and SDK thinking aliases", async () => {
    for (const model of [flash, "deepseek-v4.1-flash-1214"]) {
        const cases: Record<string, Json>[] = [
            { thinking: null, temperature: 2, presence_penalty: -1 },
            { reasoning: { effort: "xhigh" } },
            { thinking: { reasoning_effort: "minimal" } },
            { thinking: { type: "disabled" }, reasoning_effort: "high" },
            { thinking: true, reasoning_effort: "none" },
            { thinking: false },
            { reasoning_effort: "minimal", reasoning: { effort: "minimal" } },
        ];
        for (const opts of cases) {
            const { loaded, calls } = await setup(model, paid(), {
                ...debit,
                model,
            });
            const result = await loaded.run({ body: { ...body, ...opts } });
            assertEquals(result.httpStatus, 200);
            assertEquals(calls.filter((c) => c.method === "POST").length, 1);
            for (const [key, value] of Object.entries(opts)) {
                assertEquals(calls[0].body?.[key], value);
            }
        }
        const { loaded, calls } = await setup(model);
        for (
            const invalid of [
                { temperature: 2.001 },
                { thinking: {} },
                { thinking: { type: "auto" } },
                { reasoning: { effort: "invalid" } },
                { max_completion_tokens: 32 },
            ] as Record<string, Json>[]
        ) {
            assertThrows(() =>
                loaded.estimate({ body: { ...body, ...invalid } })
            );
        }
        for (
            const conflict of [
                { thinking: true, enable_thinking: false },
                { thinking: { type: "disabled" }, enable_thinking: true },
                { reasoning: { effort: "low" }, reasoning_effort: "high" },
                {
                    thinking: { reasoning_effort: "minimal" },
                    reasoning: { effort: "high" },
                },
                { enable_thinking: false, reasoning: { effort: "low" } },
            ] as Record<string, Json>[]
        ) {
            assertEquals(
                (await loaded.run({ body: { ...body, ...conflict } }))
                    .httpStatus,
                400,
            );
        }
        assertEquals(calls.length, 0);
    }
});
Deno.test("qufas alignment: four non-Flash budgets normalize in estimates and requests", async () => {
    for (
        const [model, limit] of [
            ["qwen4-max", 262144],
            ["qwen3.8-flash", 131072],
            ["glm-5.3", 131072],
            ["deepseek-v4-pro", 393216],
        ] as const
    ) {
        const { loaded, calls } = await setup(model, reply);
        const alias = {
            messages,
            max_completion_tokens: 64,
            enable_thinking: true,
        };
        assertEquals(loaded.estimate({ body: alias }).evidence.output, 64);
        assertEquals(
            loaded.estimate({
                body: { messages, max_completion_tokens: limit },
            }).evidence.output,
            limit,
        );
        for (
            const invalid of [{ ...alias, max_tokens: 64 }, {
                ...alias,
                max_completion_tokens: limit + 1,
            }, { ...alias, temperature: 2 }]
        ) {
            assertThrows(() => loaded.estimate({ body: invalid }));
        }
        assertEquals((await loaded.run({ body: alias })).httpStatus, 200);
        assertEquals(calls[0].body?.max_tokens, 64);
        assert(!("max_completion_tokens" in calls[0].body!));
    }
});
Deno.test("qufas alignment: video resolution case normalizes before HDR validation and billing", async () => {
    for (
        const model of [
            "wan3.0-video",
            "wan3.0-video-prime",
            "happywan",
            "happywan-prime",
        ]
    ) {
        const { loaded, calls } = await setup(model, 400, 400, 400, 400);
        const tiers = ["480p", "720p", "1080p"];
        if (model === "happywan-prime") tiers.push("4k");
        for (const resolution of tiers) {
            const lower = {
                ...prompt.body,
                resolution,
                ...(resolution === "4k" ? { dynamic_range: "hdr" } : {}),
            };
            const upper = { ...lower, resolution: resolution.toUpperCase() };
            assertEquals(
                loaded.estimate({ body: lower }),
                loaded.estimate({ body: upper }),
            );
            await loaded.run({ body: lower });
            assertEquals(calls.at(-1)?.body?.resolution, upper.resolution);
        }
        assertEquals(calls.length, tiers.length);
        if (model !== "happywan-prime") {
            assertThrows(() =>
                loaded.estimate({ body: { ...prompt.body, resolution: "4k" } })
            );
        }
    }
});
Deno.test("qufas alignment: default HTTPS input port only, keep returned media ports", async () => {
    const other = "https://media.example.org:8443/file";
    for (
        const model of [
            "qwen-image-3.0",
            "qwen-image-3.0-pro",
            "qwen-image-2.1-turbo",
            "wan3.0-video",
            "wan3.0-video-prime",
            "happywan",
            "happywan-prime",
        ]
    ) {
        const { loaded, calls } = await setup(model);
        const source = (url: string) => ({
            body: {
                ...prompt.body,
                ...(model.startsWith("qwen")
                    ? { image: url }
                    : { media: [{ type: "reference_image", url }] }),
            },
        });
        loaded.estimate(source(url));
        assertThrows(() => loaded.estimate(source(other)));
        assertEquals(calls.length, 0);
    }
    const { loaded } = await setup(img.model, {
        ...img,
        data: [{ url: other }],
        cost_usd: "0.03",
    });
    assertEquals((await loaded.run(prompt)).httpStatus, 200);
});

const edition = "deepseek-v4.1-flash-1214";
const defaults: Record<string, number> = {
    [edition]: 384000,
    [flash]: 384000,
    "qwen4-max": 262144,
    "qwen3.8-flash": 8192,
    "glm-5.3": 8192,
    "deepseek-v4-pro": 8192,
};
const mediaModels = [
    "qwen-image-3.0",
    "qwen-image-3.0-pro",
    "qwen-image-2.1-turbo",
    "happywan",
    "happywan-prime",
    "wan3.0-video",
    "wan3.0-video-prime",
];
const denied = (code: string, delay = "15", status = 429, requestId = id) =>
    Response.json({ error: { code, message: "private vendor text" } }, {
        status,
        headers: { "Retry-After": delay, "x-qufas-request-id": requestId },
    });

Deno.test("qufas defaults match API output reservations without rewriting the wire", async () => {
    for (const [model, limit] of Object.entries(defaults)) {
        const { loaded, calls } = await setup(
            model,
            denied("rate_limit_exceeded"),
        );
        assertEquals(
            loaded.estimate({ body: { messages } }).evidence.output,
            limit,
        );
        if (model === "qwen4-max") {
            for (
                const opts of [{ enable_thinking: false }, {
                    reasoning_effort: "none",
                }] as Record<string, Json>[]
            ) {
                assertEquals(
                    loaded.estimate({ body: { messages, ...opts } })
                        .evidence
                        .output,
                    131072,
                );
            }
        }
        await loaded.run({ body: { messages } });
        assert(
            !("max_tokens" in calls[0].body!) &&
                !("max_completion_tokens" in calls[0].body!),
        );
    }
});
Deno.test("qufas 1214 cache hints stay isolated in JSON and SSE, including receipt reads", async () => {
    for (const stream of [false, true]) {
        for (
            const hints of [
                { prompt_cache_key: "😸".repeat(128) },
                { x_session_id: "A".repeat(256) },
                { prompt_cache_key: " 文档一 ", x_session_id: "thread-1" },
                {},
            ] as Record<string, string>[]
        ) {
            const { loaded, calls } = await setup(
                edition,
                stream ? sse(textEvent + endEvent(id)) : paid(),
                { ...debit, model: edition },
            );
            const input = { body: { ...body, stream, ...hints } };
            assertEquals(
                loaded.estimate(input).evidence,
                loaded.estimate({ body: { ...body, stream } }).evidence,
            );
            const result = await loaded.run(input);
            assertEquals(result.httpStatus, 200);
            assertEquals(result.usage.credits.default, 0.001);
            assertEquals(calls.map((c) => c.method), ["POST", "GET"]);
            assertEquals(
                calls[0].headers.get("x-session-id"),
                hints.x_session_id ?? null,
            );
            assertEquals(
                calls[0].body?.prompt_cache_key,
                hints.prompt_cache_key,
            );
            assert(!("x_session_id" in calls[0].body!));
            assert(!calls[1].headers.has("x-session-id"));
            assert(
                calls[0].headers.get("idempotency-key") !== hints.x_session_id,
            );
            assert(!JSON.stringify(result).includes("thread-1"));
            assert(!calls.some((c) => c.url.includes("thread-1")));
        }
    }
});
Deno.test("qufas invalid cache hints never dispatch, all other models reject both fields", async () => {
    const { loaded, calls } = await setup(edition);
    for (
        const bad of [
            ...["", "  ", "😸".repeat(129), "a".repeat(257), 42, null].map(
                (prompt_cache_key) => ({ prompt_cache_key }),
            ),
            ...[
                "",
                "X Y",
                " x",
                "会话",
                "x\nY",
                "x\r",
                "x\x7f",
                "a".repeat(257),
                42,
                null,
            ].map((x_session_id) => ({ x_session_id })),
        ]
    ) {
        const input = { body: { ...body, ...bad } };
        assertEquals(
            assertThrows(() => loaded.estimate(input), EngineError).code,
            "INVALID_INPUT",
        );
        assertEquals(
            (await assertRejects(() => loaded.run(input), EngineError)).code,
            "INVALID_INPUT",
        );
    }
    assertEquals(calls.length, 0);
    for (
        const model of [...Object.keys(defaults), ...mediaModels].filter((m) =>
            m !== edition
        )
    ) {
        const { loaded, calls } = await setup(model);
        for (
            const hint of [{ x_session_id: "session" }, {
                prompt_cache_key: "document",
            }] as Record<string, Json>[]
        ) {
            const input = {
                body: {
                    ...(model in defaults ? body : prompt.body),
                    ...hint,
                },
            };
            assertThrows(() => loaded.estimate(input));
            await assertRejects(() => loaded.run(input));
        }
        assertEquals(calls.length, 0);
    }
});
Deno.test("qufas every endpoint surfaces 429 once with a safe delay and no usage", async () => {
    for (const model of [...Object.keys(defaults), ...mediaModels]) {
        const { loaded, calls, delays } = await setup(
            model,
            denied("rate_limit_exceeded"),
        );
        const r = await loaded.run(model in defaults ? { body } : prompt);
        assertEquals(r.httpStatus, 429);
        assert(r.isProviderError);
        assertEquals(r.output, {
            error: {
                code: "rate_limit_exceeded",
                type: "rate_limit_error",
                message:
                    "Rate limited. Wait at least 15 seconds before trying again.",
                request_id: id,
                retry_after_seconds: 15,
            },
        });
        assert(Object.values(r.usage.credits).every((n) => n === 0));
        assertEquals(calls.map((c) => c.method), ["POST"]);
        assertEquals(delays, []);
    }
});
Deno.test("qufas quota failures and malformed limits do not trigger a replay or leak raw text", async () => {
    for (
        const [status, code] of [[429, "monthly_spend_limit_exceeded"], [
            429,
            "budget_exceeded",
        ], [402, "insufficient_balance"]] as const
    ) {
        const { loaded, calls } = await setup(
            edition,
            denied(code, "15", status),
        );
        const r = await loaded.run({ body });
        assertEquals(r.httpStatus, status);
        assertEquals(
            (r.output as { error: { type: string } }).error.type,
            "quota_error",
        );
        assert(!JSON.stringify(r.output).includes("retry_after_seconds"));
        assertEquals(calls.length, 1);
    }
    for (
        const response of [
            denied("private", "1e3", 429, "bogus"),
            new Response("private", { status: 429 }),
        ]
    ) {
        const { loaded, calls } = await setup(video, response);
        const r = await loaded.run(prompt);
        assertEquals(r.output, {
            error: {
                code: "rate_limit_exceeded",
                type: "rate_limit_error",
                message: "Rate limited. Wait before trying again.",
            },
        });
        assertEquals(calls.length, 1);
    }
});
Deno.test("qufas lookup honors Retry-After and stops at the deadline or a permanent limit", async () => {
    for (const job of [pending, { ...pending, model: img.model }]) {
        const { loaded, calls, delays } = await setup(
            job.model,
            job,
            denied("provider_rejected"),
            job.model === video ? clip : img,
        );
        assertEquals((await loaded.run(prompt)).httpStatus, 200);
        assertEquals(calls.map((c) => c.method), ["POST", "GET", "GET"]);
        assertEquals(delays, [10000, 15000]);
        assertEquals(calls[1].url, calls[2].url);
        for (
            const res of [
                denied("monthly_spend_limit_exceeded"),
                denied("rate_limited", "3600"),
                denied("rate_limited", "invalid"),
            ]
        ) {
            const stop = await setup(job.model, job, res);
            await assertRejects(() => stop.loaded.run(prompt), EngineError, id);
            assertEquals(stop.calls.map((c) => c.method), ["POST", "GET"]);
        }
    }
    const ok = await setup(flash, paid(), denied("rate_limited", "2"), debit);
    assertEquals((await ok.loaded.run({ body })).httpStatus, 200);
    assertEquals(ok.delays, [2000]);
    for (
        const res of [
            denied("monthly_spend_limit_exceeded"),
            denied("rate_limited"),
            denied("rate_limited", "invalid"),
        ]
    ) {
        const stop = await setup(flash, paid(), res);
        await assertRejects(() => stop.loaded.run({ body }), EngineError, id);
        assertEquals(stop.calls.map((c) => c.method), ["POST", "GET"]);
        assertEquals(stop.delays, []);
    }
});
Deno.test("qufas preserve the original operation on duplicates, pending review and settled responses", async () => {
    for (
        const code of [
            "operation_pending_review",
            "duplicate_request",
            "idempotency_conflict",
        ]
    ) {
        const { loaded, calls } = await setup(edition, denied(code, "15", 409));
        const r = await loaded.run({ body });
        assertEquals(r.httpStatus, 409);
        assertEquals(
            (r.output as { error: { code: string } }).error.code,
            code,
        );
        assert(!JSON.stringify(r.output).includes("retry_after_seconds"));
        assertEquals(calls.length, 1);
    }
    for (
        const response of [
            sse(event({ error: { code: "operation_pending_review" } }), id),
            Response.json({
                object: "billing.operation",
                status: "settled",
                operation_key: "private",
            }, { headers: { "x-request-id": id } }),
        ]
    ) {
        const { loaded, calls } = await setup(edition, response);
        const error = await assertRejects(
            () => loaded.run(stream),
            EngineError,
            "Do not resubmit",
        );
        assert(error.message.includes(id));
        assert(!error.message.includes("private"));
        assertEquals(calls.length, 1);
    }
});

Deno.test("qufas no extra GET if Retry-After sleep crosses the deadline or is cancelled", async () => {
    for (const cancel of [false, true]) {
        let now = 0;
        const signal = new AbortController();
        const calls: string[] = [];
        const loaded = await new Engine({
            now: () => new Date(now),
            sleep: async (ms) => {
                now += ms;
                if (ms === 15000) {
                    if (cancel) signal.abort();
                    else now += 1800001;
                }
            },
            transport: directTransport({
                params: async () => ({ apiKey: "placeholder" }),
                fetch: async (_url, init) => {
                    calls.push(init!.method!);
                    return calls.length === 1
                        ? Response.json(pending)
                        : denied("rate_limit_exceeded");
                },
            }),
        }).load(await testSealedUnit("qufas#v1/video/" + video));
        await assertRejects(() =>
            loaded.run(prompt, { signal: signal.signal })
        );
        assertEquals(calls, ["POST", "GET"]);
    }
});

Deno.test("qufas review: Retry-After applies to every retryable Flash receipt", async () => {
    for (const model of [flash, edition]) {
        for (const status of [500, 408, 429, 502, 503, 504, 200]) {
            const receipt = { ...debit, model };
            const retry = Response.json({ ...receipt, status: "pending" }, {
                status,
                headers: { "retry-after": "10" },
            });
            const session = await setup(model, paid(), retry, receipt);
            const result = await session.loaded.run({ body });
            assertEquals(session.delays, [10000], model + " HTTP " + status);
            assertEquals(result.usage.credits.default, 0.001);
            assertEquals(session.calls.map((c) => c.method), [
                "POST",
                "GET",
                "GET",
            ]);
            assertEquals(session.calls[1].url, session.calls[2].url);
        }
    }
});
Deno.test("qufas review: invalid waits, exhausted budgets and quota stop receipt recovery", async () => {
    for (const status of [408, 500, 502, 200]) {
        for (
            const [code, delay] of [
                ["temporary", "11"],
                ["temporary", "invalid"],
                ["temporary", "9999999999999999"],
                ["monthly_spend_limit_exceeded", "1"],
                ["budget_exceeded", "0"],
            ]
        ) {
            const res = Response.json({
                ...debit,
                status: "pending",
                error: { code },
            }, { status, headers: { "retry-after": delay } });
            const session = await setup(flash, paid(), res, debit);
            const e = await assertRejects(
                () => session.loaded.run({ body }),
                EngineError,
                id,
            );
            assertEquals(e.retriable, false);
            assertEquals(session.delays, []);
            assertEquals(session.calls.map((c) => c.method), ["POST", "GET"]);
        }
    }
});
Deno.test("qufas review: completed receipts do not trigger a wait or another GET", async () => {
    const session = await setup(
        flash,
        paid(),
        Response.json(debit, { headers: { "retry-after": "60" } }),
    );
    assertEquals(
        (await session.loaded.run({ body })).usage.credits.default,
        0.001,
    );
    assertEquals(session.delays, []);
    assertEquals(session.calls.length, 2);
});
async function checkInvalid(model: string, fields: Record<string, Json>) {
    const { loaded, calls } = await setup(model);
    const input = { body: { messages, ...fields } };
    const err = assertThrows(() => loaded.estimate(input), EngineError);
    assertEquals(err.code, "INVALID_INPUT");
    for (const exec of [() => loaded.start(input), () => loaded.run(input)]) {
        const failure = await assertRejects(exec, EngineError);
        assertEquals(failure.code, "INVALID_INPUT");
        assertEquals(failure.retriable, false);
    }
    assertEquals(calls, []);
}
Deno.test("qufas review: standard mode rejects both output aliases as INVALID_INPUT", async () => {
    for (const cap of ["max_tokens", "max_completion_tokens"]) {
        const { loaded, calls } = await setup("qwen4-max");
        for (
            const mode of [{ enable_thinking: false }, {
                reasoning_effort: "none",
            }] as Record<string, Json>[]
        ) {
            await checkInvalid("qwen4-max", { ...mode, [cap]: 131073 });
            assertEquals(
                loaded.estimate({ body: { messages, ...mode, [cap]: 131072 } })
                    .evidence.output,
                131072,
            );
        }
        assertEquals(
            loaded.estimate({ body: { messages, [cap]: 262144 } }).evidence
                .output,
            262144,
        );
        assertEquals(calls, []);
    }
});
Deno.test("qufas review: 1214 cache key validates UTF-16 length before estimate or dispatch", async () => {
    for (
        const key of [
            "😸".repeat(129),
            "文".repeat(255) + "😸",
            "😸".repeat(128) + "b",
            "\n".repeat(255) + "😸",
        ]
    ) {
        await checkInvalid(edition, { prompt_cache_key: key });
    }
    const { loaded, calls } = await setup(edition);
    for (let pairs = 0; pairs <= 128; pairs++) {
        const key = "😸".repeat(pairs) + "文".repeat(256 - 2 * pairs);
        const estimate = (prompt_cache_key: string) =>
            loaded.estimate({ body: { ...body, prompt_cache_key } });
        assertEquals(estimate(key).evidence.output, 120);
        assertEquals(
            assertThrows(() => estimate("x" + key), EngineError).code,
            "INVALID_INPUT",
        );
    }
    assertEquals(calls, []);
});
Deno.test("qufas review: recovered polls count all attempts and only active time", async () => {
    for (const failures of [1, 2]) {
        let now = 0;
        const calls: string[] = [];
        const loaded = await new Engine({
            now: () => new Date(now),
            sleep: async (ms) => {
                now += ms;
            },
            transport: directTransport({
                params: async () => ({ apiKey: "placeholder" }),
                fetch: async (url, init) => {
                    calls.push(init!.method!);
                    if (calls.length === 1) {
                        now += 25;
                        return Response.json(pending);
                    }
                    assertEquals(
                        String(url),
                        "https://qufas.ai/v1/videos/" + id,
                    );
                    if (calls.length <= failures + 1) {
                        now += 100;
                        return Response.json({}, { status: 503 });
                    }
                    now += 50;
                    return Response.json({ ...clip, cost_usd: "0.425" });
                },
            }),
        }).load(await testSealedUnit("qufas#v1/video/" + video));
        const result = await loaded.run(prompt);
        assertEquals(calls, ["POST", ...Array(failures + 1).fill("GET")]);
        assertEquals(result.timing.startRequestMs, 25);
        assertEquals(result.timing.attempts, failures + 1);
        assertEquals(result.timing.pollMsTotal, failures * 100 + 50);
        assertEquals(
            result.timing.providerTotalMs,
            25 + (failures + 1) * 10000 + failures * 100 + 50,
        );
    }
});
