import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";
import { directTransport, Engine } from "@monid/connector-engine";

/**
 * THE boomerang suite (fixture strategy v2). Every doc is the same
 * submit + poll shape, so the shapes that do not depend on the price —
 * miss, Issue, rejected submit, in-progress retry — are ONE shared chain
 * each (fixtures/*.json), bound to the endpoint under test by
 * {{request.url}}/{{request.origin}}. A HIT is per endpoint
 * (endpoints/<e>/fixtures/), because the charge Boomerang reports is the
 * endpoint's own rate. `test-inputs.json` carries one schema-valid body
 * per endpoint.
 */

const HERE = fromFileUrl(new URL("./", import.meta.url));
const INPUTS = JSON.parse(
    await Deno.readTextFile(`${HERE}test-inputs.json`),
) as Record<string, RunInput["body"]>;

const ids = async (): Promise<string[]> => {
    const bundle = await testBundle();
    return Object.keys(bundle.endpoints)
        .filter((id) => id.startsWith("boomerang#"))
        .sort();
};

const inputFor = (id: string): RunInput => {
    const body = INPUTS[id.split("#")[1]];
    assert(body !== undefined, `${id}: no test input in test-inputs.json`);
    return { body };
};

/** Folder of each doc (folder names are organizational, never identity). */
const DIR: Record<string, string> = {
    "boomerang#linkedin/profile": "linkedin-profile",
    "boomerang#linkedin/company": "linkedin-company",
    "boomerang#email/find": "email-find",
    "boomerang#email/find-from-linkedin": "email-find-linkedin",
    "boomerang#phone/find": "phone-find",
};

/**
 * Boomerang's list price per record FOUND, in USD (GET /api/v1/pricing,
 * 2026-12-04). LITERALS on purpose: deriving them from each doc's model
 * would make the hit test a tautology. Boomerang reports its own charge
 * (`creditsUsed`), so a drifted rate would also surface at run time as
 * `usage.mismatch` — this table catches it before merge.
 */
const PRICE: Record<string, number> = {
    "boomerang#linkedin/profile": 0.005,
    "boomerang#linkedin/company": 0.005,
    "boomerang#email/find": 0.005,
    "boomerang#email/find-from-linkedin": 0.01,
    "boomerang#phone/find": 0.1,
};

/** The hit fixture of each doc: recorded live, except the phone hit, which
 *  is synthetic — a real one would commit a real person's number. */
const hitFixtureOf = (id: string) =>
    `${HERE}endpoints/${DIR[id]}/fixtures/${
        id === "boomerang#phone/find" ? "synthetic-hit" : "hit"
    }.json`;

/** Internal bookkeeping and account-level links that must never reach a
 *  buyer (provider consolidate + fromResponse). */
const STRIPPED = [
    "outputUrl",
    "outputJsonUrl",
    "outputUrlExpiresAt",
    "api_id",
    "order_id",
    "order_request_id",
    "request_id",
    "child_request_id",
    "queue_wait_time",
    "request_total_time",
];

const keysDeep = (value: unknown, out: Set<string> = new Set()) => {
    if (Array.isArray(value)) value.forEach((v) => keysDeep(v, out));
    else if (value !== null && typeof value === "object") {
        for (const [k, v] of Object.entries(value)) {
            out.add(k);
            keysDeep(v, out);
        }
    }
    return out;
};

Deno.test("boomerang: five endpoints, one lifecycle, one meter", async () => {
    const bundle = await testBundle();
    const all = await ids();
    assertEquals(all, Object.keys(DIR).sort());
    assertEquals(Object.keys(PRICE).sort(), all);
    const first = bundle.endpoints[all[0]];
    for (const id of all) {
        const doc = bundle.endpoints[id];
        assertEquals(
            doc.request.url,
            "https://app.theboomerang.co/api/v1/requests/single",
            id,
        );
        assertEquals(doc.request.method, "POST", id);
        // the provider's submit/poll and meter, shared by all five
        for (
            const key of [
                doc.lifecycle?.start?.$fn.key,
                doc.lifecycle?.poll?.$fn.key,
                doc.usage.consolidate?.$fn.key,
                doc.output.fromResponse?.$fn.key,
                doc.auth.inject.$fn.key,
            ]
        ) assert(key, `${id}: a provider hook did not resolve`);
        assertEquals(
            doc.lifecycle?.start?.$fn.key,
            first.lifecycle?.start?.$fn.key,
            id,
        );
        assertEquals(
            doc.lifecycle?.poll?.$fn.key,
            first.lifecycle?.poll?.$fn.key,
            id,
        );
        assertEquals(
            doc.usage.consolidate?.$fn.key,
            first.usage.consolidate?.$fn.key,
            id,
        );
        // identical evidence/estimate sources intern to ONE entry each
        assertEquals(
            doc.usage.evidence.$fn.key,
            first.usage.evidence.$fn.key,
            id,
        );
        assertEquals(
            doc.usage.estimate.$fn.key,
            first.usage.estimate.$fn.key,
            id,
        );
        // no stop: a submitted lookup cannot be cancelled upstream
        assertEquals(doc.lifecycle?.stop, undefined, id);
        // the email docs widen the run window; the rest keep 10 minutes
        assertEquals(
            doc.timeouts.runMs,
            id.startsWith("boomerang#email/") ? 1_800_000 : 600_000,
            id,
        );
    }
});

