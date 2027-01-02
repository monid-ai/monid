import { assert, assertEquals, assertMatch, assertRejects } from "@std/assert";
import type { Json, RunInput } from "@shared/core";
import { HOST_LOGGERS, testBundle, testSealedUnit } from "@shared/testing";
import type { Logger } from "@shared/logging";
import { directTransport, Engine } from "@monid/connector-engine";

/**
 * Provider-wide facts, once (the per-endpoint suites cover each doc's own
 * behaviour): the identity set, the hooks every doc shares, and what goes
 * on the wire, which replay cannot show because it never records request
 * headers and never compares request bodies.
 */

const OUTBOUND_IDS = [
    "outbound-dev#companies/autocomplete",
    "outbound-dev#companies/count",
    "outbound-dev#companies/enrich",
    "outbound-dev#companies/filters",
    "outbound-dev#companies/people",
    "outbound-dev#companies/resolve",
    "outbound-dev#companies/search",
    "outbound-dev#emails/verify",
    "outbound-dev#people/autocomplete",
    "outbound-dev#people/count",
    "outbound-dev#people/enrich/batch",
    "outbound-dev#people/enrich/contact",
    "outbound-dev#people/enrich/email",
    "outbound-dev#people/enrich/phone",
    "outbound-dev#people/filters",
    "outbound-dev#people/profile",
    "outbound-dev#people/search",
];
const BASE = "https://api.outbound.dev/v1";
const KEY = "ob_live_TESTKEY0123456789";
const ANA = { linkedinUrl: "https://www.linkedin.com/in/ana-ruiz-ops" };
const JOB_ID = "6a1f0c2b9d4e8a7f3c5b2e14";

type Sent = { method: string; url: string; headers: Headers; body: unknown };

/** One answer of the fake fetch: a response, or a call that fails in
 *  transit (`"lost"`), as a dropped connection does. */
type Answer =
    | { status: number; body: unknown; headers?: Record<string, string> }
    | "lost";

/** An engine whose fetch answers `responses` in order and records every
 *  request it was asked to send, how long each may take, and every wait
 *  between polls. `timed` gives it a clock that only those waits move (and
 *  a millisecond a read), so a run's budget passes without waiting for it.
 *  `logger` is the host logger (default: the engine's silent one). */
const fake = (responses: Answer[], timed = false, logger?: Logger) => {
    const seen: Sent[] = [];
    const slept: number[] = [];
    const allowed: number[] = [];
    let clock = Date.parse("2026-11-28T10:00:00.000Z");
    const transport = directTransport({
        params: () => Promise.resolve({ apiKey: KEY }),
        fetch: (target, init) => {
            seen.push({
                method: init?.method ?? "GET",
                url: target instanceof Request ? target.url : String(target),
                headers: new Headers(init?.headers),
                body: init?.body ? JSON.parse(String(init.body)) : undefined,
            });
            const next = responses[seen.length - 1];
            if (next === "lost") {
                return Promise.reject(new TypeError("connection lost"));
            }
            return Promise.resolve(
                new Response(JSON.stringify(next.body), {
                    status: next.status,
                    headers: {
                        "content-type": "application/json",
                        ...next.headers,
                    },
                }),
            );
        },
    });
    const engine = new Engine({
        transport: {
            execute: (request) => {
                allowed.push(request.timeouts.requestMs);
                return transport.execute(request);
            },
        },
        sleep: (ms) => {
            slept.push(ms);
            clock += ms;
            return Promise.resolve();
        },
        ...(timed ? { now: () => new Date(clock += 1) } : {}),
        ...(logger ? { logger } : {}),
    });
    return { engine, seen, slept, allowed };
};

/** Run one endpoint to its end and return every request the engine sent. */
const wire = async (
    id: string,
    input: RunInput,
    responses: Answer[],
) => {
    const { engine, seen } = fake(responses);
    const loaded = await engine.load(await testSealedUnit(id));
    await loaded.run(input);
    return seen;
};

const enriched = { emails: [], phones: [], found: {} };
const job = (status: string, extra: Record<string, unknown> = {}) => ({
    id: JOB_ID,
    type: "people_enrichment",
    status,
    find: "email",
    providers: "package",
    units: [],
    createdAt: "2026-11-28T10:00:00.000Z",
    ...extra,
});

/** outbound.dev's answer while a key's earlier call is still unsettled. */
const IN_PROGRESS = {
    status: 409,
    body: {
        error: {
            code: "idempotency_in_progress",
            message: "A call with this key is still running.",
        },
    },
};

