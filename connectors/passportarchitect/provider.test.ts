import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";

/**
 * The passportarchitect provider suite: 78 GETs on one host that share one
 * auth, one credit pool and one output posture (the vendor's envelope,
 * unchanged), so they are tested together.
 *
 * The vendor reports no meter, so the derived fold is the bill, and the table
 * below holds each draw as a literal.
 */

const FIXTURES = fromFileUrl(new URL("./fixtures/", import.meta.url));
const ID = "passportarchitect#v1/";
const PT = { iso2: "PT" };
const OCTOBER = { since: "2026-10-01", until: "2026-10-31" };

/** What each endpoint draws. A new endpoint must state its row here. */
const RATE: Record<string, { kind: string; amount?: number }> = {
    "matrix/countries/{iso2}": { kind: "PER_CALL", amount: 1 },
    "compare": { kind: "PER_UNIT", amount: 1 },
    "programmes/{programme_id}": { kind: "PER_CALL", amount: 2 },
    "changes": { kind: "PER_UNIT", amount: 1 },
    "programmes": { kind: "FREE" },
    "coverage": { kind: "FREE" },
    "matrix/schema": { kind: "FREE" },
    "countries/{iso2}/income-tax": { kind: "PER_CALL", amount: 2 },
    "countries/{iso2}/investor-tax": { kind: "PER_CALL", amount: 2 },
    "countries/{iso2}/business-tax": { kind: "PER_CALL", amount: 1 },
    "countries/{iso2}/employment": { kind: "PER_CALL", amount: 1 },
    "countries/{iso2}/property": { kind: "PER_CALL", amount: 1 },
    "countries/{iso2}/residency": { kind: "PER_CALL", amount: 2 },
    "countries/{iso2}/citizenship": { kind: "PER_CALL", amount: 1 },
    "countries/{iso2}/us-citizens": { kind: "PER_CALL", amount: 2 },
    "countries/{iso2}/pets": { kind: "PER_CALL", amount: 1 },
    "countries/{iso2}/essentials": { kind: "PER_CALL", amount: 1 },
    "countries/{iso2}/profile": { kind: "PER_CALL", amount: 12 },
    "screen": { kind: "PER_UNIT", amount: 1 },
    "rank/{indicator_id}": { kind: "PER_UNIT", amount: 1 },
    "programmes/search": { kind: "PER_UNIT", amount: 1 },
    "programmes/compare": { kind: "PER_UNIT", amount: 2 },
};

/** One 2xx run per fixture: the input, what it is estimated to draw, and what
 *  it draws. */
const HAPPY: Record<
    string,
    { endpoint: string; input: RunInput; estimate: number; draw: number }
