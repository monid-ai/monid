import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";

const fixtures = fromFileUrl(new URL("./fixtures/", import.meta.url));
type Body = Record<string, Json>;

/** The ten finders that answer a page of people: a body Village accepts,
 *  and bodies the binding must refuse before the wire. */
const COMPANY_BAD: Body[] = [
    { limit: 3 },
    {
        company_domain: "example.com",
        company_linkedin_url: "northwind-analytics-example",
        limit: 3,
    },
    { company_domain: "example.com" },
    { company_domain: "example.com", limit: 0 },
    { company_domain: "example.com", limit: 101 },
    { company_domain: "example.com", limit: 3, bogus: 1 },
];
const SCHOOL_BAD: Body[] = [
    { limit: 3 },
    { school: "MIT", school_linkedin_url: "mit", limit: 3 },
    { school: "MIT" },
    { school: "MIT", degree_level: ["PhD"], limit: 3 },
];
const PERSON = "https://www.linkedin.com/in/alex-sample-example";
const FINDERS: Record<string, { good: Body[]; bad: Body[]; live: Body }> = {
    employees: {
        good: [
            { company_domain: "example.com", limit: 3 },
            {
                company_linkedin_url: "northwind-analytics-example",
                title: ["account executive"],
                department: "Sales",
                seniority: ["VP"],
                sales_region: ["EMEA"],
                min_connections: 500,
                hired_within_months: 6,
                limit: 3,
            },
        ],
        bad: [
            ...COMPANY_BAD,
            {
                company_domain: "example.com",
                department: "Sales team",
                limit: 3,
            },
        ],
        live: { company_domain: "stripe.com", limit: 1 },
    },
    "decision-makers": {
        good: [
            { company_domain: "example.com", limit: 3 },
            {
                company_domain: "example.com",
                title_tiers: [{ titles: ["vp sales"] }, {
                    titles: ["sales director"],
                }],
                limit: 3,
            },
        ],
        bad: [
            ...COMPANY_BAD,
            { company_domain: "example.com", title_tiers: [], limit: 3 },
            { company_domain: "example.com", seniority: ["VP"], limit: 3 },
        ],
        live: { company_domain: "stripe.com", limit: 1 },
    },
    "hiring-managers": {
        good: [{
            company_domain: "example.com",
            department: "Sales",
            limit: 3,
        }],
        bad: [
            ...COMPANY_BAD.map((body) => ({ department: "Sales", ...body })),
            { company_domain: "example.com", limit: 3 },
        ],
        live: { company_domain: "stripe.com", department: "Sales", limit: 1 },
    },
    recruiters: {
        good: [{ company_domain: "example.com", country: "DE", limit: 3 }],
        bad: COMPANY_BAD,
        live: { company_domain: "stripe.com", limit: 1 },
    },
    founders: {
        good: [{ company_domain: "example.com", limit: 3 }],
        bad: COMPANY_BAD,
        live: { company_domain: "stripe.com", limit: 1 },
    },
    "former-employees": {
        good: [{
            company_domain: "example.com",
            seniority: ["Director"],
            limit: 3,
        }],
        bad: COMPANY_BAD,
        live: { company_domain: "stripe.com", limit: 1 },
    },
    students: {
        good: [{
            school: "MIT",
            major: ["Computer Science"],
            graduation_year_min: 2027,
            limit: 3,
        }],
        bad: [
            ...SCHOOL_BAD,
            { school: "MIT", company_domain: "example.com", limit: 3 },
        ],
        live: { school: "MIT", limit: 1 },
    },
    alumni: {
        good: [
            { school: "MIT", limit: 3 },
            {
                school_linkedin_url:
                    "https://www.linkedin.com/school/example-university",
                company_domain: "example.com",
                degree_level: ["Master's"],
                limit: 3,
            },
        ],
        bad: SCHOOL_BAD,
        live: { school: "MIT", limit: 1 },
    },
    colleagues: {
        good: [{ linkedin_url: PERSON, title: ["engineer"], limit: 3 }],
        bad: [{ limit: 3 }, { linkedin_url: PERSON }],
        live: {
            linkedin_url: "https://www.linkedin.com/in/satyanadella",
            company_linkedin_url: "https://www.linkedin.com/company/microsoft",
            limit: 1,
        },
    },
    find: {
        good: [{ filters: { companyDomain: ["example.com"] }, limit: 3 }],
        bad: [
            { limit: 3 },
            { filters: { companyDomain: ["example.com"] } },
            { filters: { country: ["DE"] }, limit: 3, scope: "network" },
        ],
        live: { filters: { companyDomain: ["stripe.com"] }, limit: 1 },
    },
};

const run = async (path: string, body: Body, fixture: string) =>
    await runEndpoint({
        unit: await testSealedUnit(`village#v2/people/${path}`),
        input: { body },
        mode: "replay",
        fixture: await loadFixture(`${fixtures}${fixture}.json`),
    });