Deno.test("outbound-dev docs: seventeen ids, one inject and one error digest", async () => {
    const bundle = await testBundle();
    const ids = Object.keys(bundle.endpoints)
        .filter((id) => id.startsWith("outbound-dev#"))
        .sort();
    assertEquals(ids, OUTBOUND_IDS);
    const first = bundle.endpoints[ids[0]];
    for (const id of ids) {
        const doc = bundle.endpoints[id];
        assertEquals(doc.auth.inject.$fn.key, first.auth.inject.$fn.key, id);
        assertEquals(
            doc.output.fromError?.$fn.key,
            first.output.fromError?.$fn.key,
            id,
        );
    }
});

Deno.test("outbound-dev: the two counts share one start and one poll", async () => {
    const bundle = await testBundle();
    const people = bundle.endpoints["outbound-dev#people/count"];
    const companies = bundle.endpoints["outbound-dev#companies/count"];
    assert(people.lifecycle?.start !== undefined);
    assertEquals(
        people.lifecycle?.start?.$fn.key,
        companies.lifecycle?.start?.$fn.key,
    );
    assertEquals(
        people.lifecycle?.poll?.$fn.key,
        companies.lifecycle?.poll?.$fn.key,
    );
});

Deno.test("outbound-dev: the key travels as `Authorization: Bearer`", async () => {
    const [request] = await wire(
        "outbound-dev#companies/resolve",
        { body: { domain: "halden-freight.example" } },
        [{ status: 200, body: { status: "not_found", company: null } }],
    );
    assertEquals(request.url, `${BASE}/companies/resolve`);
    assertEquals(request.headers.get("authorization"), `Bearer ${KEY}`);
});

Deno.test("outbound-dev: both lookups post to /people/enrich, and only the phone one states `find`", async () => {
    const [email] = await wire(
        "outbound-dev#people/enrich/email",
        { body: ANA },
        [{ status: 200, body: enriched }],
    );
    assertEquals(email.method, "POST");
    assertEquals(email.url, `${BASE}/people/enrich`);
    // The route's own default is an email: nothing is added.
    assertEquals(email.body, ANA);

    const [phone] = await wire(
        "outbound-dev#people/enrich/phone",
        { body: { ...ANA, providers: "waterfall" } },
        [{ status: 200, body: enriched }],
    );
    assertEquals(phone.url, `${BASE}/people/enrich`);
    assertEquals(phone.body, {
        ...ANA,
        providers: "waterfall",
        find: "phone",
    });
});

Deno.test("outbound-dev#people/profile: posts the profile URL to /people/search with `limit: 1`", async () => {
    const [request] = await wire(
        "outbound-dev#people/profile",
        { body: ANA },
        [{ status: 200, body: { data: [], pagination: {}, filters: {} } }],
    );
    assertEquals(request.method, "POST");
    assertEquals(request.url, `${BASE}/people/search`);
    assertEquals(request.body, { ...ANA, limit: 1 });
});

Deno.test("outbound-dev#companies/enrich: posts the domains to /companies/search as a filter, capped at one row a domain sent", async () => {
    const domains = ["halden-freight.example", "ledgerline-cargo.example"];
    const [request] = await wire(
        "outbound-dev#companies/enrich",
        { body: { domains } },
        [{ status: 200, body: { data: [], pagination: {}, filters: {} } }],
    );
    assertEquals(request.method, "POST");
    assertEquals(request.url, `${BASE}/companies/search`);
    assertEquals(request.body, { filters: { domains }, limit: 2 });
});

Deno.test("outbound-dev#people/enrich/contact: posts to /people/enrich with both asked for", async () => {
    const [request] = await wire(
        "outbound-dev#people/enrich/contact",
        { body: ANA },
        [{ status: 200, body: enriched }],
    );
    assertEquals(request.method, "POST");
    assertEquals(request.url, `${BASE}/people/enrich`);
    assertEquals(request.body, { ...ANA, find: "email_and_phone" });
    assertMatch(request.headers.get("idempotency-key") ?? "", /^.+:call$/);
});

Deno.test("outbound-dev#people/enrich/batch: the submit carries a run-stable idempotency key, the read follows the job id", async () => {
    const [submit, read] = await wire(
        "outbound-dev#people/enrich/batch",
        { body: { people: [ANA] } },
        [
            { status: 202, body: job("running") },
            {
                status: 200,
                body: job("succeeded", { chargedUsd: "0.000000", results: [] }),
            },
        ],
    );
    assertEquals(submit.method, "POST");
    assertEquals(submit.url, `${BASE}/people/enrich/batch`);
    assertMatch(submit.headers.get("idempotency-key") ?? "", /^.+:submit$/);
    assertEquals(read.method, "GET");
    assertEquals(read.url, `${BASE}/jobs/${JOB_ID}`);
    assertEquals(read.headers.get("authorization"), `Bearer ${KEY}`);
});

