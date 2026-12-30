import { assert, assertEquals, assertRejects } from "@std/assert";
import { directTransport, Engine } from "@monid/connector-engine";
import type { Json } from "@shared/core";
import type { Logger } from "@shared/logging";
import { testBundle, testSealedUnit } from "@shared/testing";

/**
 * The rules every Linkup endpoint shares: what reaches Linkup, what is
 * refused before it, and which answers bill nothing. Answers are written here
 * and not in fixtures, because a rule is one status or one body away from the
 * next.
 */

const SEARCH = "linkup#search";
const FETCH = "linkup#fetch";
const RESEARCH = "linkup#research";
const TASK_ID = "00000000-0000-4000-8000-000000000000";
const FREE = { credits: {}, evidence: {} };

/** One upstream answer: a status with its raw text, or a lost connection
 *  (the error fetch rejects with, or any one). */
type Answer = { status: number; text: string } | Error | "lost";
const json = (status: number, body: Json): Answer => ({
    status,
    text: JSON.stringify(body),
});

/** The endpoint over canned answers, with what it sent and logged. */
async function harness(id: string, answers: Answer[]) {
    const sent: { method: string; url: string; body: Json | undefined }[] = [];
    const logs: { level: string; message: string; fields: unknown }[] = [];
    const at = (level: string) => (...args: unknown[]) => {
        logs.push({ level, message: String(args[0]), fields: args[1] });
    };
    const logger: Logger = {
        debug: at("debug"),
        info: at("info"),
        warn: at("warn"),
        error: at("error"),
        child: () => logger,
    };
    const engine = new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: (input, init) => {
                sent.push({
                    method: init?.method ?? "GET",
                    url: String(input),
                    body: init?.body === undefined
                        ? undefined
                        : JSON.parse(String(init.body)),
                });
                const answer = answers.shift();
                if (answer === undefined) {
                    throw new Error("the test expected no further call");
                }
                if (answer === "lost") {
                    return Promise.reject(new TypeError("connection reset"));
                }
                if (answer instanceof Error) return Promise.reject(answer);
                return Promise.resolve(
                    new Response(answer.text, { status: answer.status }),
                );
            },
        }),
        sleep: () => Promise.resolve(),
        logger,
    });
    const loaded = await engine.load(await testSealedUnit(id));
    const errors = () => logs.filter((line) => line.level === "error");
    return { loaded, sent, logs, errors };
}

const VALID: Record<string, Record<string, Json>> = {
    [SEARCH]: { q: "x" },
    [FETCH]: { url: "https://example.com" },
    [RESEARCH]: { q: "x" },
};

Deno.test("linkup: the binding defaults are sent", async () => {
    const wire = async (id: string) => {
        const { loaded, sent } = await harness(id, [json(400, {})]);
        await loaded.run({ body: VALID[id] });
        return sent[0].body;
    };
    assertEquals(await wire(SEARCH), {
        q: "x",
        depth: "fast",
        outputType: "searchResults",
    });
    assertEquals(await wire(FETCH), {
        url: "https://example.com",
        mode: "standard",
        renderJs: false,
    });
    assertEquals(await wire(RESEARCH), {
        q: "x",
        outputType: "sourcedAnswer",
        reasoningDepth: "L",
    });
});

Deno.test("linkup: string flags are sent as booleans, nulls are not sent", async () => {
    const search = await harness(SEARCH, [json(200, { results: [] })]);
    await search.loaded.run({
        body: {
            // only flags are converted: a question may read "true"
            q: "true",
            includeImages: "TRUE",
            includeSources: "false",
            structuredOutputSchema: null,
            fromDate: null,
            toDate: null,
        },
    });
    assertEquals(search.sent[0].body, {
        q: "true",
        depth: "fast",
        outputType: "searchResults",
        includeImages: true,
        includeSources: false,
    });

    const fetch = await harness(FETCH, [json(200, { markdown: "" })]);
    const result = await fetch.loaded.run({
        body: { url: "https://example.com", renderJs: "True", schema: null },
    });
    assertEquals(fetch.sent[0].body, {
        url: "https://example.com",
        mode: "standard",
        renderJs: true,
    });
    // held and billed as rendered, without a schema; an empty page bills
    assertEquals(result.usage.evidence, { standard_render_js: 1 });
});

