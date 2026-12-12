import { assert, assertEquals, assertMatch } from "@std/assert";
import type { RunInput } from "@shared/core";
import { testBundle, testSealedUnit } from "@shared/testing";
import { directTransport, Engine } from "@monid/connector-engine";

/**
 * The rewuu provider suite: what is true across the ten docs (the identity
 * set, the one bearer inject, the FREE billing model, the shared lifecycle
 * start, and the wire facts replay cannot show). Each endpoint's own happy,
 * provider-error, schema-gate and live cases live in its
 * `endpoint.test.ts` (the fixed sync-provider parts).
 *
 * BILLING: BYOK. The caller's own Rewuu key draws on the business's own
 * plan, so every doc is FREE and the suite pins that as a literal; a future
 * paid model must say so here.
 *
 * No Rewuu key is held in this repo. Every fixture is synthetic, shaped
 * after https://rewuu.com/docs/api as read on 2026-12-12.
 */

const BASE = "https://rewuu.com/api/rest/v1";
const KEY = "test-key";
const FORM_ID = "2b9e7c1f-4d5a-4e8b-a3c6-7f0d1e2b9a58";

const IDS = [
    "rewuu#conversations",
    "rewuu#conversations/{conversation_id}",
    "rewuu#events",
    "rewuu#forms",
    "rewuu#forms/create",
    "rewuu#forms/options",
    "rewuu#forms/{form_id}",
    "rewuu#individual-links",
    "rewuu#me",
    "rewuu#withdrawals",
].sort();

type Sent = { method: string; url: string; headers: Headers; body: unknown };

/** An engine whose fetch answers `responses` in order and records every
 *  request it was asked to send, so the wire facts replay cannot show
 *  (request headers, request bodies) are asserted directly. */
const fake = (responses: Array<{ status: number; body: unknown }>) => {
    const seen: Sent[] = [];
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
            return Promise.resolve(
                new Response(JSON.stringify(next.body), {
                    status: next.status,
                    headers: { "content-type": "application/json" },
                }),
            );
        },
    });
    const engine = new Engine({
        transport: {
            execute: (request) => transport.execute(request),
        },
    });
    return { engine, seen };
};

/** Run one endpoint to its end and return every request it sent. */
const wire = async (
    id: string,
    input: RunInput,
    responses: Array<{ status: number; body: unknown }>,
) => {
    const { engine, seen } = fake(responses);
    const loaded = await engine.load(await testSealedUnit(id));
    await loaded.run(input);
    return seen;
};

/** Start one POST with a HOST-SUPPLIED run identity and return the key. */
const keyFor = async (
    id: string,
    input: RunInput,
    runId: string,
): Promise<string> => {
    const { engine, seen } = fake([{ status: 200, body: {} }]);
    const loaded = await engine.load(await testSealedUnit(id));
    await loaded.start(input, { runId });
    return seen[0].headers.get("idempotency-key") ?? "";
};

const rewuuIds = async (): Promise<string[]> =>
    Object.keys((await testBundle()).endpoints)
        .filter((id) => id.startsWith("rewuu#"))
        .sort();

const CREATE_INPUT = {
    body: { name: "Cafe visits", purpose: "How guests found their visit" },
};
const EVENT_INPUT = {
    body: {
        form_id: FORM_ID,
        type: "visit.completed",
        details: { visit: "Breakfast at the cafe" },
    },
};

Deno.test("rewuu: the ten identities are exact", async () => {
    assertEquals(await rewuuIds(), IDS);
});

Deno.test("rewuu: one host, one bearer inject, FREE on every doc, no cell in the account", async () => {
    const bundle = await testBundle();
    const docs = IDS.map((id) => bundle.endpoints[id]);
    const inject = JSON.stringify(docs[0].auth.inject);
    const empty = JSON.stringify(docs[0].usage.estimate);
    for (const doc of docs) {
        assert(doc.request.url.startsWith(`${BASE}/`), doc.id);
        assertEquals(doc.request.headers, undefined, doc.id);
        assertEquals(JSON.stringify(doc.auth.inject), inject, doc.id);
        assertEquals(doc.usage.model.kind, "FREE", doc.id);
        // the compiler's one lawful empty fn, shared by estimate and settle
        assertEquals(JSON.stringify(doc.usage.estimate), empty, doc.id);
        assertEquals(JSON.stringify(doc.usage.evidence), empty, doc.id);
        assertEquals(doc.usage.consolidate, undefined, doc.id);
        // no static credential material anywhere in the doc
        const serialized = JSON.stringify(doc);
        assert(!serialized.includes("rwu_"), doc.id);
        assert(!serialized.includes(KEY), doc.id);
    }
});

