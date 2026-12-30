import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import { directTransport, Engine } from "@monid/connector-engine";

const ID = "clearcote#runs";
const chains = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const chain = (name: string) => loadFixture(`${chains}${name}.json`);
const BODY = {
    task: "Return the main heading of this page and the text of its only link.",
    url: "https://example.com/",
    maxGb: 0.02,
};
const FREE = { credits: {}, evidence: {} };

const replay = async (fixture: string, body: Json = BODY) =>
    await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body },
        mode: "replay",
        fixture: await chain(fixture),
    });

const estimate = async (body: Json) =>
    await estimateEndpoint(await testSealedUnit(ID), { body } as RunInput);

type Run = Record<string, Json>;
/** The last status body of a fixture chain: the ended run. */
const endedRun = async (fixture: string) => {
    const f = await chain(fixture);
    return f.calls[f.calls.length - 1].res.body as Run;
};
/** What the connector keeps of an ended run (see endpoint.ts). */
const projected = (run: Run) => {
    const r = run.result as Run | null;
    return {
        id: run.id,
        status: run.status,
        task: run.task,
        url: run.url,
        createdAt: run.createdAt,
        startedAt: run.startedAt,
        endedAt: run.endedAt,
        endReason: (run.session as Run).endReason,
        result: r === null ? null : {
            status: r.status,
            detail: r.detail,
            url: r.url,
            title: r.title,
            output: r.output,
            outputError: r.outputError,
            markdown: r.markdown,
            steps: r.steps,
            elapsedMs: r.elapsedMs,
        },
        costEur: run.costEur,
    };
};
/** costEur.total in micro-euros, claimed and counted alike. */
const billed = (total: number) => ({
    credits: { default: Math.round(total * 1_000_000) },
    evidence: { CREDIT: Math.round(total * 1_000_000) },
});

Deno.test("clearcote#runs wire: the validated input is the body, untouched", async () => {
    let sent: unknown;
    const engine = new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: (_input, init) => {
                sent = JSON.parse(String(init?.body));
                return Promise.resolve(
                    new Response(JSON.stringify({ error: "stop here" }), {
                        status: 400,
                    }),
                );
            },
        }),
    });
    const body = {
        ...BODY,
        schema: { type: "object", properties: { h: { type: "string" } } },
        maxSteps: 10,
        country: "gb",
        platform: "macos",
    };
    const loaded = await engine.load(await testSealedUnit(ID));
    await loaded.run({ body });
    assertEquals(sent, body);
});

Deno.test("clearcote#runs succeeded: polls past a 503 lookup, settles on costEur.total", async () => {
    const result = await replay("synthetic-run-succeeded");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(
        result.output,
        projected(await endedRun("synthetic-run-succeeded")),
    );
    assertEquals(result.usage, billed(0.000248));
});

Deno.test("clearcote#runs inputs: tabs, line breaks and any schema keyword pass", async () => {
    await estimate({
        ...BODY,
        task: "First line\r\n\tsecond line, \u00e9\u4e2d",
        schema: { type: "array", items: { type: "string" }, minItems: 1 },
    });
});

Deno.test("clearcote#runs lookup: every 5xx and 429 keeps polling, a 404 ends the run", async () => {
    const base = await chain("synthetic-run-succeeded");
    const at = base.calls.findIndex((c) => c.res.status === 503);
    assert(at > 0);
    for (const status of [429, 500, 501, 507, 599]) {
        const fixture = structuredClone(base);
        fixture.calls[at].res.status = status;
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { body: BODY },
            mode: "replay",
            fixture,
        });
        assertEquals(result.httpStatus, 200, String(status));
        assertEquals(result.usage, billed(0.000248), String(status));
    }
    assertEquals((await replay("run-not-found")).httpStatus, 404);
});

Deno.test("clearcote#runs failed but billed (recorded): a 200 the caller reads", async () => {
    const result = await replay("run-failed-billed");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    const run = await endedRun("run-failed-billed");
    assertEquals(result.output, projected(run));
    assertEquals((result.output as Run).status, "failed");
    assertEquals(result.usage, billed(0.00013));
});