Deno.test("linkup: the combinations Linkup refuses are a free 400 before any call", async () => {
    const tune = {
        rules: [{ action: "buff", pattern: "example.com", value: 2 }],
    };
    const day = "2026-01-01";
    const cases: [string, Record<string, Json>, string][] = [
        [
            SEARCH,
            { tune, includeDomains: ["example.com"] },
            "tune cannot be combined with includeDomains",
        ],
        [
            FETCH,
            { instructions: "Prices in USD" },
            "instructions requires schema",
        ],
        [
            FETCH,
            { instructions: "Prices in USD", schema: null },
            "instructions requires schema",
        ],
        ...[SEARCH, RESEARCH].flatMap((
            id,
        ): [string, Record<string, Json>, string][] => [
            [
                id,
                { outputType: "structured" },
                "outputType 'structured' requires structuredOutputSchema",
            ],
            [
                id,
                { fromDate: day, toDate: day },
                "fromDate must be before toDate",
            ],
            [
                id,
                { fromDate: "2026-01-02", toDate: day },
                "fromDate must be before toDate",
            ],
        ]),
        // a schema given as text that is not an object schema
        ...["not json", "[1]", "null", "{}", '{"type":"array"}'].flatMap((
            text,
        ): [string, Record<string, Json>, string][] => {
            const message = "a schema given as text must be the JSON text " +
                "of an object whose root is of type 'object'";
            return [
                [FETCH, { schema: text }, message],
                [
                    SEARCH,
                    { outputType: "structured", structuredOutputSchema: text },
                    message,
                ],
                [
                    RESEARCH,
                    { outputType: "structured", structuredOutputSchema: text },
                    message,
                ],
            ];
        }),
    ];
    for (const [id, extra, message] of cases) {
        const { loaded, sent } = await harness(id, []);
        const result = await loaded.run({ body: { ...VALID[id], ...extra } });
        const label = `${id} ${JSON.stringify(extra)}`;
        assertEquals(sent.length, 0, label);
        assertEquals(result.httpStatus, 400, label);
        assertEquals(result.output, { code: "INVALID_INPUT", message }, label);
        assertEquals(result.usage, FREE, label);
    }

    // one half of each combination, or a valid whole, reaches Linkup
    const accepted: [string, Record<string, Json>][] = [
        [SEARCH, { tune }],
        [SEARCH, { tune, includeDomains: [] }],
        [SEARCH, { includeDomains: ["example.com"] }],
        [SEARCH, { fromDate: day }],
        [SEARCH, { fromDate: day, toDate: "2026-01-02" }],
        [SEARCH, {
            outputType: "structured",
            structuredOutputSchema: '{"type":"object"}',
        }],
        [FETCH, { schema: { type: "object" }, instructions: "x" }],
        [FETCH, { schema: '{"type":"object"}', instructions: "x" }],
        [RESEARCH, { toDate: day }],
    ];
    for (const [id, extra] of accepted) {
        const { loaded, sent } = await harness(id, [json(400, {})]);
        await loaded.run({ body: { ...VALID[id], ...extra } });
        assertEquals(sent.length, 1, `${id} ${JSON.stringify(extra)}`);
    }
});

Deno.test("linkup: 401, 402, 403 and 429 are a neutral, free 502 and an ERROR log", async () => {
    for (const id of [SEARCH, FETCH, RESEARCH]) {
        for (const status of [401, 402, 403, 429]) {
            const { loaded, errors } = await harness(id, [
                json(status, {
                    error: {
                        code: "INSUFFICIENT_FUNDS_CREDITS",
                        message: "Your organization is out of credits",
                    },
                }),
            ]);
            const result = await loaded.run({ body: VALID[id] });
            const label = `${id} ${status}`;
            assertEquals(result.httpStatus, 502, label);
            assertEquals(result.providerHttpStatus, status, label);
            assertEquals(result.usage, FREE, label);
            assertEquals(result.output, {
                code: "PROVIDER_UNAVAILABLE",
                message: "The provider could not run this call right now. " +
                    "You were not charged; try again later.",
            }, label);
            assertEquals(errors().length, 1, label);
        }
    }
});

Deno.test("linkup: any other error is relayed as Linkup sent it, free", async () => {
    const body = {
        error: { code: "VALIDATION_ERROR", details: [], message: "bad" },
        statusCode: 400,
    };
    for (const id of [SEARCH, FETCH, RESEARCH]) {
        for (const status of [400, 500]) {
            const { loaded } = await harness(id, [json(status, body)]);
            const result = await loaded.run({ body: VALID[id] });
            assertEquals(result.httpStatus, status);
            assertEquals(result.output, body);
            assertEquals(result.usage, FREE);
        }
    }
});