> = {
    "country": {
        endpoint: "matrix/countries/{iso2}",
        input: {
            pathParams: PT,
            queryParams: { fields: "income_tax_top_pct,dual_citizenship" },
        },
        estimate: 1,
        draw: 1,
    },
    "country-null": {
        endpoint: "matrix/countries/{iso2}",
        input: {
            pathParams: { iso2: "BM" },
            queryParams: { fields: "vat_standard_pct" },
        },
        estimate: 1,
        draw: 1,
    },
    "compare": {
        endpoint: "compare",
        input: {
            queryParams: {
                countries: "PT,ES,IT",
                fields: "capital_gains_tax_pct",
            },
        },
        estimate: 3,
        draw: 3,
    },
    "programme": {
        endpoint: "programmes/{programme_id}",
        input: { pathParams: { programme_id: "pt-d8" } },
        estimate: 2,
        draw: 2,
    },
    "changes": {
        endpoint: "changes",
        input: { queryParams: { country: "PL", ...OCTOBER } },
        estimate: 10,
        draw: 1,
    },
    "changes-none": {
        endpoint: "changes",
        input: { queryParams: { country: "FR", ...OCTOBER } },
        estimate: 10,
        draw: 0,
    },
    "programmes": {
        endpoint: "programmes",
        input: { queryParams: { country: "PT" } },
        estimate: 0,
        draw: 0,
    },
    "programmes-none": {
        endpoint: "programmes",
        input: { queryParams: { country: "FR" } },
        estimate: 0,
        draw: 0,
    },
    "income-tax": {
        endpoint: "countries/{iso2}/income-tax",
        input: { pathParams: PT },
        estimate: 2,
        draw: 2,
    },
    "investor-tax": {
        endpoint: "countries/{iso2}/investor-tax",
        input: { pathParams: PT },
        estimate: 2,
        draw: 2,
    },
    "business-tax": {
        endpoint: "countries/{iso2}/business-tax",
        input: { pathParams: PT },
        estimate: 1,
        draw: 1,
    },
    "employment": {
        endpoint: "countries/{iso2}/employment",
        input: { pathParams: PT },
        estimate: 1,
        draw: 1,
    },
    "property": {
        endpoint: "countries/{iso2}/property",
        input: { pathParams: PT },
        estimate: 1,
        draw: 1,
    },
    "residency": {
        endpoint: "countries/{iso2}/residency",
        input: { pathParams: PT },
        estimate: 2,
        draw: 2,
    },
    "citizenship": {
        endpoint: "countries/{iso2}/citizenship",
        input: { pathParams: PT },
        estimate: 1,
        draw: 1,
    },
    "us-citizens": {
        endpoint: "countries/{iso2}/us-citizens",
        input: { pathParams: PT },
        estimate: 2,
        draw: 2,
    },
    "pets": {
        endpoint: "countries/{iso2}/pets",
        input: { pathParams: PT },
        estimate: 1,
        draw: 1,
    },
    "essentials": {
        endpoint: "countries/{iso2}/essentials",
        input: { pathParams: PT },
        estimate: 1,
        draw: 1,
    },
    "profile": {
        endpoint: "countries/{iso2}/profile",
        input: { pathParams: PT },
        estimate: 12,
        draw: 12,
    },
    "screen": {
        endpoint: "screen",
        input: {
            queryParams: {
                where: "income_tax_top_pct<=20;dual_citizenship=Yes",
                limit: 3,
            },
        },
        estimate: 3,
        draw: 3,
    },
    "screen-none": {
        endpoint: "screen",
        input: { queryParams: { where: "income_tax_top_pct>99" } },
        estimate: 10,
        draw: 0,
    },
    "rank": {
        endpoint: "rank/{indicator_id}",
        input: {
            pathParams: { indicator_id: "corporate_tax_pct" },
            queryParams: { order: "asc", limit: 3 },
        },
        estimate: 3,
        draw: 3,
    },
    "programmes-search": {
        endpoint: "programmes/search",
        input: { queryParams: { type: "retirement" } },
        estimate: 10,
        draw: 3,
    },
    "programmes-compare": {
        endpoint: "programmes/compare",
        input: { queryParams: { ids: "pt-d8,es-international-telework" } },
        estimate: 4,
        draw: 4,
    },
    "coverage": { endpoint: "coverage", input: {}, estimate: 0, draw: 0 },
    "schema": { endpoint: "matrix/schema", input: {}, estimate: 0, draw: 0 },
};

/** Refusals by the vendor: data for the caller, never a charge. */
const REFUSED: Record<
    string,
    { endpoint: string; input: RunInput; status: number; code: string }