Deno.test("rewuu: both POSTs share ONE lifecycle start fn", async () => {
    const bundle = await testBundle();
    const create = bundle.endpoints["rewuu#forms/create"];
    const events = bundle.endpoints["rewuu#events"];
    assertEquals(
        create.lifecycle?.start?.$fn.key,
        events.lifecycle?.start?.$fn.key,
    );
});

Deno.test("rewuu: the key travels as Authorization: Bearer on a GET", async () => {
    const [seen] = await wire("rewuu#me", {}, [{
        status: 200,
        body: { business: { id: "b-1", name: "Example" }, scopes: [] },
    }]);
    assertEquals(seen.method, "GET");
    assertEquals(seen.url, `${BASE}/me`);
    assertEquals(seen.headers.get("authorization"), `Bearer ${KEY}`);
});

Deno.test("rewuu#forms/create: POST carries the body and a UUID Idempotency-Key", async () => {
    const body = {
        name: "Cafe visits",
        purpose: "How guests found their visit",
    };
    const [seen] = await wire("rewuu#forms/create", { body }, [{
        status: 201,
        body: {
            id: FORM_ID,
            product: "feedback",
            link: "https://rewuu.com/f/x",
        },
    }]);
    assertEquals(seen.method, "POST");
    assertEquals(seen.url, `${BASE}/forms`);
    assertEquals(seen.body, body);
    assertEquals(seen.headers.get("authorization"), `Bearer ${KEY}`);
    assertMatch(
        seen.headers.get("idempotency-key") ?? "",
        /^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
});

Deno.test("rewuu#events: POST requires the body and sends the run's key", async () => {
    const [seen] = await wire("rewuu#events", EVENT_INPUT, [{
        status: 200,
        body: { started: false, repeat: true },
    }]);
    assertEquals(seen.method, "POST");
    assertEquals(seen.url, `${BASE}/events`);
    assertEquals(seen.body, EVENT_INPUT.body);
    assertMatch(seen.headers.get("idempotency-key") ?? "", /^[0-9a-f-]{36}$/i);
});

Deno.test("rewuu#forms/{form_id}: the id goes in the path", async () => {
    const [seen] = await wire(
        "rewuu#forms/{form_id}",
        { pathParams: { form_id: FORM_ID } },
        [{
            status: 404,
            body: { error: { code: "not_found", message: "No such form." } },
        }],
    );
    assertEquals(seen.method, "GET");
    assertEquals(seen.url, `${BASE}/forms/${FORM_ID}`);
});

Deno.test("rewuu: Idempotency-Key is RFC 9562 UUIDv5 of the run identity (known vectors)", async () => {
    // Python: uuid.uuid5(uuid.NAMESPACE_DNS, name) — the public reference.
    assertEquals(
        await keyFor("rewuu#forms/create", CREATE_INPUT, "order-42"),
        "9383347e-489a-591a-bf01-4299b7f6e6e1",
    );
    assertEquals(
        await keyFor("rewuu#forms/create", CREATE_INPUT, "run 42"),
        "bc9644d1-91eb-5e93-a6f2-99e828023916",
    );
    assertEquals(
        await keyFor("rewuu#forms/create", CREATE_INPUT, "café visit 42"),
        "64c0f62c-c3e0-5a4a-a4b7-dbce391aa67a",
    );
});

Deno.test("rewuu: the same host run id keeps the same key; different runs differ", async () => {
    const first = await keyFor("rewuu#events", EVENT_INPUT, "order 42");
    const retry = await keyFor("rewuu#events", EVENT_INPUT, "order 42");
    const other = await keyFor("rewuu#events", EVENT_INPUT, "order 43");
    assertEquals(first, retry);
    assert(first !== other);
    assertMatch(
        first,
        /^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
});

Deno.test("rewuu: both POSTs derive one key from one run identity", async () => {
    assertEquals(
        await keyFor("rewuu#forms/create", CREATE_INPUT, "host-run-7"),
        await keyFor("rewuu#events", EVENT_INPUT, "host-run-7"),
    );
});
