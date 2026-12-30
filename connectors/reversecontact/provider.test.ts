import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import { directTransport, Engine } from "@monid/connector-engine";
import type { Json, RunInput } from "@shared/core";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    replayFetch,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";

const FIXTURES = fromFileUrl(new URL("./fixtures/", import.meta.url));
const chain = (name: string) => loadFixture(`${FIXTURES}${name}.json`);

const PERSON_URL = "https://www.linkedin.com/in/janedoe";
const COMPANY_URL = "https://www.linkedin.com/company/stripe";

/**
 * Reverse Contact's draw per synchronous endpoint, on its happy chain, as
 * the gateway prices it (public v2, rate card
 * `https://docs.reversecontact.com/pricing`, classic card of the broker account, read
 * 2026-10-27): 1 per fetched profile, 2
 * per enrichment, 1 per delivered search result, plus 1 base credit on the
 * prompt searches (3 credits for 2 rows, so a fold counting rows instead
 * of reading the receipt fails here), and 0 for the counts and the
 * availability checks. Written as
 * LITERALS on purpose: deriving them from each doc's model would make this
 * table a tautology. A new endpoint must state its row here; the contact
 * finders have their own files.
 */
const RATE: Record<
    string,
    { fixture: string; input: RunInput; usage: Record<string, unknown> }
> = {
    "reversecontact#v2/fetch/persons": {
        fixture: "synthetic-fetch-person",
        input: { body: { url: PERSON_URL } },
        usage: { credits: { default: 1 }, evidence: { CREDIT: 1 } },
    },
    "reversecontact#v2/fetch/companies": {
        fixture: "synthetic-fetch-company",
        input: { body: { url: COMPANY_URL } },
        usage: { credits: { default: 1 }, evidence: { CREDIT: 1 } },
    },
    "reversecontact#v2/fetch/persons/check": {
        fixture: "synthetic-check-person",
        input: { body: { url: PERSON_URL } },
        usage: { credits: {}, evidence: {} },
    },
    "reversecontact#v2/fetch/companies/check": {
        fixture: "synthetic-check-company",
        input: { body: { url: COMPANY_URL } },
        usage: { credits: {}, evidence: {} },
    },
    "reversecontact#v2/enrich/persons": {
        fixture: "synthetic-enrich-person",
        input: { body: { email: "jane.doe@example.com" } },
        usage: { credits: { default: 2 }, evidence: { CREDIT: 2 } },
    },
    "reversecontact#v2/enrich/companies": {
        fixture: "synthetic-enrich-company",
        input: { body: { domain: "example.com" } },
        usage: { credits: { default: 2 }, evidence: { CREDIT: 2 } },
    },
    "reversecontact#v2/search/people": {
        fixture: "synthetic-people-page",
        input: {
            body: { currentSeniority: ["VP"], currentFunction: ["Sales"] },
        },
        usage: { credits: { default: 2 }, evidence: { CREDIT: 2 } },
    },
    "reversecontact#v2/search/people/count": {
        fixture: "synthetic-count",
        input: { body: { currentSeniority: ["VP"] } },
        usage: { credits: {}, evidence: {} },
    },
    "reversecontact#v2/search/people/prompt": {
        fixture: "synthetic-people-prompt-page",
        input: { body: { prompt: "VPs of Sales in France" } },
        usage: { credits: { default: 3 }, evidence: { CREDIT: 3 } },
    },
    "reversecontact#v2/search/people/lookalike": {
        fixture: "synthetic-people-lookalike-page",
        input: { body: { url: PERSON_URL } },
        usage: { credits: { default: 2 }, evidence: { CREDIT: 2 } },
    },
    "reversecontact#v2/search/companies": {
        fixture: "synthetic-organizations-page",
        input: { body: { industry: ["Software Development"] } },
        usage: { credits: { default: 2 }, evidence: { CREDIT: 2 } },
    },
    "reversecontact#v2/search/companies/count": {
        fixture: "synthetic-count",
        input: { body: { industry: ["Software Development"] } },
        usage: { credits: {}, evidence: {} },
    },
    "reversecontact#v2/search/companies/prompt": {
        fixture: "synthetic-organizations-prompt-page",
        input: { body: { prompt: "SaaS companies in France" } },
        usage: { credits: { default: 3 }, evidence: { CREDIT: 3 } },
    },
    "reversecontact#v2/search/people/auto-completion-fields": {
        fixture: "synthetic-autocomplete",
        input: { body: { field: "industry", query: "softw" } },
        usage: { credits: {}, evidence: {} },
    },
};