Deno.test("boomerang: toRequest pins each doc's job and keeps the caller's fields", async () => {
    const expected: Record<string, Json> = {
        "boomerang#linkedin/profile": {
            input: "https://www.linkedin.com/in/williamhgates",
            type: "enrichment.profiles.single",
            options: { entity: "profiles" },
        },
        "boomerang#linkedin/company": {
            input: "https://www.linkedin.com/company/stripe",
            type: "enrichment.profiles.single",
            options: { entity: "profiles", profilesUrlKind: "companies" },
        },
        "boomerang#email/find": {
            firstName: "Satya",
            lastName: "Nadella",
            domain: "microsoft.com",
            type: "enrichment.email-finder.single",
            options: { tier: "essential" },
        },
        "boomerang#email/find-from-linkedin": {
            input: "https://www.linkedin.com/in/satyanadella",
            type: "enrichment.email-finder.single",
            options: { tier: "essential", inputKind: "linkedin-url" },
        },
        "boomerang#phone/find": {
            input: "https://www.linkedin.com/in/treg-verify-nonexistent-0000",
            options: { region: "include" },
            type: "enrichment.mobile-finder.single",
        },
    };
    // replay matches on method + url only, so the wire is captured with a
    // direct transport instead: body, idempotency header, bearer auth
    for (const id of await ids()) {
        const unit = await testSealedUnit(id);
        const sent: { body: Json; headers: Headers }[] = [];
        const engine = new Engine({
            transport: directTransport({
                params: () => Promise.resolve({ apiKey: "bm_test" }),
                fetch: (_input, init) => {
                    sent.push({
                        body: JSON.parse(String(init?.body)) as Json,
                        headers: new Headers(init?.headers),
                    });
                    return Promise.resolve(
                        new Response(
                            JSON.stringify({
                                error: { code: "INVALID_API_KEY" },
                            }),
                            {
                                status: 401,
                                headers: { "content-type": "application/json" },
                            },
                        ),
                    );
                },
            }),
        });
        const loaded = await engine.load(unit);
        await loaded.start(inputFor(id), { runId: "RUN-1" });
        assertEquals(sent.length, 1, id);
        assertEquals(sent[0].body, expected[id], id);
        // a retried start tick carries the SAME key, so Boomerang replays
        // the original lookup instead of charging a second one
        assertEquals(
            sent[0].headers.get("idempotency-key"),
            "monid-RUN-1",
            id,
        );
        assertEquals(
            sent[0].headers.get("authorization"),
            "Bearer bm_test",
            id,
        );
    }
});

Deno.test("boomerang: the pre-run estimate is one record at list price", async () => {
    for (const id of await ids()) {
        const unit = await testSealedUnit(id);
        const engine = new Engine({
            transport: directTransport({
                params: () => Promise.resolve({ apiKey: "bm_test" }),
                fetch: () => Promise.reject(new Error("estimate must not IO")),
            }),
        });
        const loaded = await engine.load(unit);
        const estimate = await loaded.estimate(inputFor(id));
        assertEquals(estimate.evidence, { RESULT: 1 }, id);
        assertEquals(estimate.credits, { default: PRICE[id] }, id);
    }
});

Deno.test("boomerang: every endpoint settles its own hit at its list price, claim and fold agreeing", async () => {
    for (const id of await ids()) {
        const unit = await testSealedUnit(id);
        const fixture = await loadFixture(hitFixtureOf(id));
        const result = await runEndpoint({
            unit,
            input: inputFor(id),
            mode: "replay",
            fixture,
        });
        assertEquals(result.httpStatus, 200, id);
        assertEquals(result.isProviderError, false, id);
        // Boomerang's own `creditsUsed` claim WINS and equals the fold at
        // the doc's rate — no `mismatch` key (zUsage is strict, so
        // deep-equality proves its absence)
        assertEquals(result.usage, {
            credits: { default: PRICE[id] },
            evidence: { RESULT: 1 },
        }, id);
        const output = result.output as Record<string, Json>;
        assertEquals(output.status, "Completed", id);
        assertEquals(output.found, 1, id);
        assert(Array.isArray(output.outputJson), id);
        // the meter is consolidated out, and nothing internal travels
        assertEquals("creditsUsed" in output, false, id);
        const keys = keysDeep(output);
        for (const k of STRIPPED) assert(!keys.has(k), `${id}: ${k} leaked`);
    }
});

