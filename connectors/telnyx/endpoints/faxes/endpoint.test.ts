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
    assertInputAccepted,
    estimateEndpoint,
    type Fixture,
    liveSkip,
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";
import { TELNYX_FAX_KEYS } from "./schema/inputs.ts";

const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const ID = "telnyx#faxes";
const FAX_URL = "https://api.telnyx.com/v2/faxes/" +
    "11111111-2222-4333-8444-555555555555";
const PAGE = 0.007;
const MINUTE = 0.005;
const PARAMS = {
    apiKey: "test-key",
    faxConnectionId: "1234567890123456789",
    faxFrom: "+13125550123",
};
const INPUT = {
    body: {
        to: "+12125550142",
        media_url:
            "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf",
    },
};
type Row = Record<string, Json>;

const load = (name = "faxes") => loadFixture(`${FIXTURES}${name}.json`);

async function replay(fixture: Fixture) {
    return await runEndpoint({
        unit: await testSealedUnit(ID),
        input: INPUT,
        mode: "replay",
        fixture,
    });
}

/** The body of a fixture call, to edit in place. */
const body = (fixture: Fixture, call: number) =>
    fixture.calls[call].res.body as { data: Row };
const rows = (fixture: Fixture, call: number) =>
    fixture.calls[call].res.body as { data: Row[] };

/** An engine whose answers come from `answer`, recording what was sent. */
async function drive(
    answer: (call: number, url: string) => Promise<Response>,
) {
    const sent: {
        method: string;
        url: string;
        auth: string | null;
        body?: Json;
    }[] = [];
    const naps: number[] = [];
    const engine = new Engine({
        transport: directTransport({
            params: () => Promise.resolve(PARAMS),
            fetch: (input, init) => {
                sent.push({
                    method: init?.method ?? "GET",
                    url: String(input),
                    auth: new Headers(init?.headers).get("authorization"),
                    ...(typeof init?.body === "string"
                        ? { body: JSON.parse(init.body) }
                        : {}),
                });
                return answer(sent.length - 1, String(input));
            },
        }),
        sleep: (ms) => {
            naps.push(ms);
            return Promise.resolve();
        },
    });
    return { loaded: await engine.load(await testSealedUnit(ID)), sent, naps };
}

const json = (value: Json, status = 200) =>
    Promise.resolve(Response.json(value, { status }));

Deno.test("telnyx#faxes: compiled wire form, async lifecycle, page and call lines", async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(unit.doc.request.url, "https://api.telnyx.com/v2/faxes");
    assertEquals(unit.doc.request.method, "POST");
    assert(unit.doc.lifecycle?.start);
    assert(unit.doc.lifecycle?.poll);
    assert(unit.doc.lifecycle?.stop);
    assert(unit.doc.usage.consolidate);
    const model = unit.doc.usage.model;
    assert(model.kind === "COMPOSITE");
    const { pages, call } = model.components;
    assert(pages.kind === "PER_UNIT" && call.kind === "PER_UNIT");
    assertEquals([pages.unit, pages.every, pages.consumes.amount], [
        "PAGE",
        1,
        PAGE,
    ]);
    assertEquals([call.unit, call.every, call.consumes.amount], [
        "SECOND",
        60,
        MINUTE,
    ]);
    assertEquals(unit.doc.input.schema.body?.additionalProperties, false);
    assertEquals(unit.doc.input.schema.body?.required, ["to", "media_url"]);
});

Deno.test("telnyx#faxes: only fax asks for a sender, the other Telnyx endpoints keep the one-key credentials", async () => {
    const bundle = await testBundle();
    const fields = (id: string) =>
        Object.keys(
            bundle.endpoints[id].auth.credentials.properties as Row,
        );
    assertEquals(fields(ID), [...TELNYX_FAX_KEYS]);
    assertEquals(fields("telnyx#ai/openai/embeddings"), ["apiKey"]);
});

Deno.test("telnyx#faxes happy (recorded 2026-12-30): delivered, settled on the two detail records", async () => {
    const fixture = await load();
    const result = await replay(fixture);
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: PAGE + MINUTE },
        evidence: { pages: 1, call: 23 },
    });
    const {
        connection_id: _id,
        webhook_url: _url,
        webhook_failover_url: _failover,
        ...rest
    } = body(fixture, 3).data;
    assertEquals(result.output, rest);
    assertEquals(rest.page_count, 1);
});

