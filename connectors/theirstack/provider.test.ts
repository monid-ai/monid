import { assertEquals } from "@std/assert";
import type { RunInput } from "@shared/core";
import { estimateEndpoint, testBundle, testSealedUnit } from "@shared/testing";
import { directTransport, Engine } from "@monid/connector-engine";

/**
 * Provider-wide facts, once (the per-endpoint suites cover each doc's own
 * behaviour): the identity set, the hooks every doc shares, the rate card,
 * and what goes on the wire, which replay cannot show because it never
 * records request headers and never compares request bodies.
 */

const THEIRSTACK_IDS = [
    "theirstack#v0/catalog/keywords",
    "theirstack#v0/catalog/locations",
    "theirstack#v1/companies/buying_intents",
    "theirstack#v1/companies/search",
    "theirstack#v1/companies/search/count",
    "theirstack#v1/companies/technologies",
    "theirstack#v1/jobs/search",
    "theirstack#v1/jobs/search/count",
];
const BASE = "https://api.theirstack.com";
const KEY = "TS_TESTKEY0123456789";
const DATE = { posted_at_max_age_days: 7 };
const STRIPE = { company_domain: "stripe.com" };

type Sent = { method: string; url: string; headers: Headers; body: unknown };

/** Run one endpoint against a fetch that answers `body` and return the
 *  request the engine sent. */
const wire = async (id: string, input: RunInput, body: unknown) => {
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
            return Promise.resolve(
                new Response(JSON.stringify(body), {
                    status: 200,
                    headers: { "content-type": "application/json" },
                }),
            );
        },
    });
    const engine = new Engine({ transport });
    const loaded = await engine.load(await testSealedUnit(id));
    await loaded.run(input);
    return seen;
};

Deno.test("theirstack docs: eight ids, one inject and one error digest", async () => {
    const bundle = await testBundle();
    const ids = Object.keys(bundle.endpoints)
        .filter((id) => id.startsWith("theirstack#"))
        .sort();
    assertEquals(ids, THEIRSTACK_IDS);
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

Deno.test("theirstack: the rate card, in API credits, for the smallest call of each endpoint", async () => {
    // theirstack.com/en/docs/pricing/credits (2026-12-07): 1 credit a job,
    // 3 a company or company lookup, 1 a count that matches, catalogs free.
    const cases: [string, RunInput, Record<string, number>][] = [
        ["theirstack#v1/jobs/search", { body: { ...DATE, limit: 1 } }, {
            default: 1,
        }],
        ["theirstack#v1/jobs/search/count", { body: DATE }, { default: 1 }],
        ["theirstack#v1/companies/search", { body: { limit: 1 } }, {
            default: 3,
        }],
        ["theirstack#v1/companies/search/count", { body: {} }, {
            default: 1,
        }],
        ["theirstack#v1/companies/technologies", { body: STRIPE }, {
            default: 3,
        }],
        ["theirstack#v1/companies/buying_intents", { body: STRIPE }, {
            default: 3,
        }],
        ["theirstack#v0/catalog/keywords", { queryParams: { q: "snow" } }, {}],
        ["theirstack#v0/catalog/locations", {
            queryParams: { name: "Austin" },
        }, {}],
    ];
    assertEquals(cases.map(([id]) => id).sort(), THEIRSTACK_IDS);
    for (const [id, input, credits] of cases) {
        const estimate = await estimateEndpoint(
            await testSealedUnit(id),
            input,
        );
        assertEquals(estimate.credits, credits, id);
    }
});

Deno.test("theirstack: the key travels as `Authorization: Bearer`, and the search body as sent with the page size", async () => {
    const [request] = await wire(
        "theirstack#v1/jobs/search",
        { body: { job_title_or: ["Data Engineer"], ...DATE } },
        { metadata: {}, data: [] },
    );
    assertEquals(request.method, "POST");
    assertEquals(request.url, `${BASE}/v1/jobs/search`);
    assertEquals(request.headers.get("authorization"), `Bearer ${KEY}`);
    assertEquals(request.body, {
        job_title_or: ["Data Engineer"],
        ...DATE,
        limit: 25,
    });
});

Deno.test("theirstack#v0/catalog/keywords: a GET with a repeated key per array value, and no body", async () => {
    const [request] = await wire(
        "theirstack#v0/catalog/keywords",
        {
            queryParams: {
                q: "data",
                keyword_type_not: ["technology", "software_product"],
            },
        },
        { data: [], metadata: { total_results: 0, page: 0, limit: 25 } },
    );
    assertEquals(request.method, "GET");
    assertEquals(
        request.url,
        `${BASE}/v0/catalog/keywords?q=data&keyword_type_not=technology&keyword_type_not=software_product&limit=25`,
    );
    assertEquals(request.body, undefined);
});