Deno.test("outbound-dev#people/enrich/batch: the doc's request timeout covers the submit, and each read and cancel asks for 30 s", async () => {
    // A host that sizes each start and poll from the doc must not cut a
    // submit short: that would settle nothing beside the job it started.
    const bundle = await testBundle();
    const doc = bundle.endpoints["outbound-dev#people/enrich/batch"];
    assertEquals(doc.timeouts.requestMs, 130_000);

    const { engine, allowed } = fake([
        { status: 500, body: {} },
        { status: 202, body: job("running") },
        { status: 200, body: job("running") },
        { status: 202, body: job("running") },
        { status: 200, body: job("cancelled", { chargedUsd: "0.000000" }) },
    ]);
    const loaded = await engine.load(
        await testSealedUnit("outbound-dev#people/enrich/batch"),
    );
    const input = { body: { people: [ANA] } };
    const started = await loaded.start(input);
    assert(started.kind === "RUNNING");
    const found = await loaded.poll(input, started.state);
    assert(found.kind === "RUNNING");
    const read = await loaded.poll(input, found.state);
    assert(read.kind === "RUNNING");
    await loaded.stop(input, read.state);
    // The submit, the submit sent again, a job read, the cancel, a read.
    assertEquals(allowed, [125_000, 125_000, 30_000, 30_000, 30_000]);
    assert(allowed.every((ms) => ms <= doc.timeouts.requestMs));
});

Deno.test("outbound-dev#people/enrich/batch: a stopped run cancels the job, again if refused, and settles what it had found", async () => {
    const { engine, seen } = fake([
        { status: 202, body: job("running") },
        // stop: a cancel the job refuses while it is still starting, a read,
        // the cancel again (taken), a read while it winds down, then the end
        {
            status: 409,
            body: { error: { code: "job_starting", message: "Try again." } },
        },
        { status: 200, body: job("running") },
        { status: 202, body: job("running") },
        { status: 200, body: job("running") },
        {
            status: 200,
            body: job("cancelled", {
                units: [{ item: "email_found_package", units: 3 }],
                chargedUsd: "0.060000",
            }),
        },
    ]);
    const loaded = await engine.load(
        await testSealedUnit("outbound-dev#people/enrich/batch"),
    );
    const input = { body: { people: Array(5).fill(ANA) } };
    const started = await loaded.start(input);
    assertEquals(started.kind, "RUNNING");
    assert(started.kind === "RUNNING");
    const stopped = await loaded.stop(input, started.state);
    assertEquals(
        seen.map((request) => `${request.method} ${request.url}`),
        [
            `POST ${BASE}/people/enrich/batch`,
            `POST ${BASE}/jobs/${JOB_ID}/cancel`,
            `GET ${BASE}/jobs/${JOB_ID}`,
            // sent again, because the first was refused; never a third time
            `POST ${BASE}/jobs/${JOB_ID}/cancel`,
            `GET ${BASE}/jobs/${JOB_ID}`,
            `GET ${BASE}/jobs/${JOB_ID}`,
        ],
    );
    assertEquals(stopped.kind, "COMPLETED");
    assert(stopped.kind === "COMPLETED");
    assertEquals(stopped.usage.credits, { default: 0.06 });
    assertEquals(
        (stopped.output as Record<string, unknown>).status,
        "cancelled",
    );
});

Deno.test("outbound-dev#people/count: a query count is repeated with the filters outbound.dev returned, never the query", async () => {
    const counted = {
        job_title_levels: ["director", "vp"],
        job_title_role: ["operations"],
    };
    const [first, repeat] = await wire(
        "outbound-dev#people/count",
        { body: { query: "operations directors and VPs" } },
        [
            { status: 202, body: { status: "pending", filters: counted } },
            {
                status: 200,
                body: { status: "ready", total: 42, filters: counted },
            },
        ],
    );
    assertEquals(first.body, { query: "operations directors and VPs" });
    assertEquals(repeat.method, "POST");
    assertEquals(repeat.url, first.url);
    assertEquals(repeat.body, { filters: counted });
});