Deno.test("linkup: a 2xx that is not Linkup's answer, or no answer, is a free 502 and an ERROR log", async () => {
    const incomplete = {
        code: "INCOMPLETE_ANSWER",
        message: "The provider's answer did not arrive in full. You were " +
            "not charged; send the request again.",
    };
    const cutOff = '{"results": [{"name": "Exam';
    const cases: [string, Answer][] = [
        ...[SEARCH, FETCH, RESEARCH].flatMap((id): [string, Answer][] => [
            [id, { status: 200, text: cutOff }],
            [id, { status: 200, text: "<html>gateway</html>" }],
            [id, { status: 200, text: "" }],
            [id, json(200, [])],
            [id, "lost"],
        ]),
        // a task that cannot be polled
        [RESEARCH, json(200, { status: "pending" })],
        [RESEARCH, json(200, { id: "", status: "pending" })],
    ];
    for (const [id, answer] of cases) {
        const { loaded, sent, errors } = await harness(id, [answer]);
        const result = await loaded.run({ body: VALID[id] });
        const label = `${id} ${JSON.stringify(answer)}`;
        assertEquals(result.httpStatus, 502, label);
        assertEquals(
            result.providerHttpStatus,
            answer === "lost" ? undefined : 200,
            label,
        );
        assertEquals(result.output, incomplete, label);
        assertEquals(result.usage, FREE, label);
        // never sent twice: Linkup may have charged the first
        assertEquals(sent.length, 1, label);
        assertEquals(errors().length, 1, label);
    }
    // the log carries what sets the price, and not the question
    const { loaded, errors } = await harness(RESEARCH, [json(200, {})]);
    await loaded.run({ body: { q: "x", reasoningDepth: "XL" } });
    assertEquals(errors()[0].fields, {
        url: "https://api.linkup.so/v1/research",
        status: 200,
        price: { outputType: "sourcedAnswer", reasoningDepth: "XL" },
    });
});

Deno.test("linkup#fetch: the log of an unusable answer says whether a schema was charged, and not the schema", async () => {
    const schema = { type: "object", properties: { title: {} } };
    const cases: [Json, boolean][] = [
        [{ schema }, true],
        [{ schema: JSON.stringify(schema) }, true],
        [{ schema: null }, false],
        [{}, false],
    ];
    for (const [extra, hasSchema] of cases) {
        for (const answer of [json(200, []), "lost"] as Answer[]) {
            const { loaded, errors } = await harness(FETCH, [answer]);
            const result = await loaded.run({
                body: { url: "https://example.com", ...extra as object },
            });
            const label = `${JSON.stringify(extra)} ${JSON.stringify(answer)}`;
            assertEquals(result.httpStatus, 502, label);
            assertEquals(result.usage, FREE, label);
            assertEquals(errors().map((log) => log.fields), [{
                url: "https://api.linkup.so/v1/fetch",
                status: answer === "lost" ? 0 : 200,
                ...(answer === "lost"
                    ? {
                        error: {
                            name: "TypeError",
                            message: "connection reset",
                            timedOut: false,
                        },
                    }
                    : {}),
                price: { mode: "standard", renderJs: false, hasSchema },
            }], label);
        }
    }
});

Deno.test("linkup: a lost call or status read logs its cause, and never the key", async () => {
    // the errors Deno's fetch rejects with
    const cases: [Error, Json][] = [
        [new DOMException("The signal has been aborted", "AbortError"), {
            name: "AbortError",
            message: "The signal has been aborted",
            timedOut: true,
        }],
        [
            new TypeError("fetch failed", {
                cause: new Error("client error (Connect): dns error"),
            }),
            {
                name: "TypeError",
                message: "fetch failed: client error (Connect): dns error",
                timedOut: false,
            },
        ],
        [new TypeError('Invalid header value: "Bearer test-key\nx"'), {
            name: "TypeError",
            message: 'Invalid header value: "Bearer [redacted]',
            timedOut: false,
        }],
    ];
    for (const [error, logged] of cases) {
        for (const id of [SEARCH, FETCH, RESEARCH]) {
            const { loaded, errors } = await harness(id, [error]);
            const result = await loaded.run({ body: VALID[id] });
            assertEquals(result.httpStatus, 502, id);
            assertEquals(result.usage, FREE, id);
            assertEquals(
                errors().map((line) => (line.fields as { error: Json }).error),
                [logged],
                id,
            );
        }
        const { loaded, logs } = await harness(RESEARCH, [
            json(200, { id: TASK_ID, status: "pending" }),
            error,
        ]);
        const input = { body: VALID[RESEARCH] };
        const tick = await loaded.start(input);
        assert(tick.kind === "RUNNING");
        const next = await loaded.poll(input, tick.state);
        assertEquals(next.kind, "RUNNING");
        assertEquals(
            logs.filter((line) => line.level === "warn").map((line) =>
                line.fields
            ),
            [{ taskId: TASK_ID, status: 0, error: logged }],
        );
    }
});

