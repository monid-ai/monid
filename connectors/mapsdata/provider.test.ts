import { assert, assertAlmostEquals, assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    estimateEndpoint,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const fixtures = fromFileUrl(new URL("./fixtures/", import.meta.url));

const categories: Record<string, string>[] = [
    { category_key: "coffee_shop" },
    { query: "coffee roaster", match_mode: "broad" },
];
const searchBody = {
    name: "Monid connector validation",
    categories,
    location_scope: { include: [1003854, 1006886] },
    max_results: 100,
    enrich_contacts: false,
};
const discoveryInput = { body: searchBody };

Deno.test("mapsdata multi-location search sends category and location IDs and settles discoveries only", async () => {
    const unit = await testSealedUnit("mapsdata#businesses/search");
    const result = await runEndpoint({
        unit,
        input: discoveryInput,
        mode: "replay",
        fixture: await loadFixture(`${fixtures}synthetic-business-search.json`),
    });

    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { discoveries: 100 },
        evidence: { discovery: 100 },
    });
    assertEquals(
        (result.output as Record<string, unknown>).discoveries_charged,
        100,
    );
});

Deno.test("mapsdata discovery: estimate honors contact defaults and the credit plan email cap", async () => {
    const unit = await testSealedUnit("mapsdata#businesses/search");
    const plain = await estimateEndpoint(unit, discoveryInput);
    assertEquals(plain.credits, { discoveries: 100 });
    assertEquals(plain.evidence, { discovery: 100 });

    const enriched = await estimateEndpoint(unit, {
        body: { ...discoveryInput.body, enrich_contacts: true },
    });
    assertEquals(enriched.credits, {
        discoveries: 100,
        enrichment: 200,
    });
    assertEquals(enriched.evidence, { discovery: 100, contact: 200 });
});

