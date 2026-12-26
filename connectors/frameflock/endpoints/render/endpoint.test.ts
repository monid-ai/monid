import { directTransport, Engine } from "@monid/connector-engine";
import { loadEndpoint } from "@shared/testing";
import { assertEquals, assertRejects } from "@std/assert";
import { estimateEndpoint, runEndpoint, testSealedUnit } from "@shared/testing";
const url = "https://api.frameflock.com/monid/render";
for (
    const [kind, state, n, fee] of [
        ["url", "complete", 47, 0],
        ["python", "complete", 95, 1],
        ["file", "cancelled", 25, 0],
        ["url", "failed", 0, 0],
        ["python", "over_budget", 1, 1],
        ["url", "over_budget", 0, 0],
        ["file", "complete", 501, 0],
    ] as const
) {
    Deno.test(kind + " " + state + " " + n, async () => {
        const unit = await testSealedUnit("frameflock#render_blender");
        const source: Record<string, string> = kind === "url"
            ? { type: kind, url: "https://sample.invalid/a.blend" }
            : kind === "file"
            ? { type: kind, base64: "QkxFTkRFUg==" }
            : { type: kind, script: "import bpy" };
        const body = { source, speed: "standard", max_credits: 500 };
        assertEquals(
            (await estimateEndpoint(unit, { body })).credits.default,
            500,
        );
        const execute = () =>
            runEndpoint({
                unit,
                input: { body },
                mode: "replay",
                resources: [{
                    resource: "frameflock/workspace",
                    externalId: "test-scope",
                    data: {},
                }],
                fixture: {
                    name: "render",
                    description: "Synthetic render",
                    calls: [
                        {
                            req: { method: "POST", url, body },
                            res: { status: 200, body: { state: "drafting" } },
                        },
                        {
                            req: { method: "GET", url },
                            res: { status: 200, body: { state: "rendering" } },
                        },
                        {
                            req: { method: "GET", url },
                            res: {
                                status: 200,
                                body: {
                                    state,
                                    charged_credits: n,
                                    draft_credits: fee,
                                },
                            },
                        },
                    ],
                },
            });
        if (n > 500) {
            await assertRejects(execute);
            return;
        }
        const result = await execute();
        assertEquals(result.usage.credits.default ?? 0, n);
    });
}

Deno.test("lost submit retries before polling, capped at the same approved amount", async () => {
    const unit = await testSealedUnit("frameflock#render_blender");
    const body = {
        source: { type: "url", url: "https://example.invalid/a.blend" },
        speed: "standard",
        max_credits: 105,
    };
    const result = await runEndpoint({
        unit,
        input: { body },
        mode: "replay",
        resources: [{
            resource: "frameflock/workspace",
            externalId: "test-scope",
            data: {},
        }],
        fixture: {
            name: "retry",
            description: "Response lost after submit",
            calls: [
                {
                    req: { method: "POST", url, body },
                    res: {
                        status: 503,
                        body: { error: "unconfirmed_retry_same_run" },
                    },
                },
                {
                    req: { method: "POST", url, body },
                    res: { status: 200, body: { state: "rendering" } },
                },
                {
                    req: { method: "GET", url },
                    res: {
                        status: 200,
                        body: {
                            state: "complete",
                            draft_credits: 0,
                            charged_credits: 94,
                        },
                    },
                },
            ],
        },
    });
    assertEquals(result.usage.credits.default, 94);
});
const input = {
    body: {
        source: { type: "python", script: "import bpy" },
        speed: "standard",
        max_credits: 500,
    },
};
Deno.test("ensure binds only the calling workspace and rejects a foreign record", async () => {
    const unit = await testSealedUnit("frameflock#render_blender");
    const opts = { unit, input, mode: "replay" as const, scopeKey: "team/A" };
    const ep = await loadEndpoint(opts);
    const seeds = await ep.ensure(input);
    assertEquals(seeds, [{
        resource: "frameflock/workspace",
        externalId: "team%2FA",
        data: {},
    }]);
    const other = await loadEndpoint({
        ...opts,
        resources: seeds,
        scopeKey: "team/B",
    });
    await assertRejects(() => other.ensure(input));
});
for (const pending of [false, true]) {
    Deno.test(
        "stop with " + (pending ? "unknown" : "confirmed") + " usage",
        async () => {
            const unit = await testSealedUnit("frameflock#render_blender");
            const ep = await loadEndpoint({
                unit,
                input,
                mode: "replay",
                resources: [{
                    resource: "frameflock/workspace",
                    externalId: "test-scope",
                    data: {},
                }],
                fixture: {
                    name: "stop",
                    description: "Cancellation test",
                    calls: [
                        {
                            req: { method: "POST", url, body: input.body },
                            res: { status: 200, body: { state: "rendering" } },
                        },
                        {
                            req: { method: "POST", url: url + "/stop" },
                            res: {
                                status: 200,
                                body: pending ? { state: "cancelling" } : {
                                    state: "cancelled",
                                    charged_credits: 26,
                                    draft_credits: 1,
                                },
                            },
                        },
                    ],
                },
            });
            const run = { runId: "the-same-order" };
            const start = await ep.start(input, run);
            if (start.kind !== "RUNNING") {
                throw Error("Expected a running order");
            }
            const stop = await ep.stop(input, start.state, run);
            assertEquals(stop.kind, pending ? "UNRESOLVED" : "COMPLETED");
            if (stop.kind === "COMPLETED") {
                assertEquals(stop.usage.credits.default, 26);
            }
        },
    );
}

