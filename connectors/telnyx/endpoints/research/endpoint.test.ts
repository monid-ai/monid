import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    directTransport,
    Engine,
    EngineError,
    EngineErrorCode,
} from "@monid/connector-engine";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";

const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const ID = "telnyx#web_search/research";
const RATES = {
    lite: 0.012,
    standard: 0.05,
    deep: 0.10,
} as const;
const INPUT = {
    body: {
        query: "What is the difference between SIP trunking and PSTN?",
        research_effort: "lite",
        max_sources: 3,
    },
};

async function replay(name: string, input: { body: Json } = INPUT) {
    return await runEndpoint({
        unit: await testSealedUnit(ID),
        input,
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}${name}.json`),
    });
}

Deno.test("telnyx#web_search/research: compiled wire form, async lifecycle, one rate line per effort", async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(
        unit.doc.request.url,
        "https://api.telnyx.com/v2/web_search/research",
    );
    assertEquals(unit.doc.request.method, "POST");
    assert(unit.doc.lifecycle?.start, "submits through lifecycle.start");
    assert(unit.doc.lifecycle?.poll, "polls through lifecycle.poll");
    // Telnyx exposes no cancel; we do not advertise one
    assertEquals(unit.doc.lifecycle?.stop, undefined);
    assertEquals(unit.doc.timeouts.pollMs, 5_000);
    assertEquals(unit.doc.usage.consolidate, undefined);

    const model = unit.doc.usage.model;
    assert(model.kind === "COMPOSITE");
    for (const effort of ["lite", "standard", "deep"] as const) {
        const line = model.components[effort];
        assert(line.kind === "PER_UNIT", effort);
        assertEquals(line.unit, "RESULT");
        assertEquals(line.consumes, {
            credit: "default",
            amount: RATES[effort],
        });
    }
    assertEquals(Object.keys(model.components).sort(), [
        "deep",
        "lite",
        "standard",
    ]);

    // `background` is the connector's flag, and the price selector is
    // the caller's to state
    const body = unit.doc.input.schema.body as {
        properties: Record<string, unknown>;
        required: string[];
        additionalProperties: boolean;
    };
    assertEquals(body.additionalProperties, false);
    assertEquals(body.required, ["query", "research_effort"]);
    assert(!("background" in body.properties));
});

Deno.test("telnyx#web_search/research: the sync Telnyx endpoints carry no lifecycle", async () => {
    const bundle = await testBundle();
    const sync = [
        "telnyx#web_search",
        "telnyx#web_search/contents",
        "telnyx#ai/openai/embeddings",
        "telnyx#text-to-speech/speech",
    ];
    for (const id of sync) {
        assertEquals(bundle.endpoints[id].lifecycle, undefined, id);
    }
});

for (const effort of ["lite", "standard", "deep"] as const) {
    Deno.test(`telnyx#web_search/research estimate: ${effort} holds one ${effort} answer`, async () => {
        const usage = await estimateEndpoint(await testSealedUnit(ID), {
            body: { query: "x", research_effort: effort },
        });
        assertEquals(usage, {
            credits: { default: RATES[effort] },
            evidence: { [effort]: 1 },
        });
    });
}

Deno.test("telnyx#web_search/research happy (recorded 2026-12-08): background submit, running, completed, one lite answer billed", async () => {
    const fixture = await loadFixture(`${FIXTURES}research.json`);
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: INPUT,
        mode: "replay",
        fixture,
    });

    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: RATES.lite },
        evidence: { lite: 1 },
    });
    // the output IS the completed task's `data` payload, unwrapped
    const done = fixture.calls[2].res.body as Record<string, unknown>;
    assertEquals(result.output, done.data);
    const output = result.output as {
        status: string;
        answer: string;
        citations: { url: string }[];
        error: null;
    };
    assertEquals(output.status, "completed");
    assertEquals(output.error, null);
    assert(output.answer.includes("[[1,"), "answer carries [[n]] markers");
    assert(output.citations.length > 0);
});