Deno.test("outbound-dev#people/enrich/batch: a submit that meets its own earlier attempt still in flight keeps the run open, with no job yet", async () => {
    const input = { body: { people: [ANA] } };
    const held = fake([IN_PROGRESS]);
    const first = await held.engine.load(
        await testSealedUnit("outbound-dev#people/enrich/batch"),
    );
    // Ending here, as data or with a throw, would leave the run beside a
    // job the first attempt may still start: the poll sends it again.
    const started = await first.start(input);
    assert(started.kind === "RUNNING");
    assertEquals(started.state.externalRunId, undefined);
    assertEquals(started.state.stage, "submit");
    assertEquals(started.pollAfterMs, 60_000);

    // Any other 409 is an answer, on the first submit and on one sent again.
    const other = {
        status: 409,
        body: { error: { code: "idempotency_key_reused", message: "No." } },
    };
    const answered = fake([other, { status: 500, body: {} }, other]);
    const second = await answered.engine.load(
        await testSealedUnit("outbound-dev#people/enrich/batch"),
    );
    const refused = await second.start(input);
    assert(refused.kind === "COMPLETED");
    assertEquals(refused.httpStatus, 409);
    const pending = await second.start(input);
    assert(pending.kind === "RUNNING");
    const refusedAgain = await second.poll(input, pending.state);
    assert(refusedAgain.kind === "COMPLETED");
    assertEquals(refusedAgain.httpStatus, 409);
    assertEquals(refusedAgain.usage, { credits: {}, evidence: {} });
});

Deno.test("outbound-dev: the paid single calls carry a run-stable idempotency key, through one shared start", async () => {
    const bundle = await testBundle();
    const paid = [
        "outbound-dev#people/enrich/email",
        "outbound-dev#people/enrich/phone",
        "outbound-dev#emails/verify",
    ];
    const starts = paid.map((id) =>
        bundle.endpoints[id].lifecycle?.start?.$fn.key
    );
    assert(starts[0] !== undefined);
    assertEquals(starts, [starts[0], starts[0], starts[0]]);
    const claims = paid.map((id) =>
        bundle.endpoints[id].usage.consolidate?.$fn.key
    );
    assert(claims[0] !== undefined);
    assertEquals(claims, [claims[0], claims[0], claims[0]]);

    const [email] = await wire(paid[0], { body: ANA }, [
        { status: 200, body: enriched },
    ]);
    assertMatch(email.headers.get("idempotency-key") ?? "", /^.+:call$/);
    const [verify] = await wire(
        paid[2],
        { body: { email: "ana.ruiz@halden-freight.example" } },
        [{
            status: 200,
            body: { email: "ana.ruiz@halden-freight.example", status: "valid" },
        }],
    );
    assertMatch(verify.headers.get("idempotency-key") ?? "", /^.+:call$/);
});

Deno.test("outbound-dev#companies/count: a filters count repeats its own request and keeps no state", async () => {
    const filters = { headquartersCountryCode: ["PRT"] };
    const [first, repeat] = await wire(
        "outbound-dev#companies/count",
        { body: { filters } },
        [
            { status: 202, body: { status: "pending", filters } },
            { status: 200, body: { status: "ready", total: 812, filters } },
        ],
    );
    assertEquals(first.body, { filters });
    assertEquals(repeat.method, "POST");
    assertEquals(repeat.url, first.url);
    assertEquals(repeat.body, { filters });
});

Deno.test("outbound-dev: a paid single call settles at the charge outbound.dev states, and on the fold without one", async () => {
    const found = {
        emails: [{ email: "ana.ruiz@halden-freight.example", status: "valid" }],
        phones: [],
        primaryEmail: "ana.ruiz@halden-freight.example",
        found: {
            email: {
                email: "ana.ruiz@halden-freight.example",
                foundBy: "package",
            },
        },
    };
    const evidence = { email_found_package: 1, email_found_waterfall: 0 };
    const settle = async (headers?: Record<string, string>) => {
        const { engine } = fake([{ status: 200, body: found, headers }]);
        const loaded = await engine.load(
            await testSealedUnit("outbound-dev#people/enrich/email"),
        );
        return (await loaded.run({ body: ANA })).usage;
    };
    // The stated charge and the pinned line agree: one figure, no note.
    assertEquals(await settle({ "X-Charged-Usd": "0.020000" }), {
        credits: { default: 0.02 },
        evidence,
    });
    // They disagree (a price outbound.dev moved): its charge settles, and
    // the fold rides out beside it instead of settling silently.
    assertEquals(await settle({ "X-Charged-Usd": "0.030000" }), {
        credits: { default: 0.03 },
        evidence,
        mismatch: { derived: { default: 0.02 } },
    });
    // No header, or one that is not a plain decimal amount (each of these
    // would read as a number): nothing is claimed and the fold settles.
    for (const stated of [undefined, "n/a", "1e-2", "-0.030000", "0x1"]) {
        assertEquals(
            await settle(
                stated === undefined ? undefined : { "X-Charged-Usd": stated },
            ),
            { credits: { default: 0.02 }, evidence },
            String(stated),
        );
    }

    // A retried start whose first answer was lost in transit: outbound.dev
    // gives that answer again and states no charge for the repeat. The zero
    // is pruned, so the fold settles the pinned price of what was found.
    const replayed = fake([
        "lost",
        {
            status: 200,
            body: found,
            headers: {
                "Idempotent-Replayed": "true",
                "X-Charged-Usd": "0.000000",
            },
        },
    ]);
    const lookup = await replayed.engine.load(
        await testSealedUnit("outbound-dev#people/enrich/email"),
    );
    const run = { runId: "run-2b9d" };
    await assertRejects(() => lookup.start({ body: ANA }, run));
    const again = await lookup.start({ body: ANA }, run);
    assert(again.kind === "COMPLETED");
    assertEquals(again.usage, { credits: { default: 0.02 }, evidence });
    assertEquals(
        replayed.seen.map((request) => request.headers.get("idempotency-key")),
        ["run-2b9d:call", "run-2b9d:call"],
    );

    const verified = fake([{
        status: 200,
        body: { email: "ana.ruiz@halden-freight.example", status: "valid" },
        headers: { "X-Charged-Usd": "0.010000" },
    }]);
    const verify = await verified.engine.load(
        await testSealedUnit("outbound-dev#emails/verify"),
    );
    const verdict = await verify.run({
        body: { email: "ana.ruiz@halden-freight.example" },
    });
    assertEquals(verdict.usage, {
        credits: { default: 0.01 },
        evidence: { RESULT: 1 },
    });
});

