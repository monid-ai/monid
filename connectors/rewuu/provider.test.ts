import { assert, assertEquals, assertMatch, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    estimateEndpoint,
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";
import { directTransport, Engine } from "@monid/connector-engine";

/**
 * The rewuu provider suite. It holds what is true across the ten docs (the
 * identity set, the one bearer inject, the FREE billing model, what goes on
 * the wire) and each endpoint's replay, because the docs share one shape
 * and ten near-identical test files would prove the same thing ten times
 * (the litescrape D6 layout).
 *
 * BILLING: BYOK. The caller's own Rewuu key draws on the business's own
 * plan, so every doc is FREE and the suite pins that as a literal; a future
 * paid model must say so here.
 *
 * No Rewuu key is held in this repo. Every fixture is synthetic, shaped
 * after https://rewuu.com/docs/api as read on 2026-12-12.
 */

const FIXTURES = fromFileUrl(new URL("./fixtures/", import.meta.url));
const BASE = "https://rewuu.com/api/rest/v1";
const KEY = "test-key";
const FORM_ID = "2b9e7c1f-4d5a-4e8b-a3c6-7f0d1e2b9a58";
const CONVERSATION_ID = "6f1d2c4a-8b3e-4f7a-9c21-5d0e8a7b3f14";
const MISSING_FORM_ID = "00000000-0000-4000-8000-000000000000";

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

const rewuuIds = async (): Promise<string[]> =>
    Object.keys((await testBundle()).endpoints)
        .filter((id) => id.startsWith("rewuu#"))
        .sort();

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
        assertEquals(
            JSON.stringify(doc.usage.estimate),
            empty,
            doc.id,
        );
        assertEquals(
            JSON.stringify(doc.usage.evidence),
            empty,
            doc.id,
        );
        assertEquals(doc.usage.consolidate, undefined, doc.id);
        // no static credential material anywhere in the doc
        const serialized = JSON.stringify(doc);
        assert(!serialized.includes("rwu_"), doc.id);
        assert(!serialized.includes(KEY), doc.id);
    }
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
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
});