> = {
    "country-unknown": {
        endpoint: "matrix/countries/{iso2}",
        input: {
            pathParams: { iso2: "ZZ" },
            queryParams: { fields: "bloc" },
        },
        status: 404,
        code: "unknown_country",
    },
    "compare-repeated": {
        endpoint: "compare",
        input: { queryParams: { countries: "PT,PT", fields: "bloc" } },
        status: 400,
        code: "invalid_request",
    },
    "topic-unknown": {
        endpoint: "countries/{iso2}/pets",
        input: { pathParams: { iso2: "ZZ" } },
        status: 404,
        code: "unknown_country",
    },
    "screen-unreadable": {
        endpoint: "screen",
        input: { queryParams: { where: "golden_visa<3" } },
        status: 400,
        code: "invalid_condition",
    },
    "programmes-compare-unknown": {
        endpoint: "programmes/compare",
        input: { queryParams: { ids: "pt-d8,pt-none" } },
        status: 404,
        code: "unknown_programme",
    },
    "programme-unknown": {
        endpoint: "programmes/{programme_id}",
        input: { pathParams: { programme_id: "pt-none" } },
        status: 404,
        code: "unknown_programme",
    },
    "changes-too-long": {
        endpoint: "changes",
        input: {
            queryParams: {
                country: "PL",
                since: "2026-01-01",
                until: "2026-12-31",
            },
        },
        status: 400,
        code: "invalid_request",
    },
};

const credits = (n: number): Record<string, number> => n ? { default: n } : {};

/** The single questions draw 1. The subject comparisons draw the subject's
 *  number per country, and the lists 1 per country listed. */
const QUESTIONS = [
    "tax-residency",
    "capital-gains-tax",
    "crypto-tax",
    "inheritance-tax",
    "corporate-tax",
    "vat",
    "social-security",
    "minimum-wage",
    "golden-visa",
    "digital-nomad-visa",
    "retirement-visa",
    "dual-citizenship",
    "us-visa-free-stay",
    "us-tax-treaty",
    "driving",
];
const SUBJECTS: [string, number][] = [
    ["income-tax", 2],
    ["investor-tax", 2],
    ["business-tax", 1],
    ["employment", 1],
    ["property", 1],
    ["residency", 2],
    ["citizenship", 1],
    ["us-citizens", 2],
    ["pets", 1],
    ["essentials", 1],
];
const LISTS = [
    "no-income-tax",
    "territorial-tax",
    "new-resident-tax-regimes",
    "no-capital-gains-tax",
    "no-dividend-tax",
    "no-crypto-tax",
    "no-inheritance-tax",
    "wealth-tax",
    "exit-tax",
    "no-annual-property-tax",
    "no-corporate-tax",
    "patent-box",
    "thirteenth-month-salary",
    "golden-visa",
    "digital-nomad-visa",
    "retirement-visa",
    "apply-in-country",
    "citizenship-by-investment",
    "fast-citizenship",
    "dual-citizenship",
    "birthright-citizenship",
    "no-language-requirement",
    "foreign-home-buyers",
    "us-tax-treaty",
    "us-totalization-agreement",
    "us-long-stay",
    "us-license-exchange",
    "eu-and-schengen",
    "dollar-pegged-currency",
    "english-official",
    "same-sex-marriage",
];
for (const slug of QUESTIONS) {
    const endpoint = `countries/{iso2}/${slug}`;
    RATE[endpoint] = { kind: "PER_CALL", amount: 1 };
    HAPPY[slug] = { endpoint, input: { pathParams: PT }, estimate: 1, draw: 1 };
}
for (const [slug, amount] of SUBJECTS) {
    const endpoint = `compare/${slug}`;
    RATE[endpoint] = { kind: "PER_UNIT", amount };
    HAPPY[`compare-${slug}`] = {
        endpoint,
        input: { queryParams: { countries: "PT,ES" } },
        estimate: 2 * amount,
        draw: 2 * amount,
    };
}
for (const slug of LISTS) {
    const endpoint = `lists/${slug}`;
    RATE[endpoint] = { kind: "PER_UNIT", amount: 1 };
    HAPPY[`list-${slug}`] = {
        endpoint,
        input: { queryParams: { limit: 2 } },
        estimate: 2,
        draw: 2,
    };
}