Deno.test("outbound-dev: a count repeats after 5 s, then every 15 s", async () => {
    const filters = { headquartersCountryCode: ["PRT"] };
    const pending = { status: 202, body: { status: "pending", filters } };
    for (
        const id of [
            "outbound-dev#people/count",
            "outbound-dev#companies/count",
        ]
    ) {
        const { engine, seen, slept } = fake([
            pending,
            pending,
            pending,
            { status: 200, body: { status: "ready", total: 812, filters } },
        ]);
        const loaded = await engine.load(await testSealedUnit(id));
        const result = await loaded.run({ body: { filters } });
        assertEquals((result.output as Record<string, unknown>).total, 812);
        assertEquals(seen.length, 4, id);
        // Each repeat spends a call of the organization's shared count
        // limit: only the first comes early.
        assertEquals(slept, [5_000, 15_000, 15_000], id);
    }
});

Deno.test("outbound-dev: a count still pending when its budget ends has made fourteen calls", async () => {
    const filters = { headquartersCountryCode: ["PRT"] };
    const { engine, seen, slept } = fake(
        Array<Answer>(40).fill({
            status: 202,
            body: { status: "pending", filters },
        }),
        true,
    );
    const loaded = await engine.load(
        await testSealedUnit("outbound-dev#people/count"),
    );
    await assertRejects(
        () => loaded.run({ body: { filters } }),
        Error,
        "exceeded runMs",
    );
    // The first request, the repeat at 5 s, eleven more 15 s apart, and a
    // last one after the wait the engine cuts to what the budget has left.
    assertEquals(seen.length, 14);
    assertEquals(slept.slice(0, 12), [5_000, ...Array(11).fill(15_000)]);
});

Deno.test("outbound-dev: a count's refused repeats come back no sooner, so the fourteen calls hold", async () => {
    const filters = { headquartersCountryCode: ["PRT"] };
    const refused = { status: 429, body: {}, headers: { "Retry-After": "1" } };
    for (
        const id of [
            "outbound-dev#people/count",
            "outbound-dev#companies/count",
        ]
    ) {
        const { engine, seen, slept } = fake(
            [
                { status: 202, body: { status: "pending", filters } },
                ...Array<Answer>(40).fill(refused),
            ],
            true,
        );
        const loaded = await engine.load(await testSealedUnit(id));
        await assertRejects(
            () => loaded.run({ body: { filters } }),
            Error,
            "exceeded runMs",
            id,
        );
        // outbound.dev asks for one second: the wait is still 15, as after
        // any other repeat, so a run of refusals makes no more calls.
        assertEquals(seen.length, 14, id);
        assertEquals(
            slept.slice(0, 12),
            [5_000, ...Array(11).fill(15_000)],
            id,
        );
    }
    // A longer wait is kept, up to a minute.
    for (const [asked, waited] of [["45", 45_000], ["600", 60_000]] as const) {
        const { engine, slept } = fake([
            { status: 202, body: { status: "pending", filters } },
            { status: 429, body: {}, headers: { "Retry-After": asked } },
            { status: 200, body: { status: "ready", total: 812, filters } },
        ]);
        const loaded = await engine.load(
            await testSealedUnit("outbound-dev#people/count"),
        );
        await loaded.run({ body: { filters } });
        assertEquals(slept, [5_000, waited], asked);
    }
});