for (const [path, { good, bad, live }] of Object.entries(FINDERS)) {
    const ID = `village#v2/people/${path}`;

    Deno.test(`${ID}: a page bills per person, nobody and a 404 bill nothing`, async () => {
        const page = await run(path, good[0], "synthetic-finder-page");
        assertEquals(page.httpStatus, 200);
        assertEquals(page.usage, {
            credits: { default: 1 },
            evidence: { RESULT: 3 },
        });
        const nobody = await run(path, good[0], "synthetic-finder-empty");
        assertEquals(nobody.isProviderError, false);
        assertEquals(nobody.usage, { credits: {}, evidence: { RESULT: 0 } });
        const unknown = await run(path, good[0], "synthetic-finder-not-found");
        assertEquals(unknown.httpStatus, 404);
        assertEquals(unknown.isProviderError, true);
        assertEquals(unknown.usage, { credits: {}, evidence: {} });
    });

    Deno.test(`${ID}: the input gate`, async () => {
        for (const body of good) {
            const result = await run(path, body, "synthetic-finder-page");
            assertEquals(result.isProviderError, false, JSON.stringify(body));
        }
        for (const body of bad) {
            await assertRejects(
                () => run(path, body, "synthetic-finder-page"),
                Error,
                "INVALID_INPUT",
                JSON.stringify(body),
            );
        }
    });

    Deno.test({
        name: `${ID} live (gated on VILLAGE_API_KEY)`,
        ignore: liveSkip("village"),
        fn: async () => {
            const result = await runEndpoint({
                unit: await testSealedUnit(ID),
                input: { body: live },
                mode: "live",
            });
            assertEquals(
                result.isProviderError,
                false,
                JSON.stringify(result.output),
            );
            assertEquals(Object.keys(result.usage.evidence), ["RESULT"]);
        },
    });
}

Deno.test("village finders: 2 credits per 10 people, rounded up to a whole credit", async () => {
    const unit = await testSealedUnit("village#v2/people/employees");
    for (
        const [people, credits] of [[5, 1], [6, 2], [10, 2], [15, 3], [100, 20]]
    ) {
        const fixture = await loadFixture(
            `${fixtures}synthetic-finder-page.json`,
        );
        const body = fixture.calls[0].res.body as { data: Json[] };
        body.data = Array.from({ length: people }, () => body.data[0]);
        const result = await runEndpoint({
            unit,
            input: { body: { company_domain: "example.com", limit: 100 } },
            mode: "replay",
            fixture,
        });
        assertEquals(result.usage, {
            credits: { default: credits },
            evidence: { RESULT: people },
        }, String(people));
    }
});

Deno.test("village finders: one estimate and one evidence fn", async () => {
    const { endpoints } = await testBundle();
    const usages = Object.keys(FINDERS).map((path) =>
        endpoints[`village#v2/people/${path}`].usage
    );
    assertEquals(new Set(usages.map((u) => u.estimate.$fn.key)).size, 1);
    assertEquals(new Set(usages.map((u) => u.evidence.$fn.key)).size, 1);
});

const PAIR = {
    person_a_linkedin_url: PERSON,
    person_b_linkedin_url:
        "https://www.linkedin.com/in/robin-placeholder-example",
};

Deno.test("village#v2/people/overlap: billed only when the two overlapped", async () => {
    const together = await run("overlap", PAIR, "synthetic-overlap");
    assertEquals(together.usage, {
        credits: { default: 1 },
        evidence: { RESULT: 1 },
    });
    const apart = await run("overlap", PAIR, "synthetic-no-overlap");
    assertEquals(apart.isProviderError, false);
    assertEquals(apart.usage, { credits: {}, evidence: { RESULT: 0 } });
    const unknown = await run("overlap", PAIR, "synthetic-finder-not-found");
    assertEquals(unknown.isProviderError, true);
    assertEquals(unknown.usage, { credits: {}, evidence: {} });
    const bad: Body[] = [
        {},
        { person_a_linkedin_url: PERSON },
        { ...PAIR, min_overlap_months: 121 },
        { ...PAIR, limit: 3 },
    ];
    for (const body of bad) {
        await assertRejects(
            () => run("overlap", body, "synthetic-overlap"),
            Error,
            "INVALID_INPUT",
        );
    }
});

Deno.test({
    name: "village#v2/people/overlap live (gated on VILLAGE_API_KEY)",
    ignore: liveSkip("village"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit("village#v2/people/overlap"),
            input: {
                body: {
                    person_a_linkedin_url:
                        "https://www.linkedin.com/in/satyanadella",
                    person_b_linkedin_url:
                        "https://www.linkedin.com/in/patrickcollison",
                },
            },
            mode: "live",
        });
        assertEquals(result.isProviderError, false);
        assertEquals(Object.keys(result.usage.evidence), ["RESULT"]);
    },
});
