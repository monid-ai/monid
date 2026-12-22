import { assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";
import { directTransport, Engine } from "@monid/connector-engine";

const HERE = fromFileUrl(new URL("./", import.meta.url));

/**
 * Village's PUBLISHED draw per endpoint — the price sheet,
 * https://docs.village.ai/api-reference/price-sheet (checked 2026-12-22;
 * 1 credit = $0.02): searches 2 credits per 10 results (ceil(results / 5)),
 * a real-time enrich 1, an email found 1, a person found from an email 1
 * plus 1 for the real-time profile, a people finder 2 per 10 people
 * (ceil(people / 5)), an overlap found 1.
 *
 * Village declares NO `usage.consolidate`: a synchronous response carries
 * no meter, so the DERIVED fold is the settled answer on every run and no
 * `mismatch` key can appear. This table is therefore the only thing
 * standing between a typo and a wrong bill — written as LITERALS on
 * purpose (clay D7a): deriving them from each doc's own model would make
 * the test a tautology. A new endpoint must state its row here.
 */
const RATE: Record<
    string,
    { fixture: string; input: RunInput; usage: Record<string, unknown> }
> = {
    "village#v2/people/search": {
        fixture: "endpoints/people-search/fixtures/synthetic-happy.json",
        input: {
            body: {
                prompt: "engineering leaders at Northwind Analytics",
                limit: 3,
            },
        },
        // 3 results → ceil(3 / 5) = 1 credit
        usage: { credits: { default: 1 }, evidence: { RESULT: 3 } },
    },
    "village#v2/companies/search": {
        fixture: "endpoints/companies-search/fixtures/synthetic-happy.json",
        input: { body: { prompt: "analytics companies in Europe", limit: 2 } },
        usage: { credits: { default: 1 }, evidence: { RESULT: 2 } },
    },
    "village#v2/people/enrich": {
        fixture: "endpoints/people-enrich/fixtures/synthetic-happy.json",
        input: {
            body: {
                linkedin_url: "https://www.linkedin.com/in/alex-sample-example",
                mode: "realtime_only",
            },
        },
        usage: { credits: { default: 1 }, evidence: { RESULT: 1 } },
    },
    "village#v2/companies/enrich": {
        fixture: "endpoints/companies-enrich/fixtures/synthetic-happy.json",
        input: { body: { domain: "example.com", mode: "realtime_only" } },
        usage: { credits: { default: 1 }, evidence: { RESULT: 1 } },
    },
    "village#v2/people/enrich/emails": {
        fixture: "endpoints/people-enrich-emails/fixtures/synthetic-happy.json",
        input: {
            body: {
                linkedin_url: "https://www.linkedin.com/in/alex-sample-example",
            },
        },
        usage: { credits: { default: 1 }, evidence: { RESULT: 1 } },
    },
    "village#v2/people/overlap": {
        fixture: "fixtures/synthetic-overlap.json",
        input: {
            body: {
                person_a_linkedin_url:
                    "https://www.linkedin.com/in/alex-sample-example",
                person_b_linkedin_url:
                    "https://www.linkedin.com/in/robin-placeholder-example",
            },
        },
        usage: { credits: { default: 1 }, evidence: { RESULT: 1 } },
    },
    "village#v2/people/enrich/by-email": {
        fixture:
            "endpoints/people-enrich-by-email/fixtures/synthetic-happy.json",
        input: {
            body: { email: "alex.sample@example.com", mode: "realtime_only" },
        },
        usage: {
            credits: { default: 2 },
            evidence: { person: 1, realtime_profile: 1 },
        },
    },
};

/** The ten finders share one answer page: 3 people, ceil(3 / 5) = 1. */
const COMPANY = { company_domain: "example.com", limit: 3 };
const PERSON = "https://www.linkedin.com/in/alex-sample-example";
const FINDER_BODIES: Record<string, Record<string, Json>> = {
    employees: COMPANY,
    "decision-makers": COMPANY,
    "hiring-managers": { ...COMPANY, department: "Sales" },
    recruiters: COMPANY,
    founders: COMPANY,
    "former-employees": COMPANY,
    students: { school: "MIT", limit: 3 },
    alumni: { school: "MIT", limit: 3 },
    colleagues: { linkedin_url: PERSON, limit: 3 },
    find: { filters: { companyDomain: ["example.com"] }, limit: 3 },
};
for (const [path, body] of Object.entries(FINDER_BODIES)) {
    RATE[`village#v2/people/${path}`] = {
        fixture: "fixtures/synthetic-finder-page.json",
        input: { body },
        usage: { credits: { default: 1 }, evidence: { RESULT: 3 } },
    };
}

const villageIds = async (): Promise<string[]> => {
    const bundle = await testBundle();
    return Object.keys(bundle.endpoints)
        .filter((id) => id.startsWith("village#"))
        .sort();
};

Deno.test("village: the literal rate table covers exactly the compiled endpoints", async () => {
    const ids = await villageIds();
    assertEquals(ids.length, 17);
    assertEquals(ids, Object.keys(RATE).sort());
});

Deno.test("village: every endpoint's happy run folds to its published draw", async () => {
    for (const [id, { fixture: file, input, usage }] of Object.entries(RATE)) {
        const unit = await testSealedUnit(id);
        const fixture = await loadFixture(
            `${HERE}${file}`,
        );
        const result = await runEndpoint({
            unit,
            input,
            mode: "replay",
            fixture,
        });
        assertEquals(result.httpStatus, 200, id);
        assertEquals(result.isProviderError, false, id);
        assertEquals(result.usage, usage, id);
    }
});

Deno.test("village: one auth fn, no vendor meter, the shared mode fns intern", async () => {
    const bundle = await testBundle();
    const ids = await villageIds();
    const first = bundle.endpoints[ids[0]];
    for (const id of ids) {
        const doc = bundle.endpoints[id];
        assertEquals(doc.auth.inject.$fn.key, first.auth.inject.$fn.key, id);
        assertEquals(doc.usage.consolidate, undefined, id);
        assertEquals(doc.output.fromError, undefined, id);
        assertEquals(doc.request.method, "POST", id);
        assertEquals(
            doc.request.url,
            `https://api.village.ai/${id.split("#")[1]}`,
            id,
        );
        // one pool, Village credits
        assertEquals(Object.keys(doc.usage.credits), ["default"], id);
    }
    // the two searches share one estimate, one evidence and one toRequest
    const people = bundle.endpoints["village#v2/people/search"];
    const companies = bundle.endpoints["village#v2/companies/search"];
    assertEquals(
        people.usage.estimate.$fn.key,
        companies.usage.estimate.$fn.key,
    );
    assertEquals(
        people.usage.evidence.$fn.key,
        companies.usage.evidence.$fn.key,
    );
    assertEquals(
        people.input.toRequest?.$fn.key,
        companies.input.toRequest?.$fn.key,
    );
    // the two mode-priced enrichments state one text for both estimate
    // and evidence
    const person = bundle.endpoints["village#v2/people/enrich"];
    const company = bundle.endpoints["village#v2/companies/enrich"];
    assertEquals(person.usage.estimate.$fn.key, person.usage.evidence.$fn.key);
    assertEquals(person.usage.evidence.$fn.key, company.usage.evidence.$fn.key);
    // only company search reshapes its output (the warmth strip)
    for (const id of ids) {
        assertEquals(
            bundle.endpoints[id].output.fromResponse !== undefined,
            id === "village#v2/companies/search",
            id,
        );
    }
});

/** An engine whose fetch answers one canned 200 and records what was
 *  sent — replay cannot show this: it never records request headers and
 *  never compares request bodies. */
const wire = async (id: string, input: RunInput, answer: unknown) => {
    const seen: { url: string; headers: Headers; body: unknown }[] = [];
    const engine = new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "vlg_TESTKEY" }),
            fetch: (target, init) => {
                seen.push({
                    url: target instanceof Request
                        ? target.url
                        : String(target),
                    headers: new Headers(init?.headers),
                    body: init?.body
                        ? JSON.parse(String(init.body))
                        : undefined,
                });
                return Promise.resolve(
                    new Response(JSON.stringify(answer), {
                        status: 200,
                        headers: { "content-type": "application/json" },
                    }),
                );
            },
        }),
    });
    const loaded = await engine.load(await testSealedUnit(id));
    const result = await loaded.run(input);
    return { seen, result };
};

