import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    assertInputAccepted,
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "vendortrace#v1/stack";
const fixturesDir = fromFileUrl(new URL("../../fixtures/", import.meta.url));

const TOPICS = {
    expansion: ["second location", "new facility"],
    hiring: ["now hiring"],
};

/** `meta` of a settled output, for the receipt assertions. */
const metaOf = (output: Json) =>
    (output as { meta: Record<string, Json> }).meta;

Deno.test(`${ID} complete with topics (synthetic): topics ride the query as JSON text; $0.0005; receipt absorbed`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-stack-complete-topics.json`,
    );
    const result = await runEndpoint({
        unit,
        // the fixture URL proves the wire form: the topics OBJECT is sent
        // as one JSON-text query value
        input: { queryParams: { domain: "example.com", topics: TOPICS } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    // the API's own claim (meta.usd_cost) agrees with the fold
    // (1 RESULT x $0.0005), so no mismatch key settles
    assertEquals(result.usage, {
        credits: { default: 0.0005 },
        evidence: { RESULT: 1 },
    });
    const meta = metaOf(result.output);
    // the three receipt fields leave the output; the rest of meta stays
    assertEquals("credits_used" in meta, false);
    assertEquals("usd_cost" in meta, false);
    assertEquals("balance_usd" in meta, false);
    assertEquals(meta.layers_failed, []);
    // the quotes are the product: untouched, with their URL and flags
    const body = fixture.calls[0].res.body as Record<string, Json>;
    const output = result.output as Record<string, Json>;
    assertEquals(output.topic_evidence, body.topic_evidence);
    assertEquals(output.vendors, body.vendors);
    assertEquals(output.company_facts, body.company_facts);
});

Deno.test(`${ID} brief view (synthetic): same price, same receipt`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-stack-brief.json`,
    );
    const result = await runEndpoint({
        unit,
        input: { queryParams: { domain: "example.org", view: "brief" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, {
        credits: { default: 0.0005 },
        evidence: { RESULT: 1 },
    });
    assertEquals(
        (result.output as Record<string, Json>).displacement,
        (fixture.calls[0].res.body as Record<string, Json>).displacement,
    );
});

const FREE_OUTCOMES = [
    {
        scenario: "partial",
        domain: "partial-example.com",
        why: "a partial read",
        note: "partial_result_not_charged",
    },
    {
        scenario: "unresolved",
        domain: "unresolved-example.com",
        why: "a domain that does not resolve",
        note: null,
    },
    {
        scenario: "repeat",
        domain: "example.com",
        why: "a stored repeat",
        note: "repeat_lookup_within_window",
    },
];

for (const outcome of FREE_OUTCOMES) {
    Deno.test(`${ID} ${outcome.scenario} (synthetic): ${outcome.why} completes as data and settles at zero`, async () => {
        const unit = await testSealedUnit(ID);
        const fixture = await loadFixture(
            `${fixturesDir}synthetic-stack-${outcome.scenario}.json`,
        );
        const result = await runEndpoint({
            unit,
            input: { queryParams: { domain: outcome.domain } },
            mode: "replay",
            fixture,
        });
        // 200, not an error: the answer is data
        assertEquals(result.httpStatus, 200);
        assertEquals(result.isProviderError, false);
        // the API charged nothing (credits_used 0): zero RESULT counted,
        // and its present-zero usd_cost prunes to an empty claim
        assertEquals(result.usage, {
            credits: {},
            evidence: { RESULT: 0 },
        });
        const meta = metaOf(result.output);
        // why it was free stays readable
        assertEquals(meta.billing_note, outcome.note);
        assertEquals("balance_usd" in meta, false);
    });
}

Deno.test(`${ID} invalid domain (synthetic 422): data, zero usage`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-stack-invalid-domain.json`,
    );
    const result = await runEndpoint({
        unit,
        input: { queryParams: { domain: "127.0.0.1" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 422);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test(`${ID} insufficient balance (synthetic 402): data, zero usage`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-stack-insufficient-balance.json`,
    );
    const result = await runEndpoint({
        unit,
        input: { queryParams: { domain: "another-example.com" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 402);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test(`${ID}: the estimate is one complete lookup, whatever the input`, async () => {
    const unit = await testSealedUnit(ID);
    const inputs: Record<string, Json>[] = [
        { domain: "example.com" },
        { domain: "example.com", topics: TOPICS, view: "brief" },
    ];
    for (const queryParams of inputs) {
        assertEquals(await estimateEndpoint(unit, { queryParams }), {
            credits: { default: 0.0005 },
            evidence: { RESULT: 1 },
        });
    }
});

Deno.test(`${ID}: the API's topic limits are enforced before the wire`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-stack-complete-topics.json`,
    );
    const nTopics = (n: number) =>
        Object.fromEntries(
            Array.from({ length: n }, (_, i) => [`topic_${i}`, ["a phrase"]]),
        );
    const nPhrases = (n: number) =>
        Array.from({ length: n }, (_, i) => `phrase ${i}`);

    const rejected: Record<string, Json>[] = [
        // domain is the one required field
        {},
        { topics: TOPICS },
        { domain: "" },
        // more than 8 topics
        { domain: "example.com", topics: nTopics(9) },
        // a topic needs 1-10 phrases
        { domain: "example.com", topics: { hiring: [] } },
        { domain: "example.com", topics: { hiring: nPhrases(11) } },
        // a phrase is 2-40 characters
        { domain: "example.com", topics: { hiring: ["a"] } },
        { domain: "example.com", topics: { hiring: ["x".repeat(41)] } },
        // topic names: letters, digits, _ or -, at most 40, not led by a
        // separator
        { domain: "example.com", topics: { "now hiring": ["now hiring"] } },
        { domain: "example.com", topics: { "-hiring": ["now hiring"] } },
        { domain: "example.com", topics: { ["t".repeat(41)]: ["now hiring"] } },
        // the wire spelling (JSON text) is not the input shape
        { domain: "example.com", topics: JSON.stringify(TOPICS) },
        { domain: "example.com", topics: { hiring: "now hiring" } },
        // closed enums and a closed key set
        { domain: "example.com", view: "summary" },
        { domain: "example.com", share: true },
    ];
    for (const queryParams of rejected) {
        await assertRejects(
            () =>
                runEndpoint({
                    unit,
                    input: { queryParams },
                    mode: "replay",
                    fixture,
                }),
            Error,
            "INVALID_INPUT",
            JSON.stringify(queryParams),
        );
    }

    // the limits themselves pass: 8 topics, 10 phrases, 2 and 40
    // characters, a 40-character name, an uppercase name (the API
    // lowercases it)
    const accepted: Record<string, Json>[] = [
        { domain: "example.com", topics: nTopics(8) },
        { domain: "example.com", topics: { hiring: nPhrases(10) } },
        { domain: "example.com", topics: { hiring: ["ab", "x".repeat(40)] } },
        { domain: "example.com", topics: { ["t".repeat(40)]: ["now hiring"] } },
        { domain: "example.com", topics: { Hiring_2027: ["now hiring"] } },
        { domain: "https://www.example.com/pricing", refresh: true },
        { domain: "example.com", include_subprocessors: false },
    ];
    for (const queryParams of accepted) {
        await assertInputAccepted({
            unit,
            input: { queryParams },
            mode: "replay",
            fixture,
        });
    }
});

Deno.test(`${ID}: an empty topics object is sent as "{}", which the API reads as no topics`, async () => {
    const unit = await testSealedUnit(ID);
    const base = await loadFixture(`${fixturesDir}synthetic-stack-repeat.json`);
    const fixture = {
        ...base,
        calls: [{
            ...base.calls[0],
            req: {
                method: "GET",
                url: "https://vendortrace.dev/v1/stack?domain=example.com" +
                    "&topics=%7B%7D",
            },
        }],
    };
    const result = await runEndpoint({
        unit,
        input: { queryParams: { domain: "example.com", topics: {} } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assert(!result.isProviderError);
});

// Live, gated: runs only with a VendorTrace key in the environment. A
// complete lookup costs $0.0005 (a stored repeat is free), so this asserts
// shape, never an amount.
Deno.test({
    name: `${ID} live (gated on VENDORTRACE_CREDENTIALS_API_KEY)`,
    ignore: liveSkip("vendortrace"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: { queryParams: { domain: "example.com" } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(Object.keys(result.usage.evidence), ["RESULT"]);
        const output = result.output as Record<string, Json>;
        assertEquals(typeof output.domain, "string");
        assertEquals(typeof output.resolved, "boolean");
        const meta = metaOf(result.output);
        assertEquals("credits_used" in meta, false);
        assertEquals("usd_cost" in meta, false);
        assertEquals("balance_usd" in meta, false);
    },
});