Deno.test("retry, poll and stop keep the original key across independent host calls", async () => {
    const keys: (string | null)[] = [];
    const ep = await new Engine({
        scopeKey: "test-scope",
        resources: {
            owned: ({ resource }) =>
                Promise.resolve([{
                    resource,
                    externalId: "test-scope",
                    data: {},
                }]),
        },
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: (_url, init) => {
                keys.push(new Headers(init?.headers).get("Idempotency-Key"));
                if (keys.length === 4) {
                    return Promise.reject(new Error("timeout"));
                }
                return Promise.resolve(
                    Response.json({ state: "rendering" }, {
                        status: keys.length === 1 ? 503 : 200,
                    }),
                );
            },
        }),
    }).load(await testSealedUnit("frameflock#render_blender"));
    const start = await ep.start(input, { runId: "original" });
    if (start.kind !== "RUNNING") throw Error("expected retry");
    const retry = await ep.poll(input, start.state);
    if (retry.kind !== "RUNNING") throw Error("expected retry result");
    const poll = await ep.poll(input, retry.state, { runId: "different" });
    if (poll.kind !== "RUNNING") throw Error("expected progress");
    const stopped = await ep.stop(input, poll.state);
    assertEquals(keys, Array(4).fill("original"));
    assertEquals(stopped.kind, "UNRESOLVED");
    if (stopped.kind === "UNRESOLVED") {
        assertEquals(stopped.state.externalRunId, "original");
    }
});
Deno.test("stop without the workspace preserves the order for reconciliation", async () => {
    const unit = await testSealedUnit("frameflock#render_blender");
    const ep = await loadEndpoint({
        unit,
        input,
        mode: "replay",
        resources: [{
            resource: "frameflock/workspace",
            externalId: "test-scope",
            data: {},
        }],
        fixture: {
            name: "start",
            description: "accepted",
            calls: [{
                req: { method: "POST", url, body: input.body },
                res: { status: 200, body: { state: "rendering" } },
            }],
        },
    });
    const start = await ep.start(input, { runId: "original" });
    if (start.kind !== "RUNNING") throw Error("expected acceptance");
    const missing = await loadEndpoint({
        unit,
        input,
        mode: "replay",
        resources: [],
    });
    const stopped = await missing.stop(input, start.state);
    assertEquals(stopped.kind, "UNRESOLVED");
    if (stopped.kind === "UNRESOLVED") {
        assertEquals(stopped.state.externalRunId, "original");
    }
});
