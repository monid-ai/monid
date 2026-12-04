import { assert, assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    estimateEndpoint,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const fixtures = fromFileUrl(new URL("./fixtures/", import.meta.url));

const discoveryInput = {
    body: {
        name: "Monid connector validation",
        input: {
            query: "coffee shops",
            location: "Berlin, Germany",
            countryCode: "DE",
            maxResults: 100,
            language: "en",
            expandNearby: false,
        },
        enrich_contacts: false,
    },
};

Deno.test("mapsdata discovery: async run settles 100 returned businesses against discoveries only", async () => {
    const unit = await testSealedUnit("mapsdata#lead-lists/search");
    const result = await runEndpoint({
        unit,
        input: discoveryInput,
        mode: "replay",
        fixture: await loadFixture(`${fixtures}business-discovery.json`),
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

Deno.test("mapsdata discovery: estimate is bounded by maxResults and selected contact enrichment", async () => {
    const unit = await testSealedUnit("mapsdata#lead-lists/search");
    const plain = await estimateEndpoint(unit, discoveryInput);
    assertEquals(plain.credits, { discoveries: 100 });
    assertEquals(plain.evidence, { discovery: 100 });

    const enriched = await estimateEndpoint(unit, {
        body: { ...discoveryInput.body, enrich_contacts: true },
    });
    assertEquals(enriched.credits, {
        discoveries: 100,
        enrichment: 800,
    });
    assertEquals(enriched.evidence, { discovery: 100, contact: 800 });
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
        evidence: { CREDIT: 1 },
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
    assertEquals(estimate.credits, { enrichment: 16 });
    assertEquals(estimate.evidence, { CREDIT: 16 });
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
        unit: await testSealedUnit("mapsdata#locations"),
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

    const categories = await runEndpoint({
        unit: await testSealedUnit("mapsdata#categories"),
        input: { queryParams: { q: "coffee" } },
        mode: "replay",
        fixture: await loadFixture(`${fixtures}categories.json`),
    });
    assertEquals(categories.usage, { credits: {}, evidence: {} });
    assert(
        ((categories.output as Record<string, unknown>).categories as unknown[])
            .length >= 3,
    );
});