Deno.test("outbound-dev#people/enrich/batch: a submit that fails on outbound.dev's side is sent again by the poll under the same key, waits while it is held, and follows the job it is then answered", async () => {
    const { engine, seen } = fake([
        { status: 500, body: {} },
        IN_PROGRESS,
        { status: 202, body: job("running") },
    ]);
    const loaded = await engine.load(
        await testSealedUnit("outbound-dev#people/enrich/batch"),
    );
    const input = { body: { people: [ANA] } };
    const run = { runId: "run-7f3c" };
    // outbound.dev keeps the job before it asks for its start, so the job
    // may run and charge: the run stays open with no job id.
    const started = await loaded.start(input, run);
    assert(started.kind === "RUNNING");
    assertEquals(started.state.externalRunId, undefined);
    assertEquals(started.pollAfterMs, 60_000);
    // outbound.dev holds the key until 5 minutes after the first attempt.
    const held = await loaded.poll(input, started.state, run);
    assert(held.kind === "RUNNING");
    assertEquals(held.state.externalRunId, undefined);
    assertEquals(held.state.stage, "submit");
    assertEquals(held.pollAfterMs, 300_000);
    // Every one is the same call, which is what lets outbound.dev answer
    // the one job (design D2); the run follows the job it names, at the
    // job's own cadence, and is no longer waiting for a submit.
    const found = await loaded.poll(input, held.state, run);
    assert(found.kind === "RUNNING");
    assertEquals(found.state.externalRunId, JOB_ID);
    assertEquals(found.state.stage, undefined);
    assertEquals(found.pollAfterMs, 15_000);
    assertEquals(
        seen.map((request) =>
            `${request.method} ${request.url} ${
                request.headers.get("idempotency-key")
            }`
        ),
        Array(3).fill(`POST ${BASE}/people/enrich/batch run-7f3c:submit`),
    );
    assertEquals(seen[2].body, seen[0].body);
    // A 202 that names no job cannot be followed.
    const unnamed = fake([{ status: 500, body: {} }, {
        status: 202,
        body: {},
    }]);
    const second = await unnamed.engine.load(
        await testSealedUnit("outbound-dev#people/enrich/batch"),
    );
    const pending = await second.start(input, run);
    assert(pending.kind === "RUNNING");
    await assertRejects(
        () => second.poll(input, pending.state, run),
        Error,
        "did not return a job id",
    );
});

Deno.test("outbound-dev#people/enrich/batch: a submit never answered is sent eight times at most in the 30-minute budget, and the run ends UNRESOLVED", async () => {
    const { engine, seen, slept } = fake(
        Array<Answer>(40).fill({ status: 500, body: {} }),
        true,
    );
    const loaded = await engine.load(
        await testSealedUnit("outbound-dev#people/enrich/batch"),
    );
    // No answer ever named a job, so the stop has none to cancel: the run
    // times out saying so, instead of reading as nothing owed.
    await assertRejects(
        () => loaded.run({ body: { people: [ANA] } }),
        Error,
        "(stop: UNRESOLVED)",
    );
    // The first submit, one a minute later, five more 5 minutes apart, and
    // a last one after the wait the engine cuts to what the budget has
    // left. Answers that take their time make it fewer.
    assertEquals(seen.length, 8);
    assertEquals(slept.slice(0, 6), [60_000, ...Array(5).fill(300_000)]);
    const keys = seen.map((request) => request.headers.get("idempotency-key"));
    assertMatch(keys[0] ?? "", /^.+:submit$/);
    assertEquals(keys, Array(8).fill(keys[0]));
});

Deno.test("outbound-dev#people/enrich/batch: a run stopped before any answer named a job is UNRESOLVED, and sends nothing", async () => {
    const { engine, seen } = fake(["lost"]);
    const loaded = await engine.load(
        await testSealedUnit("outbound-dev#people/enrich/batch"),
    );
    const input = { body: { people: [ANA] } };
    const run = { runId: "run-7f3c" };
    // A submit lost in transit may have arrived, like one answered 500.
    const started = await loaded.start(input, run);
    assert(started.kind === "RUNNING");
    assertEquals(started.state.stage, "submit");
    const stopped = await loaded.stop(input, started.state, run);
    assert(stopped.kind === "UNRESOLVED");
    assertMatch(stopped.reason ?? "", /run-7f3c:submit/);
    // Sending the submit again here could start a job only to cancel it.
    assertEquals(seen.length, 1);
    // A state that names no job and waits for no submit has nothing owed.
    const idle = await loaded.stop(
        input,
        { timing: started.state.timing },
        run,
    );
    assertEquals(idle.kind, "STOPPED_UNSETTLED");
    assertEquals(seen.length, 1);
});

