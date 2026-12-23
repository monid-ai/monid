import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "vaquill#us/cases/resolve";
const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const INPUT = { "body": { "citations": ["410 U.S. 113", "999 F.3d 9999"] } };

Deno.test(`${ID} happy`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: INPUT,
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}cl-case-resolve-ok.json`),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    // one of the two citations matched: Vaquill's receipt (4, before its
    // 2026-12-17 price cut) is declined and the match count is the bill
    assertEquals(result.usage, {
        "credits": { "default": 1 },
        "evidence": { "RESULT": 1 },
    });
    // the whole recorded answer comes back, minus the vendor's receipt
    const recorded = (await loadFixture(`${FIXTURES}cl-case-resolve-ok.json`))
        .calls[0].res.body as Record<string, Json>;
    const { creditsConsumed: _, ...expected } = recorded;
    assertEquals(result.output, expected);
});

Deno.test(`${ID} provider error: a 401 bills nothing`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: INPUT,
        mode: "replay",
        fixture: await loadFixture(
            `${FIXTURES}cl-case-resolve-unauthorized.json`,
        ),
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test(`${ID} schema gate: bad input is refused before the wire`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${FIXTURES}cl-case-resolve-ok.json`);
    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: { "body": { "citations": [] } },
                mode: "replay",
                fixture,
            }),
        Error,
        "INVALID_INPUT",
    );
    // an option the connector does not offer is refused, never forwarded
    await assertRejects(
        () =>
            estimateEndpoint(unit, {
                "body": {
                    "citations": ["410 U.S. 113", "999 F.3d 9999"],
                    "includeStatus": true,
                },
            }),
        Error,
        "INVALID_INPUT",
    );
    // citations OR text, never both and never neither
    for (
        const body of [
            { "citations": ["410 U.S. 113"], "text": "410 U.S. 113" },
            {},
        ] as Json[]
    ) {
        await assertRejects(
            () => estimateEndpoint(unit, { body }),
            Error,
            "INVALID_INPUT",
        );
    }
    // the accepted twins
    await estimateEndpoint(unit, { "body": { "citations": ["410 U.S. 113"] } });
    await estimateEndpoint(unit, { "body": { "text": "410 U.S. 113" } });
});

Deno.test({
    name: `${ID} live (gated on VAQUILL_API_KEY)`,
    ignore: liveSkip("vaquill"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: INPUT,
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        const out = result.output as Record<string, Json>;
        assert(Array.isArray(out.results));
    },
});

Deno.test("vaquill#us/cases/resolve: a repeated citation beside a miss bills once", async () => {
    const fixture = await loadFixture(`${FIXTURES}cl-case-resolve-ok.json`);
    const citations = ["410 U.S. 113", "410 U.S. 113", "999 F.3d 9999"];
    const body = fixture.calls[0].res.body as Record<string, Json>;
    const [hit, miss] = body.results as Record<string, Json>[];
    body.results = [hit, { ...hit, index: 1 }, { ...miss, index: 2 }];
    fixture.calls[0].req.body = { citations };
    const result = await runEndpoint({
        unit: await testSealedUnit("vaquill#us/cases/resolve"),
        input: { body: { citations } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.usage, {
        credits: { default: 1 },
        evidence: { RESULT: 1 },
    });
});

Deno.test("vaquill#us/cases/resolve: matched = Vaquill's distinct citations less its distinct misses", async () => {
    // 12 citations sent, 9 distinct to Vaquill, 2 of them not_found
    const fixture = await loadFixture(
        `${FIXTURES}cl-case-resolve-mixed-ok.json`,
    );
    const input = { body: fixture.calls[0].req.body as Json };
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({ unit, input, mode: "replay", fixture });
    assertEquals(result.usage, {
        credits: { default: 7 },
        evidence: { RESULT: 7 },
    });
    // the hold counts the distinct strings sent, before Vaquill folds them
    assertEquals((await estimateEndpoint(unit, input)).credits, {
        default: 11,
    });
});

Deno.test("vaquill#us/cases/resolve: text bills the citations Vaquill found in it and matched", async () => {
    const unit = await testSealedUnit(ID);
    const input = {
        body: {
            text: "See 323 U. S. 134, 140; Gray v. Powell, 314 U. S. 402; " +
                "322 U. S. 111; Michigan v. EPA, 576 U. S. 743, 750; " +
                "522 U. S. 359, 374; 517 U. S. 735; 545 U. S. 967.",
        },
    };
    const result = await runEndpoint({
        unit,
        input,
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}cl-case-resolve-text-ok.json`),
    });
    assertEquals(result.usage, {
        credits: { default: 7 },
        evidence: { RESULT: 7 },
    });
    // the hold counts the citation shapes in the text
    assertEquals((await estimateEndpoint(unit, input)).credits, {
        default: 7,
    });
});