/** The free synchronous docs: counts, availability checks and the filter
 *  auto-completion. */
const FREE_SYNC = (id: string) =>
    id.endsWith("/count") || id.endsWith("/check") ||
    id.endsWith("/auto-completion-fields");

const CONTACT_IDS = [
    "reversecontact#v2/contact/email",
    "reversecontact#v2/contact/email/verify",
    "reversecontact#v2/contact/phone",
];

const providerIds = async (): Promise<string[]> => {
    const bundle = await testBundle();
    return Object.keys(bundle.endpoints)
        .filter((id) => id.startsWith("reversecontact#"))
        .sort();
};

const asRecord = (value: Json | undefined) =>
    value as Record<string, Json | undefined>;

/** The synchronous docs that bill, all on the provider's receipt pair: the
 *  counts and the availability checks are free. */
const BILLED_SYNC = Object.keys(RATE).filter((id) => !FREE_SYNC(id));

Deno.test("reversecontact: the rate table and the contact finders cover exactly the compiled endpoints", async () => {
    const ids = await providerIds();
    assertEquals(ids.length, 17);
    assertEquals(ids, [...Object.keys(RATE), ...CONTACT_IDS].sort());
});

Deno.test("reversecontact: every synchronous happy run settles on its receipt, and the account's quotas leave the output", async () => {
    for (const [id, { fixture, input, usage }] of Object.entries(RATE)) {
        const result = await runEndpoint({
            unit: await testSealedUnit(id),
            input,
            mode: "replay",
            fixture: await chain(fixture),
        });
        assertEquals(result.httpStatus, 200, id);
        assertEquals(result.isProviderError, false, id);
        assertEquals(result.usage, usage, id);
        const output = asRecord(result.output);
        assertEquals("quotas" in output, false, id);
        assertEquals(output.success, true, id);
        assertEquals(typeof asRecord(output.metadata).requestId, "string", id);
    }
});

Deno.test("reversecontact: a 2xx without its receipt fails closed (FN_CONTRACT), never a zero bill", async () => {
    for (const id of BILLED_SYNC) {
        await assertRejects(
            async () =>
                runEndpoint({
                    unit: await testSealedUnit(id),
                    input: RATE[id].input,
                    mode: "replay",
                    fixture: await chain("synthetic-receipt-missing"),
                }),
            Error,
            "FN_CONTRACT",
            id,
        );
    }
});

Deno.test("reversecontact: a profile the database does not hold is a free 200 with exists false on the checks", async () => {
    for (
        const id of [
            "reversecontact#v2/fetch/persons/check",
            "reversecontact#v2/fetch/companies/check",
        ]
    ) {
        const result = await runEndpoint({
            unit: await testSealedUnit(id),
            input: RATE[id].input,
            mode: "replay",
            fixture: await chain("synthetic-check-absent"),
        });
        assertEquals(result.httpStatus, 200, id);
        assertEquals(result.isProviderError, false, id);
        assertEquals(result.usage, { credits: {}, evidence: {} }, id);
        const output = asRecord(result.output);
        assertEquals("quotas" in output, false, id);
        assertEquals(
            output.data,
            { exists: false, lastUpdate: null },
            id,
        );
    }
});

Deno.test("reversecontact: an empty search page is a real zero, never a fallback", async () => {
    for (
        const id of [
            "reversecontact#v2/search/people",
            "reversecontact#v2/search/companies",
        ]
    ) {
        const result = await runEndpoint({
            unit: await testSealedUnit(id),
            input: RATE[id].input,
            mode: "replay",
            fixture: await chain("synthetic-search-empty"),
        });
        assertEquals(result.isProviderError, false, id);
        assertEquals(result.usage.credits, {}, id);
        assertEquals(result.usage.evidence, { CREDIT: 0 }, id);
    }
});

Deno.test("reversecontact: the contract-type, school, connections and area filters pass the schema gate, on the search and its free count", async () => {
    const body = {
        currentFunction: ["Design"],
        currentContractType: ["freelance", "self-employed"],
        excludeContractType: ["internship"],
        schoolName: ["HEC Paris", "ESSEC"],
        schoolLinkedinId: ["1792"],
        connectionsCount: { min: 500 },
        changedJobsWithinDays: 365,
        location: { area: ["MC:DACH"], city: ["Berlin"] },
    };
    for (
        const [id, fixture] of [
            ["reversecontact#v2/search/people", "synthetic-people-page"],
            ["reversecontact#v2/search/people/count", "synthetic-count"],
        ]
    ) {
        const result = await runEndpoint({
            unit: await testSealedUnit(id),
            input: { body },
            mode: "replay",
            fixture: await chain(fixture),
        });
        assertEquals(result.httpStatus, 200, id);
        assertEquals(result.isProviderError, false, id);
    }
});