Deno.test("outbound-dev: a paid single call that meets its own earlier attempt still in flight fails, never settles at zero", async () => {
    for (
        const [id, body] of [
            ["outbound-dev#people/enrich/email", ANA],
            ["outbound-dev#people/enrich/phone", ANA],
            ["outbound-dev#emails/verify", {
                email: "ana.ruiz@halden-freight.example",
            }],
        ] as const
    ) {
        const { engine } = fake([IN_PROGRESS]);
        const loaded = await engine.load(await testSealedUnit(id));
        await assertRejects(
            () => loaded.run({ body }),
            Error,
            "earlier call",
            id,
        );
    }
    // Any other 409 is an answer: another call is enriching this person.
    const { engine } = fake([{
        status: 409,
        body: {
            error: { code: "enrichment_in_progress", message: "Try again." },
        },
    }]);
    const loaded = await engine.load(
        await testSealedUnit("outbound-dev#people/enrich/email"),
    );
    const result = await loaded.run({ body: ANA });
    assertEquals(result.httpStatus, 409);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("outbound-dev#people/enrich/batch: a first submit with no clear answer keeps the run open, a refusal ends it", async () => {
    const input = { body: { people: [ANA] } };
    for (
        const answer of [
            { status: 500, body: {} },
            { status: 502, body: {} },
            { status: 408, body: {} },
            "lost",
        ] as Answer[]
    ) {
        const { engine } = fake([answer]);
        const loaded = await engine.load(
            await testSealedUnit("outbound-dev#people/enrich/batch"),
        );
        const started = await loaded.start(input);
        assert(started.kind === "RUNNING", JSON.stringify(answer));
        assertEquals(started.state.externalRunId, undefined);
        assertEquals(started.state.stage, "submit");
    }
    // A refusal started nothing, and outbound.dev answers 503 only when it
    // could not ask for the start at all: the run ends as data.
    for (const status of [429, 402, 503]) {
        const { engine } = fake([{ status, body: {} }]);
        const loaded = await engine.load(
            await testSealedUnit("outbound-dev#people/enrich/batch"),
        );
        const refused = await loaded.start(input);
        assert(refused.kind === "COMPLETED", String(status));
        assertEquals(refused.httpStatus, status);
        assertEquals(refused.isProviderError, true);
        assertEquals(refused.usage, { credits: {}, evidence: {} });
    }
});

Deno.test("outbound-dev#people/enrich/batch: a submit sent again that still gets no clear answer waits 5 minutes more, a refusal of it ends the run", async () => {
    const input = { body: { people: [ANA] } };
    for (
        const answer of [
            { status: 429, body: {}, headers: { "Retry-After": "1" } },
            { status: 429, body: {}, headers: { "Retry-After": "900" } },
            { status: 408, body: {} },
            { status: 500, body: {} },
            // On a submit sent again a 503 still leaves the first one open.
            { status: 503, body: {} },
            IN_PROGRESS,
            "lost",
        ] as Answer[]
    ) {
        const { engine } = fake([{ status: 500, body: {} }, answer]);
        const loaded = await engine.load(
            await testSealedUnit("outbound-dev#people/enrich/batch"),
        );
        const started = await loaded.start(input);
        assert(started.kind === "RUNNING");
        const waiting = await loaded.poll(input, started.state);
        assert(waiting.kind === "RUNNING", JSON.stringify(answer));
        assertEquals(waiting.state.externalRunId, undefined);
        assertEquals(waiting.state.stage, "submit");
        assertEquals(waiting.pollAfterMs, 300_000, JSON.stringify(answer));
    }
    // A balance that cannot hold for the job, on the call outbound.dev ran
    // again: its answer, and nothing settled.
    const { engine } = fake([
        { status: 500, body: {} },
        {
            status: 402,
            body: {
                error: { code: "insufficient_balance", message: "Top up." },
            },
        },
    ]);
    const loaded = await engine.load(
        await testSealedUnit("outbound-dev#people/enrich/batch"),
    );
    const started = await loaded.start(input);
    assert(started.kind === "RUNNING");
    const refused = await loaded.poll(input, started.state);
    assert(refused.kind === "COMPLETED");
    assertEquals(refused.httpStatus, 402);
    assertEquals(refused.isProviderError, true);
    assertEquals(refused.usage, { credits: {}, evidence: {} });
});

Deno.test("outbound-dev#people/enrich/batch: a job read lost in transit keeps the run open, and the next read settles", async () => {
    const { engine, seen, slept } = fake([
        { status: 202, body: job("running") },
        "lost",
        {
            status: 200,
            body: job("succeeded", {
                units: [{ item: "email_found_package", units: 1 }],
                chargedUsd: "0.020000",
            }),
        },
    ]);
    const loaded = await engine.load(
        await testSealedUnit("outbound-dev#people/enrich/batch"),
    );
    // A throw here would end the run with the job still running and
    // nobody to settle what it charges.
    const result = await loaded.run({ body: { people: [ANA] } });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage.credits, { default: 0.02 });
    assertEquals(seen.length, 3);
    assertEquals(slept, [15_000, 15_000]);
});

Deno.test("outbound-dev#people/enrich/batch: a stop call lost in transit keeps the watch going, and a job never read ends UNRESOLVED", async () => {
    const input = { body: { people: [ANA] } };
    const ended = job("cancelled", {
        units: [{ item: "email_found_package", units: 1 }],
        chargedUsd: "0.020000",
    });
    // The cancel is lost, then taken; the first read is lost, the next ends.
    // Each loss is logged: a host logger that fails there changes nothing.
    for (const { logger } of HOST_LOGGERS) {
        const drained = fake(
            [
                { status: 202, body: job("running") },
                "lost",
                { status: 202, body: job("running") },
                "lost",
                { status: 200, body: ended },
            ],
            false,
            logger,
        );
        const first = await drained.engine.load(
            await testSealedUnit("outbound-dev#people/enrich/batch"),
        );
        const started = await first.start(input);
        assert(started.kind === "RUNNING");
        const stopped = await first.stop(input, started.state);
        assert(stopped.kind === "COMPLETED");
        assertEquals(stopped.usage.credits, { default: 0.02 });
        assertEquals(drained.seen.length, 5);
    }

    // Every call after the start is lost: nothing was read, so nothing can
    // be called settled. A throw would have read as nothing owed.
    const unread = fake([
        { status: 202, body: job("running") },
        ...Array<Answer>(16).fill("lost"),
    ]);
    const second = await unread.engine.load(
        await testSealedUnit("outbound-dev#people/enrich/batch"),
    );
    const begun = await second.start(input);
    assert(begun.kind === "RUNNING");
    const unresolved = await second.stop(input, begun.state);
    assertEquals(unresolved.kind, "UNRESOLVED");
});

Deno.test("outbound-dev: the searches and the two record lookups share one hook, which drops the workspace's own fields from every row", async () => {
    const bundle = await testBundle();
    const searches = [
        "outbound-dev#people/search",
        "outbound-dev#companies/search",
        "outbound-dev#companies/people",
    ];
    const hooks = [
        ...searches,
        "outbound-dev#people/profile",
        "outbound-dev#companies/enrich",
    ].map((id) => bundle.endpoints[id].output.fromResponse?.$fn.key);
    assert(hooks[0] !== undefined);
    assertEquals(hooks, Array(5).fill(hooks[0]));

    const filters = { headquartersCountryCode: ["PRT"] };
    const person = {
        full_name: "Ana Ruiz",
        job_title: "Operations Director",
        savedProfile: true,
        savedBy: ["6a1f0c2b9d4e8a7f3c5b2e15"],
        linkedinConnectedAccountIds: ["acc_1"],
        linkedinInvitationSentAccountIds: [],
        current_company: { preferred_name: "Halden Freight", isSaved: true },
    };
    const company = {
        preferred_name: "Halden Freight",
        domains: ["halden-freight.example"],
        isSaved: false,
        custom_data: null,
    };
    const pages: [string, Json, Json, Json][] = [
        [searches[0], { filters }, person, {
            full_name: "Ana Ruiz",
            job_title: "Operations Director",
            current_company: { preferred_name: "Halden Freight" },
        }],
        [searches[1], { filters }, company, {
            preferred_name: "Halden Freight",
            domains: ["halden-freight.example"],
        }],
        [searches[2], { company: { name: "Halden Freight" } }, person, {
            full_name: "Ana Ruiz",
            job_title: "Operations Director",
            current_company: { preferred_name: "Halden Freight" },
        }],
    ];
    for (const [id, body, row, kept] of pages) {
        // A search echoes the filters the next page is asked with; a
        // company's people come with the company they were found at.
        const rest: Record<string, Json> = id === searches[2]
            ? { status: "found" }
            : { filters };
        const { engine } = fake([{
            status: 200,
            body: {
                ...rest,
                ...(id === searches[2] ? { company } : {}),
                data: [row, row],
                pagination: { nextCursor: "c2", total: 2 },
            },
        }]);
        const loaded = await engine.load(await testSealedUnit(id));
        const result = await loaded.run({ body });
        // Still two rows billed, and the page can be asked for again.
        assertEquals(result.usage, {
            credits: { default: 0.002 },
            evidence: { RESULT: 2 },
        }, id);
        assertEquals(result.output, {
            ...rest,
            ...(id === searches[2]
                ? {
                    company: {
                        preferred_name: "Halden Freight",
                        domains: ["halden-freight.example"],
                    },
                }
                : {}),
            data: [kept, kept],
            pagination: { nextCursor: "c2", total: 2 },
        }, id);
    }
});