Deno.test("linkup#research: 10 s between reads, 30 s after one that failed", async () => {
    const processing = json(200, { id: TASK_ID, status: "processing" });
    const failedReads: Answer[] = [
        "lost",
        ...[408, 425, 429, 500, 503].map((status) => json(status, {})),
    ];
    const { loaded, sent } = await harness(RESEARCH, [
        json(200, { id: TASK_ID, status: "pending" }),
        processing,
        // a status Linkup has not documented is not an end
        json(200, { id: TASK_ID, status: "paused" }),
        // a cut-off read says nothing about the task
        { status: 200, text: '{"id": "0000' },
        ...failedReads,
    ]);
    const input = { body: VALID[RESEARCH] };
    let tick = await loaded.start(input);
    const waits: number[] = [];
    while (tick.kind === "RUNNING" && waits.length < 4 + failedReads.length) {
        waits.push(tick.pollAfterMs);
        assertEquals(tick.state.externalRunId, TASK_ID);
        if (waits.length === 4 + failedReads.length) break;
        tick = await loaded.poll(input, tick.state);
    }
    assertEquals(waits, [
        ...Array(4).fill(10_000),
        ...failedReads.map(() => 30_000),
    ]);
    assertEquals(sent[1], {
        method: "GET",
        url: `https://api.linkup.so/v1/research/${TASK_ID}`,
        body: undefined,
    });
    assertEquals(loaded.doc.timeouts, {
        requestMs: 30_000,
        runMs: 1_800_000,
        pollMs: 10_000,
    });
});

Deno.test("linkup#research: a status read refused for good ends the run free, with an ERROR log", async () => {
    for (const status of [401, 403, 404]) {
        const { loaded, errors } = await harness(RESEARCH, [
            json(200, { id: TASK_ID, status: "pending" }),
            json(status, { error: { message: "Unauthorized action" } }),
        ]);
        const result = await loaded.run({ body: VALID[RESEARCH] });
        assertEquals(result.httpStatus, 502);
        assertEquals(result.providerHttpStatus, status);
        assertEquals(result.usage, FREE);
        assertEquals(
            (result.output as { code: string }).code,
            "PROVIDER_UNAVAILABLE",
        );
        assertEquals(errors().length, 1);
    }
});

Deno.test("linkup#research: a failed task logs the depth Linkup charged", async () => {
    const { loaded, logs } = await harness(RESEARCH, [
        json(200, { id: TASK_ID, status: "pending" }),
        json(200, { id: TASK_ID, status: "failed", error: null }),
    ]);
    const result = await loaded.run({
        body: { q: "x", reasoningDepth: "XL" },
    });
    assertEquals(result.usage, FREE);
    assertEquals(result.output, {
        code: "RESEARCH_FAILED",
        message: "The research task failed.",
    });
    const warned = logs.filter((line) => line.level === "warn");
    assertEquals(warned.map((line) => line.fields), [
        { taskId: TASK_ID, reasoningDepth: "XL" },
    ]);
});

Deno.test("linkup#research: a poll without a task id fails, and calls nothing", async () => {
    const { loaded, sent } = await harness(RESEARCH, [
        json(200, { id: TASK_ID, status: "pending" }),
    ]);
    const input = { body: VALID[RESEARCH] };
    const tick = await loaded.start(input);
    assert(tick.kind === "RUNNING");
    await assertRejects(
        () => loaded.poll(input, { timing: tick.state.timing }),
        Error,
        "FN_CONTRACT",
    );
    assertEquals(sent.length, 1);
});

Deno.test("linkup: three endpoints, one start, Linkup's names and leaves", async () => {
    const bundle = await testBundle();
    const docs = Object.values(bundle.endpoints).filter((doc) =>
        doc.provider === "linkup"
    );
    assertEquals(
        docs.map((doc) => [doc.id, doc.meta.displayName, doc.meta.categories]),
        [
            [FETCH, "Fetch", ["web-extraction"]],
            [RESEARCH, "Research", ["web-search"]],
            [SEARCH, "Search", ["web-search"]],
        ],
    );
    assertEquals(
        new Set(docs.map((doc) => doc.lifecycle?.start?.$fn.key)).size,
        1,
    );
    for (const doc of docs) {
        // the quantities fns read only the request — one fnTable entry
        assertEquals(
            doc.usage.estimate.$fn.key,
            doc.usage.evidence.$fn.key,
            doc.id,
        );
    }
    for (const id of [SEARCH, FETCH]) {
        assertEquals(bundle.endpoints[id].timeouts, {
            requestMs: 90_000,
            runMs: 90_000,
        });
    }
});