Deno.test("telnyx#faxes: the sender goes on the submit alone, the key on every call", async () => {
    const fixture = await load();
    const { loaded, sent } = await drive((call) =>
        json(fixture.calls[call].res.body, fixture.calls[call].res.status)
    );
    const result = await loaded.run({
        body: { ...INPUT.body, quality: "normal" },
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(sent[0].body, {
        ...INPUT.body,
        quality: "normal",
        connection_id: PARAMS.faxConnectionId,
        from: PARAMS.faxFrom,
    });
    assertEquals(sent.map((c) => c.method), [
        "POST",
        "GET",
        "GET",
        "GET",
        "GET",
        "GET",
    ]);
    for (const call of sent) assertEquals(call.auth, "Bearer test-key");
    for (const call of sent.slice(1)) assertEquals(call.body, undefined);
});

Deno.test("telnyx#faxes: a missing sender fails before the wire", async () => {
    let calls = 0;
    const engine = new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: () => {
                calls++;
                return json({});
            },
        }),
    });
    const loaded = await engine.load(await testSealedUnit(ID));
    const error = await assertRejects(() => loaded.run(INPUT), EngineError);
    assertEquals(error.code, EngineErrorCode.MISSING_CREDENTIAL);
    assertEquals(calls, 0);
});

Deno.test("telnyx#faxes: a dearer destination settles at the recorded cost, not the list rate", async () => {
    const fixture = await load();
    rows(fixture, 5).data[0].cost = "0.07";
    const result = await replay(fixture);
    assertEquals(result.usage.credits, { default: PAGE + 0.07 });
    assertEquals(result.usage.evidence, { pages: 1, call: 23 });
});

Deno.test("telnyx#faxes: two call records for one fax are both counted", async () => {
    const fixture = await load();
    const list = rows(fixture, 5).data;
    list.push({ ...list[0] });
    const result = await replay(fixture);
    assertEquals(result.usage.credits, { default: PAGE + 2 * MINUTE });
});

Deno.test("telnyx#faxes: waits for late cost records, 15 s apart", async () => {
    const fixture = await load();
    const [, , , delivered, pages, minutes] = fixture.calls;
    const none = { data: [] };
    const answers: Json[] = [
        fixture.calls[0].res.body,
        delivered.res.body,
        none,
        delivered.res.body,
        pages.res.body,
        none,
        delivered.res.body,
        pages.res.body,
        minutes.res.body,
    ];
    const { loaded, naps } = await drive((call) => json(answers[call]));
    const result = await loaded.run(INPUT);
    assertEquals(result.usage.credits, { default: PAGE + MINUTE });
    assertEquals(naps, [5_000, 15_000, 15_000]);
});

for (
    const [name, record] of [
        ["never appear", { data: [] }],
        ["carry no cost", { data: [{ telnyx_session_id: "s" }] }],
        ["are not in dollars", {
            data: [{
                telnyx_session_id: "s",
                cost: "0.007",
                currency: "EUR",
            }],
        }],
    ] as [string, Json][]
) {
    Deno.test(`telnyx#faxes: cost records that ${name} settle at list rates after 20 reads`, async () => {
        const fixture = await load();
        const final = body(fixture, 3);
        final.data.page_count = 3;
        final.data.call_duration = 61;
        let reads = 0;
        const { loaded } = await drive((_call, url) => {
            if (url.includes("/detail_records")) {
                reads++;
                return json(record);
            }
            return json(
                url === FAX_URL ? final : fixture.calls[0].res.body,
            );
        });
        const result = await loaded.run(INPUT);
        assertEquals(result.httpStatus, 200);
        assertEquals(result.usage, {
            // 61 s is two minutes
            credits: { default: 3 * PAGE + 2 * MINUTE },
            evidence: { pages: 3, call: 61 },
        });
        assertEquals(reads, 20);
    });
}