Deno.test("clearcote#runs budget (recorded): every step it paid for comes back", async () => {
    const result = await replay("run-budget-billed", {
        ...BODY,
        task: "Click the link on this page and tell me the title of the " +
            "page it opens.",
        maxSteps: 5,
    });
    assertEquals(result.httpStatus, 200);
    const out = result.output as Run;
    assertEquals((out.result as Run).status, "budget");
    assertEquals(((out.result as Run).steps as Json[]).length, 5);
    assertEquals(result.usage, billed(0.002317));
});

Deno.test("clearcote#runs expired in the queue: 504, not billed", async () => {
    const result = await replay("synthetic-run-expired");
    assertEquals(result.httpStatus, 504);
    assertEquals(result.providerHttpStatus, 200);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, FREE);
    const out = result.output as Run;
    assertEquals(out.code, "EXPIRED");
    assert(String(out.message).includes("not billed"));
});

Deno.test("clearcote#runs browser never started: 502, not billed, endReason in the message", async () => {
    const result = await replay("synthetic-run-not-started");
    assertEquals(result.httpStatus, 502);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, FREE);
    const out = result.output as Run;
    assertEquals(out.code, "FAILED");
    assert(String(out.message).includes("launch_failed"));
});

Deno.test("clearcote#runs refusals are relayed, free", async () => {
    for (
        const [fixture, status] of [
            ["invalid-schema", 400],
            ["invalid-key", 401],
            ["synthetic-no-capacity", 503],
            ["run-not-found", 404],
        ] as const
    ) {
        const result = await replay(fixture);
        assertEquals(result.httpStatus, status, fixture);
        assertEquals(result.isProviderError, true, fixture);
        assertEquals(result.usage, FREE, fixture);
    }
});

Deno.test("clearcote#runs estimate: maxGb at EUR 1/GB plus EUR 0.0005 a step", async () => {
    // 0.02 GB = 20,000 micro-euros, 40 default steps = 20,000
    assertEquals(await estimate(BODY), {
        credits: { default: 40_000 },
        evidence: { CREDIT: 40_000 },
    });
    assertEquals(await estimate({ ...BODY, maxGb: 0.5, maxSteps: 100 }), {
        credits: { default: 550_000 },
        evidence: { CREDIT: 550_000 },
    });
});

Deno.test("clearcote#runs gates: task and maxGb required; gateway-unsafe fields refused", async () => {
    for (
        const body of [
            { url: BODY.url, maxGb: 0.02 },
            { task: BODY.task, url: BODY.url },
            { ...BODY, maxGb: 2 },
            { ...BODY, maxSteps: 101 },
            { ...BODY, timeoutSec: 3600 },
            { ...BODY, url: "example.com" },
            { ...BODY, task: "Read\u0001 this" },
            { ...BODY, schema: { type: "string" } },
            { ...BODY, schema: { properties: {} } },
            { ...BODY, profile: "someone-elses" },
            { ...BODY, secrets: { password: "x" } },
            { ...BODY, proxy: { server: "http://1.2.3.4:8080" } },
            { ...BODY, handoff: true },
            { ...BODY, keepAlive: true },
            { ...BODY, record: true },
        ]
    ) {
        await assertRejects(
            () => estimate(body as Json),
            Error,
            "INVALID_INPUT",
        );
    }
});

Deno.test({
    name: "clearcote#runs live (gated on CLEARCOTE_API_KEY)",
    ignore: liveSkip("clearcote"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: {
                body: { ...BODY, maxSteps: 5 },
            },
            mode: "live",
        });
        // An ended run that cost something is a 200, whatever the agent
        // concluded; its status says which.
        assertEquals(result.httpStatus, 200);
        const out = result.output as Run;
        assert(out.status === "succeeded" || out.status === "failed");
        assertEquals(typeof (out.result as Run).status, "string");
        // shape, not amounts: a run that cost nothing may leave these out
        for (
            const n of [
                ...Object.values(result.usage.credits),
                ...Object.values(result.usage.evidence),
            ]
        ) assertEquals(typeof n, "number");
    },
});