Deno.test("rewuu#events: POST requires the body and sends the run's key", async () => {
    const body = {
        form_id: FORM_ID,
        type: "visit.completed",
        details: { visit: "Breakfast at the cafe" },
        references: { visit_id: "visit_42" },
    };
    const [seen] = await wire("rewuu#events", { body }, [{
        status: 200,
        body: { started: false, repeat: true },
    }]);
    assertEquals(seen.method, "POST");
    assertEquals(seen.url, `${BASE}/events`);
    assertEquals(seen.body, body);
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

Deno.test("rewuu#me: replays the business and its scopes", async () => {
    const fixture = await loadFixture(`${FIXTURES}synthetic-me.json`);
    const result = await runEndpoint({
        unit: await testSealedUnit("rewuu#me"),
        input: {},
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test("rewuu#forms: a page keeps its cursor and both forms", async () => {
    const fixture = await loadFixture(`${FIXTURES}synthetic-forms-page.json`);
    const result = await runEndpoint({
        unit: await testSealedUnit("rewuu#forms"),
        input: { queryParams: { limit: 2 } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    const page = result.output as Record<string, Json>;
    assertEquals((page.data as Json[]).length, 2);
    assertEquals(page.next_cursor, "cursor-synthetic-2");
    assertEquals(
        ((page.data as Json[])[0] as Record<string, Json>).product,
        "feedback",
    );
});

Deno.test("rewuu#forms/{form_id}: one form with its link and rule sets", async () => {
    const fixture = await loadFixture(`${FIXTURES}synthetic-form.json`);
    const result = await runEndpoint({
        unit: await testSealedUnit("rewuu#forms/{form_id}"),
        input: { pathParams: { form_id: FORM_ID } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    const form = result.output as Record<string, Json>;
    assertEquals(form.id, FORM_ID);
    assertEquals(form.link, "https://rewuu.com/f/M4o34z9b");
    const rules = form.rules as Record<string, Json>;
    assertEquals((rules.sets as Json[]).length, 1);
    assertEquals((rules.excluded_sets as Json[]).length, 1);
});

Deno.test("rewuu#forms/options: the choices parse by id and name", async () => {
    const fixture = await loadFixture(`${FIXTURES}synthetic-form-options.json`);
    const result = await runEndpoint({
        unit: await testSealedUnit("rewuu#forms/options"),
        input: {},
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    const options = result.output as Record<string, Json>;
    assertEquals((options.opening_question_languages as Json[]).length, 2);
    assertEquals((options.tones as Json[]).length, 3);
    assertEquals((options.customer_name_formats as Json[]).length, 2);
    assertEquals((options.rule_sets as Json[]).length, 1);
});

Deno.test("rewuu#forms/create: 201 is success and the link comes back", async () => {
    const fixture = await loadFixture(`${FIXTURES}synthetic-form-created.json`);
    const result = await runEndpoint({
        unit: await testSealedUnit("rewuu#forms/create"),
        input: {
            body: {
                name: "Cafe visits",
                purpose: "How guests found their visit",
            },
        },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 201);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(
        (result.output as Record<string, Json>).link,
        "https://rewuu.com/f/M4o34z9b",
    );
});

Deno.test("rewuu#events: a started conversation carries its link and expiry", async () => {
    const fixture = await loadFixture(
        `${FIXTURES}synthetic-event-started.json`,
    );
    const result = await runEndpoint({
        unit: await testSealedUnit("rewuu#events"),
        input: {
            body: {
                form_id: FORM_ID,
                type: "visit.completed",
                details: { visit: "Breakfast at the cafe" },
            },
        },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    const out = result.output as Record<string, Json>;
    assertEquals(out.started, true);
    const conversation = out.conversation as Record<string, Json>;
    assertEquals(conversation.expires_at, "2026-12-26T10:15:00.000Z");
});

Deno.test("rewuu#events: repeat protection answers started false", async () => {
    const fixture = await loadFixture(`${FIXTURES}synthetic-event-repeat.json`);
    const result = await runEndpoint({
        unit: await testSealedUnit("rewuu#events"),
        input: {
            body: {
                form_id: FORM_ID,
                type: "visit.completed",
                details: "Breakfast at the cafe",
            },
        },
        mode: "replay",
        fixture,
    });
    assertEquals(result.output, { started: false, repeat: true });
});

Deno.test("rewuu#individual-links: a current link keeps its notice id", async () => {
    const fixture = await loadFixture(
        `${FIXTURES}synthetic-individual-links.json`,
    );
    const result = await runEndpoint({
        unit: await testSealedUnit("rewuu#individual-links"),
        input: { queryParams: { form_id: FORM_ID } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    const data = (result.output as Record<string, Json>).data as Json[];
    assertEquals(data.length, 1);
    assertEquals(
        (data[0] as Record<string, Json>).id,
        "1e7b9d3c-5a2f-4c8e-b6d0-8f4a2c9e1b73",
    );
});

Deno.test("rewuu#conversations: a page keeps its cursor and both conversations", async () => {
    const fixture = await loadFixture(
        `${FIXTURES}synthetic-conversations-page.json`,
    );
    const result = await runEndpoint({
        unit: await testSealedUnit("rewuu#conversations"),
        input: { queryParams: { limit: 2 } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    const page = result.output as Record<string, Json>;
    assertEquals((page.data as Json[]).length, 2);
    assertEquals(page.next_cursor, "cursor-synthetic-2");
});

Deno.test("rewuu#conversations/{conversation_id}: every question and answer", async () => {
    const fixture = await loadFixture(`${FIXTURES}synthetic-conversation.json`);
    const result = await runEndpoint({
        unit: await testSealedUnit("rewuu#conversations/{conversation_id}"),
        input: { pathParams: { conversation_id: CONVERSATION_ID } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    const conversation = result.output as Record<string, Json>;
    assertEquals(conversation.id, CONVERSATION_ID);
    assertEquals((conversation.messages as Json[]).length, 4);
    assertEquals(conversation.customer, null);
});

Deno.test("rewuu#withdrawals: ids and times only, with a cursor", async () => {
    const fixture = await loadFixture(
        `${FIXTURES}synthetic-withdrawals-page.json`,
    );
    const result = await runEndpoint({
        unit: await testSealedUnit("rewuu#withdrawals"),
        input: { queryParams: { limit: 2 } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    const page = result.output as Record<string, Json>;
    assertEquals((page.data as Json[]).length, 2);
    assertEquals(page.next_cursor, "cursor-synthetic-2");
});

Deno.test("rewuu#forms/{form_id}: a 404 is provider data and bills nothing", async () => {
    const fixture = await loadFixture(
        `${FIXTURES}synthetic-form-not-found.json`,
    );
    const result = await runEndpoint({
        unit: await testSealedUnit("rewuu#forms/{form_id}"),
        input: { pathParams: { form_id: MISSING_FORM_ID } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 404);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, fixture.calls[0].res.body);
});

const rejects = async (id: string, input: RunInput) =>
    await assertRejects(
        async () => await estimateEndpoint(await testSealedUnit(id), input),
        Error,
        "INVALID_INPUT",
        JSON.stringify(input),
    );

Deno.test("rewuu: the input gates refuse what the API refuses", async () => {
    await rejects("rewuu#forms/create", {
        body: { name: "x".repeat(61), purpose: "p" },
    });
    await rejects("rewuu#forms/create", {
        body: { name: "Cafe visits", purpose: "p", responseLimit: 10 },
    });
    await rejects("rewuu#forms", { queryParams: { limit: 0 } });
    await rejects("rewuu#forms", { queryParams: { limit: 101 } });
    await rejects("rewuu#forms/{form_id}", {
        pathParams: { form_id: "not-a-uuid" },
    });
    await rejects("rewuu#events", {
        body: { form_id: FORM_ID, type: ".bad", details: "x" },
    });
    await rejects("rewuu#events", {
        body: { form_id: FORM_ID, type: "visit.completed" },
    });
    await rejects("rewuu#conversations", {
        queryParams: { since: "yesterday" },
    });
});