Deno.test("mapsdata Usage-Based search estimates dollars and settles the vendor dollar balance without discovery credits", async () => {
    const unit = await testSealedUnit("mapsdata#businesses/search");
    const input = {
        body: { ...searchBody, billing_model: "usage", enrich_contacts: true },
    };
    const estimate = await estimateEndpoint(unit, input);
    assertEquals(estimate.evidence, { usage_units: 23_700 });
    assertEquals(Object.keys(estimate.credits), ["usd"]);
    assertAlmostEquals(estimate.credits.usd, 2.37);
    const fixture = await loadFixture(
        `${fixtures}synthetic-business-search.json`,
    );
    const result = await runEndpoint({
        unit,
        input,
        mode: "replay",
        fixture: {
            ...fixture,
            calls: [
                {
                    ...fixture.calls[0],
                    res: { status: 200, body: { billing_model: "usage" } },
                },
                {
                    ...fixture.calls[1],
                    req: {
                        ...fixture.calls[1].req,
                        body: { ...searchBody, enrich_contacts: true },
                    },
                },
                {
                    ...fixture.calls[2],
                    res: {
                        status: 200,
                        body: {
                            status: "completed",
                            discoveries_charged: 100,
                            credits_charged: 4_105,
                        },
                    },
                },
            ],
        },
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, {
        credits: { usd: 0.4105 },
        evidence: { usage_units: 4105 },
    });
});

Deno.test("mapsdata refuses a billing mismatch before submitting a paid search", async () => {
    const fixture = await loadFixture(
        `${fixtures}synthetic-business-search.json`,
    );
    const result = await runEndpoint({
        unit: await testSealedUnit("mapsdata#businesses/search"),
        input: discoveryInput,
        mode: "replay",
        fixture: {
            ...fixture,
            calls: [{
                ...fixture.calls[0],
                res: { status: 200, body: { billing_model: "usage" } },
            }],
        },
    });
    assertEquals(result.httpStatus, 422);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("mapsdata enrichment: pay-on-find snapshot settles the one credit actually charged", async () => {
    const unit = await testSealedUnit("mapsdata#lead-lists/enrich");
    const input = {
        body: {
            name: "Treg catalog verification",
            country_code: "DE",
            businesses: [{
                business_name: "Mapsdata",
                website_url: "https://www.mapsdata.io",
            }],
            options: {
                business_emails: true,
                owner_emails: false,
                owner_phones: false,
            },
        },
    };
    const result = await runEndpoint({
        unit,
        input,
        mode: "replay",
        fixture: await loadFixture(`${fixtures}business-enrichment.json`),
    });

    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, {
        credits: { enrichment: 1 },
        evidence: { contact: 1 },
    });
    const estimate = await estimateEndpoint(unit, input);
    assertEquals(estimate.credits, { enrichment: 1 });
});

Deno.test("mapsdata enrichment: selected outputs produce an exact finite ceiling", async () => {
    const unit = await testSealedUnit("mapsdata#lead-lists/enrich");
    const estimate = await estimateEndpoint(unit, {
        body: {
            country_code: "DE",
            businesses: [
                {
                    business_name: "One",
                    website_url: "https://one.example",
                },
                {
                    business_name: "Two",
                    website_url: "https://two.example",
                },
            ],
            options: {
                business_emails: true,
                owner_emails: true,
                owner_phones: true,
            },
        },
    });
    assertEquals(estimate.credits, { enrichment: 14 });
    assertEquals(estimate.evidence, { contact: 14 });

    const partial = await estimateEndpoint(unit, {
        body: {
            businesses: [
                {
                    business_name: "One",
                    website_url: "https://one.example",
                    country_code: "DE",
                },
                {
                    business_name: "Two",
                    website_url: "https://two.example",
                    phone: "+442079460000",
                },
            ],
            options: { business_emails: true },
        },
    });
    assertEquals(partial.credits, { enrichment: 4 });

    const usage = await estimateEndpoint(unit, {
        body: {
            billing_model: "usage",
            businesses: [{ place_id: "ChIJtest1" }],
            options: {
                business_emails: false,
                owner_emails: false,
                owner_phones: true,
            },
        },
    });
    assertEquals(usage.evidence, { usage_units: 340 });
    assertAlmostEquals(usage.credits.usd, 0.034);
});

Deno.test("mapsdata stored status and results reads never rebill the original job", async () => {
    const id = "a21fbda1-2c21-466c-ba42-afacc87fe734";
    const status = await runEndpoint({
        unit: await testSealedUnit("mapsdata#lead-lists/{lead_list_id}"),
        input: { pathParams: { lead_list_id: id } },
        mode: "replay",
        fixture: await loadFixture(`${fixtures}job-status.json`),
    });
    assertEquals(status.usage, { credits: {}, evidence: {} });
    assertEquals(
        (status.output as Record<string, unknown>).discoveries_charged,
        100,
    );

    const results = await runEndpoint({
        unit: await testSealedUnit(
            "mapsdata#lead-lists/{lead_list_id}/results",
        ),
        input: {
            pathParams: { lead_list_id: id },
            queryParams: { page: 1, page_size: 1 },
        },
        mode: "replay",
        fixture: await loadFixture(`${fixtures}job-results.json`),
    });
    assertEquals(results.usage, { credits: {}, evidence: {} });
    assertEquals(
        ((results.output as Record<string, unknown>).items as unknown[]).length,
        1,
    );
});

Deno.test("mapsdata metadata helpers replay their real production shapes for free", async () => {
    const locations = await runEndpoint({
        unit: await testSealedUnit("mapsdata#businesses/search/locations"),
        input: { queryParams: { q: "Berlin", country: "DE" } },
        mode: "replay",
        fixture: await loadFixture(`${fixtures}locations.json`),
    });
    assertEquals(locations.usage, { credits: {}, evidence: {} });
    assertEquals(
        ((locations.output as Record<string, unknown>).locations as unknown[])
            .length,
        1,
    );

    const categoryLookup = await runEndpoint({
        unit: await testSealedUnit("mapsdata#categories"),
        input: { queryParams: { q: "coffee" } },
        mode: "replay",
        fixture: await loadFixture(`${fixtures}categories.json`),
    });
    assertEquals(categoryLookup.usage, { credits: {}, evidence: {} });
    assert(
        ((categoryLookup.output as Record<string, unknown>)
            .categories as unknown[])
            .length >= 3,
    );
});

Deno.test("mapsdata account and multi-location search preview are free", async () => {
    const account = await runEndpoint({
        unit: await testSealedUnit("mapsdata#account"),
        input: {},
        mode: "replay",
        fixture: {
            name: "synthetic-account",
            description: "Account billing model and available discoveries.",
            calls: [{
                req: { method: "GET", url: "{{request.url}}" },
                res: {
                    status: 200,
                    body: {
                        billing_model: "credits",
                        discoveries_available: 100,
                    },
                },
            }],
        },
    });
    assertEquals(account.usage, { credits: {}, evidence: {} });
    const preview = await runEndpoint({
        unit: await testSealedUnit("mapsdata#businesses/search/preview"),
        input: discoveryInput,
        mode: "replay",
        fixture: {
            name: "search-preview",
            description:
                "Trimmed production preview for Berlin and London with two category terms.",
            calls: [{
                req: {
                    method: "POST",
                    url: "{{request.url}}",
                    body: searchBody,
                },
                res: {
                    status: 200,
                    body: {
                        planned_locations: 2,
                        planned_pairs: 4,
                        max_results: 100,
                    },
                },
            }],
        },
    });
    assertEquals(preview.usage, { credits: {}, evidence: {} });
    assertEquals((preview.output as Record<string, unknown>).planned_pairs, 4);
});