Deno.test("passportarchitect: the 78 endpoints and what each draws", async () => {
    const bundle = await testBundle();
    const ids = Object.keys(bundle.endpoints)
        .filter((id) => id.startsWith("passportarchitect#")).sort();
    assertEquals(ids, Object.keys(RATE).map((path) => ID + path).sort());
    for (const [path, rate] of Object.entries(RATE)) {
        const doc = bundle.endpoints[ID + path];
        const model = doc.usage.model as {
            kind: string;
            consumes?: { credit: string; amount: number };
        };
        assertEquals(model.kind, rate.kind, path);
        assertEquals(model.consumes?.amount, rate.amount, path);
        assertEquals(doc.usage.consolidate, undefined, path);
        assertEquals(doc.request.method, "GET", path);
        assert(
            doc.request.url.startsWith("https://api.passportarchitect.com/v1/"),
            path,
        );
    }
});

for (const [name, run] of Object.entries(HAPPY)) {
    Deno.test(`passportarchitect#v1/${run.endpoint}: ${name}, draws ${run.draw}, answer unchanged`, async () => {
        const unit = await testSealedUnit(ID + run.endpoint);
        const fixture = await loadFixture(`${FIXTURES}synthetic-${name}.json`);
        const estimate = await estimateEndpoint(unit, run.input);
        assertEquals(estimate.credits, credits(run.estimate));
        const result = await runEndpoint({
            unit,
            input: run.input,
            mode: "replay",
            fixture,
        });
        assertEquals(result.isProviderError, false);
        assertEquals(result.usage.credits, credits(run.draw));
        // dates, qualifiers, nulls and meta all reach the caller
        assertEquals(result.output, fixture.calls[0].res.body);
    });
}

for (const [name, run] of Object.entries(REFUSED)) {
    Deno.test(`passportarchitect#v1/${run.endpoint}: ${name} answers ${run.status} and is not charged`, async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID + run.endpoint),
            input: run.input,
            mode: "replay",
            fixture: await loadFixture(`${FIXTURES}synthetic-${name}.json`),
        });
        assertEquals(result.isProviderError, true);
        assertEquals(result.usage, { credits: {}, evidence: {} });
        const output = result.output as { error: { code: string } };
        assertEquals(output.error.code, run.code);
    });
}

Deno.test("passportarchitect: a used allowance and a refused key are not charged", async () => {
    const answers: [number, string][] = [
        [429, "rate_limited"],
        [429, "quota_exceeded"],
        [401, "invalid_key"],
        [503, "service_unavailable"],
    ];
    for (const [status, code] of answers) {
        const body: Json = { error: { code, message: "synthetic" } };
        const result = await runEndpoint({
            unit: await testSealedUnit(ID + "compare"),
            input: { queryParams: { countries: "PT,ES", fields: "bloc" } },
            mode: "replay",
            fixture: {
                name: code,
                description: "in-line vendor refusal",
                calls: [{
                    req: {
                        method: "GET",
                        url: "https://api.passportarchitect.com/v1/compare" +
                            "?countries=PT%2CES&fields=bloc",
                    },
                    res: { status, body },
                }],
            },
        });
        assertEquals(result.isProviderError, true, code);
        assertEquals(result.usage, { credits: {}, evidence: {} }, code);
        assertEquals(result.output, body, code);
    }
});