/** The filters a prompt search answered on its fixture chain. */
const interpretedFilters = async (fixture: string) => {
    const body = (await chain(fixture)).calls[0].res.body as Json;
    const interpretation = asRecord(
        asRecord(asRecord(body).data).interpretation,
    );
    return interpretation.filters as Record<string, Json>;
};

Deno.test("reversecontact: the filters a prompt search returns go back into the search and its count as they are", async () => {
    for (
        const [prompt, search, page] of [
            [
                "synthetic-people-prompt-page",
                "reversecontact#v2/search/people",
                "synthetic-people-page",
            ],
            [
                "synthetic-organizations-prompt-page",
                "reversecontact#v2/search/companies",
                "synthetic-organizations-page",
            ],
        ]
    ) {
        const filters = await interpretedFilters(prompt);
        // the gateway answers a single value bare: the case under test
        assertEquals(
            Object.values(filters).some((value) => typeof value === "string"),
            true,
            prompt,
        );
        for (
            const [id, fixture, extra] of [
                [search, page, { perPage: 25 }],
                [`${search}/count`, "synthetic-count", {}],
            ] as const
        ) {
            const unit = await testSealedUnit(id);
            const requestUrl = unit.doc.request.url;
            const replay = replayFetch(await chain(fixture), {
                "request.url": requestUrl,
                "request.origin": new URL(requestUrl).origin,
            });
            const sent: Json[] = [];
            const loaded = await new Engine({
                transport: directTransport({
                    params: () => Promise.resolve({ apiKey: "test-key" }),
                    fetch: (input, init) => {
                        sent.push(JSON.parse(String(init?.body)));
                        return replay(input, init);
                    },
                }),
                sleep: () => Promise.resolve(),
            }).load(unit);
            const result = await loaded.run({ body: filters });
            assertEquals(result.httpStatus, 200, id);
            assertEquals(sent, [{ ...filters, ...extra }], id);
        }
    }
});

Deno.test("reversecontact: every multi-value filter takes one value or a list, on the searches and their counts", async () => {
    const place = {
        country: "France",
        countryCode: "FR",
        area: "MC:DACH",
        region: "California",
        city: "Paris",
    };
    const cases: Array<[string, Record<string, string>]> = [
        ["reversecontact#v2/search/people", {
            currentPositionTitle: "CTO",
            excludeCurrentPositionTitle: "Intern",
            positionTitle: "CTO",
            excludePositionTitle: "Intern",
            currentFunction: "Sales",
            excludeCurrentFunction: "Legal",
            currentSubFunction: "Account Executive",
            excludeCurrentSubFunction: "Brand Marketing",
            currentSeniority: "VP",
            excludeCurrentSeniority: "Intern",
            currentContractType: "freelance",
            excludeCurrentContractType: "internship",
            contractType: "freelance",
            excludeContractType: "internship",
            currentCompanyId: "com_01jexample0company0000000",
            excludeCurrentCompanyId: "com_01jexample0company0000000",
            currentCompanyLinkedinId: "1441",
            excludeCurrentCompanyLinkedinId: "1441",
            currentCompanyPublicId: "stripe",
            excludeCurrentCompanyPublicId: "stripe",
            currentCompanyIndustry: "Software Development",
            companyName: "Stripe",
            excludeCompanyName: "Stripe",
            companyId: "com_01jexample0company0000000",
            excludeCompanyId: "com_01jexample0company0000000",
            companyLinkedinId: "1441",
            excludeCompanyLinkedinId: "1441",
            companyPublicId: "stripe",
            excludeCompanyPublicId: "stripe",
            companyIndustry: "Software Development",
            excludeCompanyIndustry: "Financial Services",
            schoolName: "HEC Paris",
            schoolId: "sch_01jexample0school00000000",
            schoolLinkedinId: "1792",
            skills: "Java",
            languages: "German",
            excludeLanguages: "French",
        }],
        ["reversecontact#v2/search/companies", {
            industry: "Software Development",
            specialities: "Payments",
        }],
    ];
    const listOf = (values: Record<string, string>) =>
        Object.fromEntries(
            Object.entries(values).map(([key, value]) => [key, [value]]),
        );
    for (const [search, filters] of cases) {
        for (
            const [id, fixture] of [
                [search, RATE[search].fixture],
                [`${search}/count`, "synthetic-count"],
            ]
        ) {
            for (
                const body of [
                    { ...filters, location: place },
                    { ...listOf(filters), location: listOf(place) },
                ]
            ) {
                const result = await runEndpoint({
                    unit: await testSealedUnit(id),
                    input: { body },
                    mode: "replay",
                    fixture: await chain(fixture),
                });
                assertEquals(result.httpStatus, 200, id);
                assertEquals(result.isProviderError, false, id);
            }
        }
    }
    // no filter of the compiled schemas is a list only, `experience` aside
    // (a list of requirements, which upstream takes as a list too)
    const bundle = await testBundle();
    for (const [search] of cases) {
        for (const id of [search, `${search}/count`]) {
            const body = JSON.parse(
                JSON.stringify(bundle.endpoints[id].input.schema.body),
            );
            const listOnly = Object.entries({
                ...body.properties,
                ...body.properties.location.properties,
            }).filter(([, field]) =>
                (field as { type?: string }).type === "array"
            ).map(([key]) => key);
            assertEquals(
                listOnly,
                search.endsWith("/people") ? ["experience"] : [],
                id,
            );
        }
    }
});