for (const field of ["page_count", "call_duration"]) {
    Deno.test(`telnyx#faxes: delivered without ${field} fails, never settles at zero`, async () => {
        const fixture = await load();
        delete body(fixture, 3).data[field];
        await assertRejects(() => replay(fixture), EngineError);
        body(fixture, 3).data[field] = 0;
        await assertRejects(() => replay(fixture), EngineError);
    });
}

Deno.test("telnyx#faxes: a fax that fails is an error with the reason and zero usage", async () => {
    const result = await replay(await load("synthetic-faxes-failed"));
    assertEquals(result.httpStatus, 500);
    assertEquals(result.providerHttpStatus, 200);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(
        (result.output as Row).message,
        "Fax not delivered: user_busy",
    );
});

Deno.test("telnyx#faxes: failed with no reason still reads as a sentence", async () => {
    const fixture = await load("synthetic-faxes-failed");
    body(fixture, 2).data.failure_reason = null;
    assertEquals(
        ((await replay(fixture)).output as Row).message,
        "Fax not delivered: no reason given",
    );
});

Deno.test("telnyx#faxes: a rejected submit and a 401 relay the service's message at zero usage", async () => {
    const unauthorized = (await load("unauthorized")).calls[0].res;
    for (
        const [status, answer, message] of [
            [
                401,
                unauthorized.body,
                "The API key looks malformed. Check that you copied it correctly.",
            ],
            [422, { errors: [{ title: "Invalid 'to'" }] }, "Invalid 'to'"],
        ] as [number, Json, string][]
    ) {
        const { loaded, sent } = await drive(() => json(answer, status));
        const result = await loaded.run(INPUT);
        assertEquals(result.httpStatus, status);
        assertEquals(result.usage, { credits: {}, evidence: {} });
        assertEquals((result.output as Row).message, message);
        assertEquals(sent.length, 1);
    }
});

Deno.test("telnyx#faxes: a submit with no usable answer settles 502 once, never resubmits", async () => {
    const cases: [() => Promise<Response>, number | undefined][] = [
        [() => Promise.reject(new TypeError("connection reset")), undefined],
        [() => json({ data: {} }, 202), 202],
    ];
    for (const [answer, providerStatus] of cases) {
        const { loaded, sent } = await drive(answer);
        const result = await loaded.run(INPUT);
        assertEquals(sent.length, 1);
        assertEquals(result.httpStatus, 502);
        assertEquals(result.providerHttpStatus, providerStatus);
        assertEquals(result.usage, { credits: {}, evidence: {} });
    }
});

Deno.test("telnyx#faxes: failed status reads keep the fax, backing off 15 s", async () => {
    const fixture = await load();
    const [submit, , , delivered, pages, minutes] = fixture.calls.map((c) =>
        c.res.body
    );
    const { loaded, sent, naps } = await drive((call) => {
        if (call === 1) return Promise.reject(new TypeError("reset"));
        if (call === 2) return json({}, 429);
        if (call === 3) return json({}, 502);
        return json([submit, 0, 0, 0, delivered, pages, minutes][call]);
    });
    const result = await loaded.run(INPUT);
    assertEquals(result.httpStatus, 200);
    assertEquals(sent.filter((c) => c.method === "POST").length, 1);
    assertEquals(naps, [5_000, 15_000, 15_000, 15_000]);
});