Deno.test("telnyx#web_search/research: the submit always sends background: true with the caller's fields", async () => {
    const sent: { method: string; url: string; body?: Json }[] = [];
    const fixture = await loadFixture(`${FIXTURES}research.json`);
    let index = 0;
    const engine = new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: (input, init) => {
                sent.push({
                    method: init?.method ?? "GET",
                    url: String(input),
                    ...(typeof init?.body === "string"
                        ? { body: JSON.parse(init.body) }
                        : {}),
                });
                const res = fixture.calls[index++].res;
                return Promise.resolve(
                    new Response(JSON.stringify(res.body), {
                        status: res.status,
                        headers: { "content-type": "application/json" },
                    }),
                );
            },
        }),
        sleep: () => Promise.resolve(),
    });
    const loaded = await engine.load(await testSealedUnit(ID));
    const result = await loaded.run(INPUT);
    assertEquals(result.httpStatus, 200);
    assertEquals(sent[0].method, "POST");
    assertEquals(sent[0].body, { ...INPUT.body, background: true });
    // every later call reads the task the submit returned
    const taskUrl = "https://api.telnyx.com/v2/web_search/research/" +
        "89ecb386-de5c-4f11-a0b8-9e8310badc04";
    assertEquals(sent.slice(1).map((c) => `${c.method} ${c.url}`), [
        `GET ${taskUrl}`,
        `GET ${taskUrl}`,
    ]);
});

Deno.test("telnyx#web_search/research: a standard request bills the standard line", async () => {
    const result = await replay("research", {
        body: { query: "x", research_effort: "standard" },
    });
    assertEquals(result.usage, {
        credits: { default: RATES.standard },
        evidence: { standard: 1 },
    });
});

Deno.test("telnyx#web_search/research transient status reads keep the run alive", async () => {
    const result = await replay("synthetic-research-transient-status");
    // a 429 then a 502 on OUR status read must not settle the run: the
    // task keeps running upstream and will bill
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: RATES.lite },
        evidence: { lite: 1 },
    });
});

Deno.test("telnyx#web_search/research: a 408 or 425 status read keeps the run alive", async () => {
    const fixture = await loadFixture(
        `${FIXTURES}synthetic-research-transient-status.json`,
    );
    fixture.calls[1].res.status = 408;
    fixture.calls[2].res.status = 425;
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: INPUT,
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage.evidence, { lite: 1 });
});

Deno.test("telnyx#web_search/research: a submit with no usable answer settles 502 once, never resubmits", async () => {
    const unit = await testSealedUnit(ID);
    const cases: [() => Promise<Response>, number | undefined][] = [
        [() => Promise.reject(new TypeError("connection reset")), undefined],
        [() => Promise.resolve(Response.json({ data: {} })), 200],
    ];
    for (const [answer, providerStatus] of cases) {
        let calls = 0;
        const engine = new Engine({
            transport: directTransport({
                params: () => Promise.resolve({ apiKey: "test-key" }),
                fetch: () => {
                    calls++;
                    return answer();
                },
            }),
            sleep: () => Promise.resolve(),
        });
        const result = await (await engine.load(unit)).run(INPUT);

        assertEquals(calls, 1);
        assertEquals(result.httpStatus, 502);
        assertEquals(result.providerHttpStatus, providerStatus);
        assertEquals(result.usage, { credits: {}, evidence: {} });
        assertEquals(
            (result.output as { message: string }).message,
            "Telnyx did not return a research task",
        );
    }
});

Deno.test("telnyx#web_search/research: a status read lost in transit keeps the task, never resubmits", async () => {
    const fixture = await loadFixture(`${FIXTURES}research.json`);
    const sent: string[] = [];
    const naps: number[] = [];
    let answered = 0;
    const engine = new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: (_input, init) => {
                sent.push(init?.method ?? "GET");
                // the first status read: the connection drops, no answer
                if (sent.length === 2) {
                    return Promise.reject(new TypeError("connection reset"));
                }
                const res = fixture.calls[answered++].res;
                return Promise.resolve(
                    new Response(JSON.stringify(res.body), {
                        status: res.status,
                        headers: { "content-type": "application/json" },
                    }),
                );
            },
        }),
        sleep: (ms) => {
            naps.push(ms);
            return Promise.resolve();
        },
    });
    const loaded = await engine.load(await testSealedUnit(ID));
    const result = await loaded.run(INPUT);

    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, {
        credits: { default: RATES.lite },
        evidence: { lite: 1 },
    });
    // one submit, then reads only; the lost read backs off 15 s
    assertEquals(sent, ["POST", "GET", "GET", "GET"]);
    assertEquals(naps, [5_000, 15_000, 5_000]);
});