Deno.test("reversecontact: a miss is a 404, data, zero usage, and the account's quotas leave the raw error", async () => {
    for (
        const id of [
            "reversecontact#v2/fetch/persons",
            "reversecontact#v2/enrich/persons",
            "reversecontact#v2/enrich/companies",
            "reversecontact#v2/search/people/lookalike",
        ]
    ) {
        const result = await runEndpoint({
            unit: await testSealedUnit(id),
            input: RATE[id].input,
            mode: "replay",
            fixture: await chain("synthetic-not-found"),
        });
        assertEquals(result.httpStatus, 404, id);
        assertEquals(result.isProviderError, true, id);
        assertEquals(result.usage, { credits: {}, evidence: {} }, id);
        const output = asRecord(result.output);
        assertEquals(output.code, "REQUEST_ERROR", id);
        assertEquals(output.message, "Not found", id);
        assertEquals("quotas" in asRecord(output.raw), false, id);
    }
});

Deno.test("reversecontact: error envelopes normalize to {message, code, details, raw}", async () => {
    const cases = [
        {
            fixture: "synthetic-validation-error",
            status: 422,
            code: "INVALID_FILTER_VALUE",
            details: { field: "currentCompanyIndustry" },
        },
        {
            fixture: "synthetic-insufficient-credits",
            status: 402,
            code: "INSUFFICIENT_CREDITS",
            details: { required: 25, available: 3 },
        },
        {
            fixture: "synthetic-blocked",
            status: 451,
            code: "DATA_SUBJECT_BLOCKED",
            details: { regulation: "GDPR/CCPA" },
        },
    ];
    const id = "reversecontact#v2/search/people";
    for (const { fixture, status, code, details } of cases) {
        const result = await runEndpoint({
            unit: await testSealedUnit(id),
            input: RATE[id].input,
            mode: "replay",
            fixture: await chain(fixture),
        });
        assertEquals(result.httpStatus, status, fixture);
        assertEquals(result.usage, { credits: {}, evidence: {} }, fixture);
        const output = asRecord(result.output);
        assertEquals(output.code, code, fixture);
        for (const [key, value] of Object.entries(details)) {
            assertEquals(asRecord(output.details)[key], value, fixture);
        }
        assertEquals("quotas" in asRecord(output.raw), false, fixture);
    }
});