Deno.test("boomerang: a MISS is a successful, free run on every endpoint", async () => {
    const fixture = await loadFixture(`${HERE}fixtures/miss.json`);
    for (const id of await ids()) {
        const unit = await testSealedUnit(id);
        const result = await runEndpoint({
            unit,
            input: inputFor(id),
            mode: "replay",
            fixture,
        });
        assertEquals(result.httpStatus, 200, id);
        assertEquals(result.isProviderError, false, id);
        // creditsUsed 0 prunes to an empty claim; evidence still says 0
        assertEquals(result.usage, {
            credits: {},
            evidence: { RESULT: 0 },
        }, id);
        // one still-queued tick, then the answer
        assertEquals(result.timing.attempts, 2, id);
        const output = result.output as Record<string, Json>;
        assertEquals(output.found, 0, id);
        const keys = keysDeep(output);
        for (const k of STRIPPED) assert(!keys.has(k), `${id}: ${k} leaked`);
        // the record itself still travels
        const record = (output.outputJson as Record<string, Json>[])[0];
        assertEquals(record.first_name, "Patrick", id);
    }
});

Deno.test("boomerang: an Issue is a zero-billed 502 that relays Boomerang's message", async () => {
    const fixture = await loadFixture(`${HERE}fixtures/issue.json`);
    for (const id of await ids()) {
        const unit = await testSealedUnit(id);
        const result = await runEndpoint({
            unit,
            input: inputFor(id),
            mode: "replay",
            fixture,
        });
        assertEquals(result.httpStatus, 502, id);
        assertEquals(result.isProviderError, true, id);
        assertEquals(result.usage, { credits: {}, evidence: {} }, id);
        assertEquals(
            (result.output as Record<string, Json>).errorMessage,
            "The lookup could not be completed.",
            id,
        );
    }
});

Deno.test("boomerang: a rejected submit is DATA — zero usage, nothing polled", async () => {
    const fixture = await loadFixture(`${HERE}fixtures/start-rejected.json`);
    for (const id of await ids()) {
        const unit = await testSealedUnit(id);
        const result = await runEndpoint({
            unit,
            input: inputFor(id),
            mode: "replay",
            fixture,
        });
        assertEquals(result.httpStatus, 401, id);
        assertEquals(result.isProviderError, true, id);
        assertEquals(result.usage, { credits: {}, evidence: {} }, id);
        assertEquals(result.output, {
            error: {
                code: "INVALID_API_KEY",
                message: "API key not found or revoked.",
            },
        }, id);
        assertEquals(result.timing.attempts, 0, id);
    }
});

Deno.test("boomerang: a submit still in progress under the same Idempotency-Key is retried, not settled", async () => {
    const fixture = await loadFixture(
        `${HERE}fixtures/start-in-progress.json`,
    );
    const unit = await testSealedUnit("boomerang#linkedin/profile");
    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: inputFor("boomerang#linkedin/profile"),
                mode: "replay",
                fixture,
            }),
        Error,
        "still in progress",
    );
});

Deno.test("boomerang: bodies Boomerang would refuse are rejected before the wire", async () => {
    const fixture = await loadFixture(`${HERE}fixtures/miss.json`);
    const rejected: Record<string, Json[]> = {
        "boomerang#linkedin/profile": [{}, { input: "" }, {
            input: "https://www.linkedin.com/in/x",
            type: "enrichment.profiles.single",
        }],
        "boomerang#email/find": [
            { firstName: "Satya", lastName: "Nadella" },
            { firstName: "", lastName: "Nadella", domain: "microsoft.com" },
            { firstName: "Satya", lastName: "Nadella", domain: "ms" },
        ],
        "boomerang#phone/find": [
            { input: "https://www.linkedin.com/in/x" },
            {
                input: "https://www.linkedin.com/in/x",
                options: { region: "us-only" },
            },
        ],
    };
    for (const [id, bodies] of Object.entries(rejected)) {
        const unit = await testSealedUnit(id);
        for (const body of bodies) {
            await assertRejects(
                () =>
                    runEndpoint({
                        unit,
                        input: { body },
                        mode: "replay",
                        fixture,
                    }),
                Error,
                "INVALID_INPUT",
                `${id} ${JSON.stringify(body)}`,
            );
        }
    }
});

Deno.test({
    name:
        "boomerang live: the person-profile test target is found and charged at list price",
    ignore: liveSkip("boomerang"),
    fn: async () => {
        const id = "boomerang#linkedin/profile";
        const unit = await testSealedUnit(id);
        const result = await runEndpoint({
            unit,
            input: inputFor(id),
            mode: "live",
        });
        assertEquals(result.httpStatus, 200);
        assertEquals(result.usage.credits, { default: PRICE[id] });
    },
});