Deno.test("telnyx#web_search/research: a fault that a retry cannot fix still ends the run", async () => {
    const fixture = await loadFixture(`${FIXTURES}research.json`);
    let calls = 0;
    const engine = new Engine({
        transport: directTransport({
            params: () =>
                ++calls === 1
                    ? Promise.resolve({ apiKey: "test-key" })
                    : Promise.reject(
                        new EngineError(
                            EngineErrorCode.MISSING_CREDENTIAL,
                            "the key is gone",
                        ),
                    ),
            fetch: () =>
                Promise.resolve(
                    new Response(JSON.stringify(fixture.calls[0].res.body), {
                        status: fixture.calls[0].res.status,
                        headers: { "content-type": "application/json" },
                    }),
                ),
        }),
        sleep: () => Promise.resolve(),
    });
    const loaded = await engine.load(await testSealedUnit(ID));
    const error = await assertRejects(() => loaded.run(INPUT), EngineError);
    assertEquals(error.code, EngineErrorCode.MISSING_CREDENTIAL);
    assertEquals(calls, 2);
});

Deno.test("telnyx#web_search/research failed task: synthesized 500, reason kept, zero usage", async () => {
    const result = await replay("synthetic-research-failed");
    // OURS synthesized; THEIRS is the real 200 the status read answered
    assertEquals(result.httpStatus, 500);
    assertEquals(result.providerHttpStatus, 200);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    // the provider fromError reads the synthesized `{error: {message}}`
    assertEquals(
        (result.output as { message: string }).message,
        "Provider request failed",
    );
});

Deno.test("telnyx#web_search/research completed without an answer: synthesized 502, zero usage", async () => {
    const result = await replay("synthetic-research-no-answer");
    assertEquals(result.httpStatus, 502);
    assertEquals(result.providerHttpStatus, 200);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(
        (result.output as { message: string }).message,
        "Telnyx research task completed without an answer",
    );
});

Deno.test("telnyx#web_search/research expired task id: the 404 settles, zero usage", async () => {
    const result = await replay("synthetic-research-task-expired");
    assertEquals(result.httpStatus, 404);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(
        (result.output as { message: string }).message,
        "Task not found",
    );
});

Deno.test("telnyx#web_search/research 401 on submit (recorded): no task, no poll, zero usage", async () => {
    // the shared chain holds ONE call: a poll attempt would fail the replay
    const result = await replay("unauthorized");
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(
        (result.output as { message: string }).message,
        "The API key looks malformed. Check that you copied it correctly.",
    );
});

Deno.test("telnyx#web_search/research: schema bounds are enforced before the wire", async () => {
    const unit = await testSealedUnit(ID);
    const bad: Record<string, Json>[] = [
        { research_effort: "lite" },
        { query: "", research_effort: "lite" },
        { query: "x".repeat(2001), research_effort: "lite" },
        // the price selector is required: no guessing at the default
        { query: "x" },
        { query: "x", research_effort: "exhaustive" },
        { query: "x", research_effort: "lite", max_sources: 0 },
        { query: "x", research_effort: "lite", max_sources: 51 },
        // the connector owns background mode
        { query: "x", research_effort: "lite", background: false },
        { query: "x", research_effort: "lite", maxSources: 3 },
    ];
    for (const body of bad) {
        // no fixture: any upstream call fails the test
        await assertRejects(
            () => runEndpoint({ unit, input: { body }, mode: "replay" }),
            Error,
            "INVALID_INPUT",
            JSON.stringify(body),
        );
    }
    // passing near-twins: the documented edges are accepted
    const good: Record<string, Json>[] = [
        { query: "x".repeat(2000), research_effort: "deep" },
        { query: "x", research_effort: "standard", max_sources: 1 },
        { query: "x", research_effort: "lite", max_sources: 50 },
    ];
    for (const body of good) {
        await estimateEndpoint(unit, { body });
    }
});

Deno.test({
    name: "telnyx#web_search/research live (gated on TELNYX_API_KEY)",
    ignore: liveSkip("telnyx"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: {
                body: {
                    query: "What is SIP trunking?",
                    research_effort: "lite",
                    max_sources: 2,
                },
            },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        const output = result.output as { answer?: string };
        assert(typeof output.answer === "string" && output.answer !== "");
    },
});