Deno.test("reversecontact: estimates are the pre-run ceilings, with the vendor's page size of 25 when perPage is absent", async () => {
    const estimate = async (id: string, input: RunInput) =>
        (await estimateEndpoint(await testSealedUnit(id), input)).credits;
    assertEquals(
        await estimate(
            "reversecontact#v2/fetch/persons",
            RATE["reversecontact#v2/fetch/persons"].input,
        ),
        { default: 1 },
    );
    assertEquals(
        await estimate(
            "reversecontact#v2/enrich/persons",
            RATE["reversecontact#v2/enrich/persons"].input,
        ),
        { default: 2 },
    );
    assertEquals(
        await estimate("reversecontact#v2/search/people", {
            body: { currentSeniority: ["VP"] },
        }),
        { default: 25 },
    );
    assertEquals(
        await estimate("reversecontact#v2/search/people/prompt", {
            body: { prompt: "VPs of Sales in France", perPage: 10 },
        }),
        { default: 11 },
    );
    assertEquals(
        await estimate("reversecontact#v2/search/people/lookalike", {
            body: { id: "prs_01jexample0person00000000", perPage: 5 },
        }),
        { default: 5 },
    );
    assertEquals(
        await estimate("reversecontact#v2/search/companies/count", {
            body: { industry: ["Software Development"] },
        }),
        {},
    );
    assertEquals(
        await estimate(
            "reversecontact#v2/fetch/persons/check",
            RATE["reversecontact#v2/fetch/persons/check"].input,
        ),
        {},
    );
    assertEquals(
        await estimate("reversecontact#v2/contact/email", {
            body: { url: PERSON_URL },
        }),
        { default: 3 },
    );
    assertEquals(
        await estimate("reversecontact#v2/contact/email", {
            body: { url: PERSON_URL, emailType: "personal" },
        }),
        { default: 5 },
    );
    // the most an `any` lookup can cost, when it finds both kinds
    assertEquals(
        await estimate("reversecontact#v2/contact/email", {
            body: { url: PERSON_URL, emailType: "any" },
        }),
        { default: 8 },
    );
    assertEquals(
        await estimate("reversecontact#v2/contact/phone", {
            body: { url: PERSON_URL },
        }),
        { default: 20 },
    );
    assertEquals(
        await estimate("reversecontact#v2/search/people/lookalike", {
            body: { url: PERSON_URL },
        }),
        { default: 25 },
    );
    // the verifier prices one verdict
    assertEquals(
        await estimate("reversecontact#v2/contact/email/verify", {
            body: { email: "jane.doe@example.com" },
        }),
        { default: 1 },
    );
    assertEquals(
        await estimate(
            "reversecontact#v2/search/people/auto-completion-fields",
            RATE["reversecontact#v2/search/people/auto-completion-fields"]
                .input,
        ),
        {},
    );
});

Deno.test("reversecontact: inputs the gateway would refuse, or that this connector withholds, are rejected before the wire", async () => {
    const rejected: Array<[string, Record<string, Json>]> = [
        ["reversecontact#v2/search/people/auto-completion-fields", {
            field: "jobTitle",
            query: "head",
        }],
        // the gateway's URL patterns
        ["reversecontact#v2/fetch/persons", {
            url: "https://example.com/in/jane",
        }],
        ["reversecontact#v2/fetch/persons", { url: COMPANY_URL }],
        ["reversecontact#v2/fetch/companies", { url: PERSON_URL }],
        ["reversecontact#v2/fetch/persons", {}],
        ["reversecontact#v2/fetch/persons/check", {}],
        ["reversecontact#v2/fetch/persons/check", { url: COMPANY_URL }],
        ["reversecontact#v2/fetch/companies/check", { url: PERSON_URL }],
        // a person identifier is required; company fields alone are not one
        ["reversecontact#v2/enrich/persons", { companyDomain: "example.com" }],
        // exactly one lookalike seed
        ["reversecontact#v2/search/people/lookalike", {
            url: PERSON_URL,
            id: "prs_01jexample0person00000000",
        }],
        // closed taxonomies and vocabularies
        ["reversecontact#v2/search/people", { currentSeniority: ["Boss"] }],
        ["reversecontact#v2/search/people", { currentSeniority: "Boss" }],
        // a list holds 1 to 20 values, and one value is not an empty one
        ["reversecontact#v2/search/people", { languages: [] }],
        ["reversecontact#v2/search/people", { languages: "" }],
        ["reversecontact#v2/search/people", {
            skills: Array.from({ length: 21 }, (_, i) => `skill ${i}`),
        }],
        ["reversecontact#v2/search/people", {
            location: { countryCode: "France" },
        }],
        ["reversecontact#v2/search/people", { changedJobsWithinDays: 45 }],
        // an acronym is not a zone id
        ["reversecontact#v2/search/people", { location: { area: ["DACH"] } }],
        ["reversecontact#v2/search/people", { location: { area: "DACH" } }],
        ["reversecontact#v2/search/people", {
            currentContractType: ["cdi"],
        }],
        // `email` is no longer a People filter upstream (422 UNKNOWN_FIELD)
        ["reversecontact#v2/search/people", {
            email: "jane.doe@example.com",
        }],
        ["reversecontact#v2/search/people", { perPage: 101 }],
        // `page` is gone upstream; `cursor` replaced it
        ["reversecontact#v2/search/people", {
            currentSeniority: ["VP"],
            page: 2,
        }],
        // the prompt searches take no filters
        ["reversecontact#v2/search/people/prompt", {
            prompt: "VPs of Sales",
            currentSeniority: ["VP"],
        }],
        // counts take no pagination
        ["reversecontact#v2/search/companies/count", {
            industry: ["Software Development"],
            perPage: 10,
        }],
        // withheld: attribution label and result push
        ["reversecontact#v2/search/companies", {
            industry: ["Software Development"],
            issuer: "agent",
        }],
        ["reversecontact#v2/contact/email", {
            url: PERSON_URL,
            webhookUrl: "https://example.com/hook",
        }],
        // the finder's one-of rule, and `emailType` on the email finder only
        ["reversecontact#v2/contact/email", { fullName: "Jane Doe" }],
        ["reversecontact#v2/contact/email", {
            url: PERSON_URL,
            emailType: "work",
        }],
        ["reversecontact#v2/contact/phone", {
            url: PERSON_URL,
            emailType: "personal",
        }],
        ["reversecontact#v2/contact/phone", {
            firstName: "Jane",
            companyDomain: "example.com",
        }],
    ];
    for (const [id, body] of rejected) {
        await assertRejects(
            async () =>
                runEndpoint({
                    unit: await testSealedUnit(id),
                    input: { body },
                    mode: "replay",
                }),
            Error,
            "INVALID_INPUT",
            `${id} ${JSON.stringify(body)}`,
        );
    }
});

