import { assertEquals, assertMatch, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    assertInputAccepted,
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";
import { directTransport, Engine } from "@monid/connector-engine";

const ID = "skael#api/enrichments/search_company";
const chains = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const BODY = {
    query: "Musterfirma",
    per_page: 1,
    filters: { legal_form: "gmbh", city: "München" },
};

const run = async (fixture: string, body: Json) =>
    runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body },
        mode: "replay",
        fixture: await loadFixture(`${chains}${fixture}`),
    });

Deno.test(`${ID} provenance: four endpoints, bearer POST, one Skael credit pool, one shared lifecycle`, async () => {
    const bundle = await testBundle();
    const ids = Object.keys(bundle.endpoints)
        .filter((id) => id.startsWith("skael#")).sort();
    assertEquals(ids, [
        "skael#api/enrichments/autocomplete_company",
        "skael#api/enrichments/get_company",
        "skael#api/enrichments/search_company",
        "skael#api/enrichments/verify_email",
    ]);
    const docs = ids.map((id) => bundle.endpoints[id]);
    const doc = bundle.endpoints[ID];
    assertEquals(doc.request.method, "POST");
    assertEquals(
        doc.request.url,
        "https://api.skael.de/api/enrichments/search_company",
    );
    assertEquals(Object.keys(doc.usage.credits), ["default"]);
    assertEquals(doc.usage.model.kind, "PER_UNIT");
    // One provider lifecycle: every doc points at the SAME fn entries.
    const starts = new Set(docs.map((d) => JSON.stringify(d.lifecycle?.start)));
    const polls = new Set(docs.map((d) => JSON.stringify(d.lifecycle?.poll)));
    assertEquals(starts.size, 1);
    assertEquals(polls.size, 1);
});

Deno.test(`${ID} wire: async submit with bearer auth and a run-derived Idempotency-Key, then a long-poll read`, async () => {
    const sent: {
        method: string;
        url: string;
        auth: string | null;
        key: string | null;
        body: unknown;
    }[] = [];
    const answers = [
        { status: 202, body: { id: 77, status: "queued" } },
        {
            status: 200,
            body: {
                id: 77,
                status: "completed",
                output: { results: [] },
                credits_cost: 0,
            },
        },
    ];
    const engine = new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "eak_test" }),
            fetch: (input, init) => {
                const headers = new Headers(init?.headers);
                sent.push({
                    method: init?.method ?? "GET",
                    url: String(input instanceof Request ? input.url : input),
                    auth: headers.get("authorization"),
                    key: headers.get("idempotency-key"),
                    body: init?.body ? JSON.parse(String(init.body)) : null,
                });
                const next = answers.shift()!;
                return Promise.resolve(
                    new Response(JSON.stringify(next.body), {
                        status: next.status,
                        headers: { "content-type": "application/json" },
                    }),
                );
            },
        }),
        sleep: () => Promise.resolve(),
    });
    const loaded = await engine.load(await testSealedUnit(ID));
    const result = await loaded.run({ body: BODY });
    assertEquals(result.httpStatus, 200);
    // run() mints a UUID run id; the key is derived from it.
    assertMatch(String(sent[0].key), /^[0-9a-f-]{36}:submit$/);
    sent[0].key = "<runId>:submit";
    assertEquals(sent, [
        {
            method: "POST",
            url: "https://api.skael.de/api/enrichments/search_company",
            auth: "Bearer eak_test",
            key: "<runId>:submit",
            body: { ...BODY, async: true },
        },
        {
            method: "GET",
            url: "https://api.skael.de/api/enrichments/77?wait=true&wait_time=10",
            auth: "Bearer eak_test",
            key: null,
            body: null,
        },
    ]);
});

Deno.test(`${ID}: a page with companies settles the 10 on Skael's receipt`, async () => {
    const result = await run("synthetic-search-found.json", BODY);
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 10 },
        evidence: { CREDIT: 10 },
    });
    const output = result.output as Record<string, unknown>;
    assertEquals(output.status, "completed");
    assertEquals("credits_cost" in output, false);
    const results = (output.output as { results: { company_id: string }[] })
        .results;
    assertEquals(results[0].company_id, "DE-HRB-D2601-100001");
});

Deno.test(`${ID}: an empty page settles ZERO`, async () => {
    const result = await run("synthetic-search-empty.json", {
        query: "Nichtvorhanden",
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, { credits: {}, evidence: { CREDIT: 0 } });
});

Deno.test(`${ID} estimate: the 10-credit ceiling of one page`, async () => {
    const usage = await estimateEndpoint(await testSealedUnit(ID), {
        body: BODY,
    });
    assertEquals(usage.credits, { default: 10 });
});

Deno.test(`${ID}: the gate rejects unavailable filters and malformed values, and passes the documented ones`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${chains}synthetic-search-found.json`);
    const bad: Json[] = [
        { query: "x", filters: { register_type: "HRB" } },
        { query: "x", filters: { state: "Berlin" } },
        { query: "x", filters: { postal_code: "1067" } },
        { query: "x", filters: { status: "liquidation" } },
        { query: "x", per_page: 101 },
        { query: "x", async: true },
    ];
    for (const body of bad) {
        await assertRejects(
            () =>
                runEndpoint({ unit, input: { body }, mode: "replay", fixture }),
            Error,
            "INVALID_INPUT",
        );
    }
    await assertInputAccepted({
        unit,
        input: {
            body: {
                query: "Software",
                per_page: 10,
                filters: {
                    postal_code: "01067",
                    status: "active",
                    insolvency: "keine",
                    role: "PROKURIST",
                    capital_min: 25000,
                    industry_code: "62.01",
                },
            },
        },
        mode: "replay",
        fixture,
    });
    // The vendor accepts explicit nulls and a numeric postal code.
    await assertInputAccepted({
        unit,
        input: {
            body: {
                query: "Musterfirma",
                cursor: null,
                filters: { postal_code: 1067, city: null, status: null },
            },
        },
        mode: "replay",
        fixture,
    });
    // Descriptions survive the nullable wrapper in the compiled doc.
    const schema = JSON.stringify(unit.doc.input);
    for (const text of ["exactly five digits", "next_cursor", "WZ 2008"]) {
        assertEquals(schema.includes(text), true, text);
    }
});

Deno.test({
    name: `${ID} live: a filtered search settles on Skael's receipt`,
    ignore: liveSkip("skael"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: {
                body: {
                    query: "Siemens",
                    per_page: 2,
                    filters: { legal_form: "ag", city: "München" },
                },
            },
            mode: "live",
        });
        assertEquals(result.httpStatus, 200);
        // The live charge depends on what Skael finds; exact receipts are
        // asserted in the replay tests.
        assertEquals(typeof result.usage.evidence.CREDIT, "number");
        assertEquals(typeof result.output, "object");
    },
});