Deno.test("telnyx#faxes: an unknown fax id settles as a 404", async () => {
    const fixture = await load();
    const { loaded } = await drive((call) =>
        call === 0
            ? json(fixture.calls[0].res.body, 202)
            : json({ errors: [{ title: "Resource not found" }] }, 404)
    );
    const result = await loaded.run(INPUT);
    assertEquals(result.httpStatus, 404);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

/** Start, then stop, with the status every read answers after the cancel. */
async function stopAfterStart(status: string) {
    const fixture = await load();
    const run = await drive((call) => {
        if (call === 0) return json(fixture.calls[0].res.body, 202);
        if (call === 1) return json({ data: { result: "ok" } }, 202);
        const fax = structuredClone(body(fixture, 3));
        fax.data.status = status;
        return json(fax);
    });
    const started = await run.loaded.start(INPUT);
    assert(started.kind === "RUNNING");
    return {
        ...run,
        stopped: await run.loaded.stop(INPUT, started.state),
    };
}

Deno.test("telnyx#faxes stop: cancels, and a canceled fax bills nothing", async () => {
    const { stopped, sent } = await stopAfterStart("failed");
    assertEquals(sent.slice(1).map((c) => `${c.method} ${c.url}`), [
        `POST ${FAX_URL}/actions/cancel`,
        `GET ${FAX_URL}`,
    ]);
    // the cancel carries no sender
    assertEquals(sent[1].body, undefined);
    assert(stopped.kind === "COMPLETED");
    assertEquals(stopped.httpStatus, 500);
    assertEquals(stopped.usage, { credits: {}, evidence: {} });
});

Deno.test("telnyx#faxes stop: a fax delivered before the cancel landed bills at list rates", async () => {
    const { stopped } = await stopAfterStart("delivered");
    assert(stopped.kind === "COMPLETED");
    assertEquals(stopped.httpStatus, 200);
    assertEquals(stopped.usage, {
        credits: { default: PAGE + MINUTE },
        evidence: { pages: 1, call: 23 },
    });
});

Deno.test("telnyx#faxes stop: still sending after 10 reads is unresolved", async () => {
    const { stopped, sent } = await stopAfterStart("sending");
    assertEquals(stopped.kind, "UNRESOLVED");
    assertEquals(sent.length, 12);
});

Deno.test("telnyx#faxes estimate: opens at 10 pages and 10 minutes, grows with the clock, stops at 350 pages", async () => {
    const unit = await testSealedUnit(ID);
    assertEquals((await estimateEndpoint(unit, INPUT)).evidence, {
        pages: 10,
        call: 600,
    });
    assertEquals(unit.doc.usage.updateEstimateEveryMs, 60_000);
    const { loaded } = await drive(() => json({}));
    const at = (elapsedMs: number) =>
        loaded.estimate(INPUT, elapsedMs).evidence;
    assertEquals(at(60_000), { pages: 10, call: 600 });
    assertEquals(at(900_000), { pages: 150, call: 900 });
    assertEquals(at(10_800_000), { pages: 350, call: 10_800 });
});

Deno.test("telnyx#faxes: the schema gate, with passing near-twins", async () => {
    const unit = await testSealedUnit(ID);
    const good: Row[] = [
        {},
        { to: "+14165550123" },
        { to: "+18005550123" },
        { to: "+19075550123" },
        { media_url: "http://example.com/a.docx" },
        { quality: "ultra_dark" },
    ];
    const bad: Row[] = [
        { to: "12125550142" },
        { to: "+1212555014" },
        { to: "+442071838750" },
        { to: "+18765550123" },
        { to: "+17875550123" },
        { to: "+19005550123" },
        { to: "sip:fax@example.com" },
        { media_url: "ftp://example.com/a.pdf" },
        { media_url: "a.pdf" },
        { quality: "best" },
        { from: "+13125550123" },
        { connection_id: "1" },
        { from_display_name: "Bank" },
        { webhook_url: "https://example.com" },
    ];
    for (const change of good) {
        await assertInputAccepted({
            unit,
            input: { body: { ...INPUT.body, ...change } },
            mode: "replay",
            fixture: await load(),
        });
    }
    for (const change of bad) {
        const error = await assertRejects(
            () =>
                runEndpoint({
                    unit,
                    input: { body: { ...INPUT.body, ...change } },
                    mode: "replay",
                }),
            EngineError,
            undefined,
            JSON.stringify(change),
        );
        assertEquals(error.code, EngineErrorCode.INVALID_INPUT);
    }
});

// Sends a real fax: needs FAX_LIVE_TO, a fax number you may send to.
Deno.test({
    name: "live: telnyx#faxes",
    ignore: liveSkip("telnyx", TELNYX_FAX_KEYS) ||
        Deno.env.get("FAX_LIVE_TO") === undefined,
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: {
                body: { ...INPUT.body, to: Deno.env.get("FAX_LIVE_TO")! },
            },
            mode: "live",
        });
        assertEquals(result.httpStatus, 200);
        assertEquals(result.usage.evidence.pages, 1);
    },
});