Deno.test("reversecontact: fn provenance, one inject, one fromError, one receipt pair for the sync docs, one lifecycle for both finders", async () => {
    const bundle = await testBundle();
    const ids = await providerIds();
    const ref = bundle.endpoints["reversecontact#v2/fetch/persons"];
    for (const id of ids) {
        const doc = bundle.endpoints[id];
        assertEquals(doc.auth.inject.$fn.key, ref.auth.inject.$fn.key, id);
        assertEquals(
            doc.output.fromError?.$fn.key,
            ref.output.fromError?.$fn.key,
            id,
        );
        assertEquals(
            doc.request.url.startsWith("https://api.reversecontact.com/v2/"),
            true,
            id,
        );
        assertEquals(doc.request.method, "POST", id);
        assertEquals(doc.input.toRequest, undefined, id);
        assertEquals(doc.output.fromResponse, undefined, id);
    }
    for (const id of BILLED_SYNC) {
        const usage = bundle.endpoints[id].usage;
        assertEquals(usage.evidence.$fn.key, ref.usage.evidence.$fn.key, id);
        assertEquals(
            usage.consolidate?.$fn.key,
            ref.usage.consolidate?.$fn.key,
            id,
        );
    }
    const email = bundle.endpoints["reversecontact#v2/contact/email"];
    for (const id of CONTACT_IDS) {
        const finder = bundle.endpoints[id];
        assertEquals(
            finder.lifecycle?.start.$fn.key,
            email.lifecycle?.start.$fn.key,
            id,
        );
        assertEquals(
            finder.lifecycle?.poll?.$fn.key,
            email.lifecycle?.poll?.$fn.key,
            id,
        );
        assertEquals(
            finder.usage.evidence.$fn.key,
            email.usage.evidence.$fn.key,
            id,
        );
        assertEquals(
            finder.usage.consolidate?.$fn.key,
            email.usage.consolidate?.$fn.key,
            id,
        );
    }
    // the finders settle on the job's receipt, not on the poll's quotas
    assertEquals(
        email.usage.evidence.$fn.key === ref.usage.evidence.$fn.key,
        false,
    );
    assertEquals(
        ids.filter((id) => bundle.endpoints[id].lifecycle !== undefined),
        CONTACT_IDS,
    );
});

Deno.test({
    name:
        "reversecontact live (gated on REVERSECONTACT_API_KEY): the free counts settle at zero",
    ignore: liveSkip("reversecontact"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit("reversecontact#v2/search/people/count"),
            input: {
                body: { currentSeniority: ["VP"], currentFunction: ["Sales"] },
            },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(result.usage, { credits: {}, evidence: {} });
        const count = asRecord(asRecord(result.output).data).count;
        assertEquals(typeof count, "number");
    },
});