const EMPTY_PAGE = {
    data: [],
    metadata: { request_id: "req_synthetic" },
    pagination: { cursor: null, has_next_page: false, count: 0 },
};

Deno.test("village: the key travels alone in the secret-key header", async () => {
    const { seen } = await wire(
        "village#v2/people/search",
        { body: { prompt: "x", limit: 1 } },
        EMPTY_PAGE,
    );
    assertEquals(seen.length, 1);
    assertEquals(seen[0].headers.get("secret-key"), "vlg_TESTKEY");
    assertEquals(seen[0].headers.get("authorization"), null);
});

Deno.test("village: both searches always send scope global, whatever else is sent", async () => {
    for (
        const id of ["village#v2/people/search", "village#v2/companies/search"]
    ) {
        const bodies: Record<string, Json>[] = [
            { prompt: "x", limit: 5 },
            { filters: { country: ["Germany"] }, limit: 5 },
            {
                prompt: "x",
                limit: 5,
                mode: "lookup",
                include_counts: "global",
                cursor: "next",
            },
        ];
        for (const body of bodies) {
            const { seen } = await wire(id, { body }, EMPTY_PAGE);
            assertEquals(
                seen[0].url,
                `https://api.village.ai/${id.split("#")[1]}`,
            );
            assertEquals(seen[0].body, { ...body, scope: "global" }, id);
        }
    }
});

Deno.test("village: the email lookup always skips the key owner's private contacts", async () => {
    const bodies: Record<string, Json>[] = [
        { linkedin_url: "https://www.linkedin.com/in/alex-sample-example" },
        { url: "https://www.linkedin.com/in/alex-sample-example" },
    ];
    for (const body of bodies) {
        const { seen } = await wire(
            "village#v2/people/enrich/emails",
            { body },
            { data: { email: null, emails: [], linkedin_url: "x" } },
        );
        assertEquals(seen[0].body, { ...body, search_deeper: true });
    }
});

Deno.test("village: the enrich modes reach the wire as sent", async () => {
    for (const mode of ["realtime_only", "cached_only"]) {
        const { seen } = await wire(
            "village#v2/people/enrich/by-email",
            { body: { email: "alex.sample@example.com", mode } },
            { data: {} },
        );
        assertEquals(seen[0].body, { email: "alex.sample@example.com", mode });
    }
});