Deno.test("passportarchitect: input outside the marketplace key's scope never reaches the vendor", async () => {
    const six = "bloc,golden_visa,wealth_tax,inheritance_tax,us_tax_treaty," +
        "vat_standard_pct";
    const outside: [string, RunInput][] = [
        ["matrix/countries/{iso2}", { pathParams: PT }],
        ["matrix/countries/{iso2}", {
            pathParams: PT,
            queryParams: { fields: "" },
        }],
        ["matrix/countries/{iso2}", {
            pathParams: PT,
            queryParams: { fields: "*" },
        }],
        ["matrix/countries/{iso2}", {
            pathParams: PT,
            queryParams: { fields: six },
        }],
        ["matrix/countries/{iso2}", {
            pathParams: PT,
            queryParams: { fields: "sovereign" },
        }],
        ["matrix/countries/{iso2}", {
            pathParams: PT,
            queryParams: { fields: "bloc", format: "csv" },
        }],
        ["matrix/countries/{iso2}", {
            pathParams: { iso2: "PRT" },
            queryParams: { fields: "bloc" },
        }],
        ["compare", { queryParams: { countries: "PT", fields: "bloc" } }],
        ["compare", {
            queryParams: {
                countries: "PT,ES,IT,GR,CY,MT,AE,PA,TH,MY,FR",
                fields: "bloc",
            },
        }],
        ["compare", { queryParams: { countries: "PT,ES" } }],
        ["programmes", {}],
        ["programmes", { queryParams: { country: "PT", offset: 1 } }],
        ["programmes/{programme_id}", {
            pathParams: { programme_id: "../matrix" },
        }],
        ["changes", { queryParams: OCTOBER }],
        ["changes", { queryParams: { country: "PT", since: "2026-10-01" } }],
        ["changes", { queryParams: { country: "PT", ...OCTOBER, limit: 11 } }],
        ["coverage", { queryParams: { format: "csv" } }],
        ["countries/{iso2}/pets", {
            pathParams: PT,
            queryParams: { fields: "bloc" },
        }],
        ["countries/{iso2}/profile", { pathParams: { iso2: "PRT" } }],
        ["screen", {}],
        ["screen", { queryParams: { where: "everything" } }],
        ["screen", {
            queryParams: {
                where: Array(6).fill("vat_standard_pct>1").join(";"),
            },
        }],
        ["screen", { queryParams: { where: "vat_standard_pct>1", limit: 11 } }],
        ["rank/{indicator_id}", {
            pathParams: { indicator_id: "golden_visa" },
        }],
        ["rank/{indicator_id}", {
            pathParams: { indicator_id: "vat_standard_pct" },
            queryParams: { limit: 21 },
        }],
        ["programmes/search", {}],
        ["programmes/search", { queryParams: { type: "all" } }],
        ["programmes/compare", { queryParams: { ids: "pt-d8" } }],
        ["matrix/schema", { queryParams: { groups: "tax" } }],
        ["countries/{iso2}/vat", { pathParams: { iso2: "PRT" } }],
        ["compare/pets", {}],
        ["compare/pets", { queryParams: { countries: "PT" } }],
        ["compare/pets", {
            queryParams: { countries: "PT,ES", fields: "bloc" },
        }],
        ["lists/golden-visa", { queryParams: { limit: 67 } }],
        ["lists/golden-visa", { queryParams: { limit: 0 } }],
        ["lists/golden-visa", { queryParams: { fields: "bloc" } }],
    ];
    for (const [path, input] of outside) {
        const unit = await testSealedUnit(ID + path);
        await assertRejects(
            () => runEndpoint({ unit, input, mode: "replay" }),
            Error,
            "INVALID_INPUT",
            `${path} ${JSON.stringify(input)}`,
        );
    }
});

Deno.test("passportarchitect: the copy names no price, no internal host and only real endpoints", async () => {
    const bundle = await testBundle();
    const ids = Object.keys(bundle.endpoints)
        .filter((id) => id.startsWith("passportarchitect#"));
    for (const id of ids) {
        const copy = JSON.stringify(bundle.endpoints[id].meta);
        assertEquals(
            /\$\d|workers\.dev|preview|staging/i.test(copy),
            false,
            id,
        );
        for (const [named] of copy.matchAll(/passportarchitect#[\w/{}-]+/g)) {
            assert(ids.includes(named), `${id} names ${named}`);
        }
    }
});

Deno.test({
    name: "passportarchitect live: one lookup and the two free reads",
    ignore: liveSkip("passportarchitect"),
    fn: async () => {
        for (const name of ["country", "coverage", "schema"]) {
            const { endpoint, input, draw } = HAPPY[name];
            const result = await runEndpoint({
                unit: await testSealedUnit(ID + endpoint),
                input,
                mode: "live",
            });
            assertEquals(
                result.isProviderError,
                false,
                JSON.stringify(result.output),
            );
            assertEquals(result.usage.credits, credits(draw), name);
            const { data, meta } = result.output as Record<string, Json>;
            assert(data && meta, name);
        }
    },
});
