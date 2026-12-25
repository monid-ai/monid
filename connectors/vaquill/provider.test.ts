import { assert, assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    estimateEndpoint,
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";
import { ACT_ID_SHAPE } from "./schema/common.ts";

const FIXTURES = fromFileUrl(new URL("./fixtures/", import.meta.url));
const A = "USC_T42_C21_S1983";
const CA = "STATE_CA_Cciv_D3_P4_T5_C2_S1950.7";
const CASE = "USCASE_0317200C1D24FE400868";
const JUDGE = "USJDG_3BAB374AFEC35377BAA5";
const OPINION = "USOP_A01A5050660B5D6F195A";

type Row = { fixture: string; input: RunInput; usage: Record<string, unknown> };

/**
 * One recorded answer per endpoint, and the usage it settles.
 *
 * `credits` is the bill: Vaquill's `creditsConsumed` receipt, which wins
 * over the derived fold on every endpoint but the two resolvers. Most
 * fixtures were recorded before Vaquill's 2026-12-17 price cut, so their
 * receipt sits above today's card and `mismatch.derived` carries the gap:
 * THAT is the literal that pins our rate to the card
 * (https://api.vaquill.ai/api/v1/api-credits/pricing, read 2026-12-22). A
 * row with no `mismatch` is one where the old receipt and today's rate
 * agree. Written as LITERALS on purpose: deriving them from each doc's own
 * model would make the test a tautology. A new endpoint states its row here.
 */
const RATE: Record<string, Row> = {
    "vaquill#us/statutes/search": {
        fixture: "search-ok",
        input: {
            body: {
                query: "insider trading penalties",
                limit: 2,
                fields: [
                    "actId",
                    "citation",
                    "title",
                    "excerpt",
                    "corpusType",
                    "state",
                    "goodLawStatus",
                ],
            },
        },
        usage: {
            credits: { default: 4 },
            evidence: { call: 1 },
            mismatch: { derived: { default: 2 } },
        },
    },
    "vaquill#us/statutes/sections": {
        fixture: "sections-partial-ok",
        input: { body: { actIds: [A, "USC_T99_C99_S9999"] } },
        usage: {
            credits: { default: 2 },
            evidence: { section: 1 },
            mismatch: { derived: { default: 1 } },
        },
    },
    "vaquill#us/statutes/resolve": {
        fixture: "resolve-ok",
        input: { body: { citations: ["42 U.S.C. 1983"] } },
        usage: { credits: { default: 1 }, evidence: { RESULT: 1 } },
    },
    "vaquill#us/statutes/count": {
        fixture: "count-ok",
        input: { body: { corpusType: "USC", titleNumber: 42 } },
        usage: { credits: { default: 1 }, evidence: { RESULT: 1 } },
    },
    "vaquill#us/statutes/divisions": {
        fixture: "divisions-ok",
        input: {
            queryParams: {
                corpusType: "USC",
                titleNumber: 42,
                chapter: "21",
            },
        },
        usage: { credits: { default: 1 }, evidence: { RESULT: 1 } },
    },
    "vaquill#us/statutes/coverage": {
        fixture: "coverage-ok",
        input: {},
        usage: { credits: {}, evidence: {} },
    },
    "vaquill#us/statutes/section/{act_id}": {
        fixture: "section-ok",
        input: { pathParams: { act_id: A } },
        usage: {
            credits: { default: 2 },
            evidence: { call: 1 },
            mismatch: { derived: { default: 1 } },
        },
    },
    "vaquill#us/statutes/section/{act_id}/body": {
        fixture: "body-ok",
        input: { pathParams: { act_id: A }, queryParams: { format: "plain" } },
        usage: {
            credits: { default: 6 },
            evidence: { call: 1 },
            mismatch: { derived: { default: 2 } },
        },
    },
    "vaquill#us/statutes/section/{act_id}/related": {
        fixture: "related-ok",
        input: { pathParams: { act_id: A }, queryParams: { limit: 1 } },
        usage: { credits: { default: 2 }, evidence: { call: 1 } },
    },
    "vaquill#us/statutes/section/{act_id}/changes": {
        fixture: "changes-ok",
        input: {
            pathParams: { act_id: "USC_T26_C1_S1" },
            queryParams: { limit: 3 },
        },
        usage: { credits: { default: 1 }, evidence: { call: 1 } },
    },
    "vaquill#us/statutes/section/{act_id}/cited-by": {
        fixture: "cited-by-ok",
        input: { pathParams: { act_id: A }, queryParams: { limit: 2 } },
        usage: { credits: { default: 2 }, evidence: { call: 1 } },
    },
    "vaquill#us/statutes/section/{act_id}/definitions": {
        fixture: "definitions-ok",
        input: { pathParams: { act_id: A } },
        usage: {
            credits: { default: 4 },
            evidence: { call: 1 },
            mismatch: { derived: { default: 2 } },
        },
    },
    "vaquill#us/statutes/section/{act_id}/cross-state": {
        fixture: "cross-state-ok",
        input: { pathParams: { act_id: CA }, queryParams: { limit: 3 } },
        usage: {
            credits: { default: 6 },
            evidence: { call: 1 },
            mismatch: { derived: { default: 2 } },
        },
    },
    "vaquill#us/cases/search": {
        fixture: "cl-case-search-ok",
        input: {
            body: { query: "qualified immunity excessive force", limit: 2 },
        },
        usage: {
            credits: { default: 4 },
            evidence: { RESULT: 1 },
            mismatch: { derived: { default: 2 } },
        },
    },
    "vaquill#us/cases/resolve": {
        fixture: "cl-case-resolve-ok",
        input: { body: { citations: ["410 U.S. 113", "999 F.3d 9999"] } },
        usage: { credits: { default: 1 }, evidence: { RESULT: 1 } },
    },
    "vaquill#us/cases/{case_id}": {
        fixture: "cl-case-ok",
        input: { pathParams: { case_id: CASE } },
        usage: {
            credits: { default: 2 },
            evidence: { RESULT: 1 },
            mismatch: { derived: { default: 1 } },
        },
    },
    "vaquill#us/cases/batch": {
        fixture: "cl-cases-batch-ok",
        input: { body: { caseIds: [CASE, "USCASE_00000000000000000000"] } },
        usage: {
            credits: { default: 2 },
            evidence: { RESULT: 1 },
            mismatch: { derived: { default: 1 } },
        },
    },
    "vaquill#us/cases/list": {
        fixture: "cl-cases-list-ok",
        input: { queryParams: { courtId: ["US_FED_SCOTUS"], limit: 2 } },
        usage: { credits: { default: 1 }, evidence: { RESULT: 1 } },
    },
    "vaquill#us/cases/changes": {
        fixture: "cl-cases-changes-ok",
        input: { queryParams: { since: "2026-12-01T00:00:00Z", limit: 2 } },
        usage: { credits: { default: 1 }, evidence: { RESULT: 1 } },
    },
    "vaquill#us/cases/{case_id}/citations": {
        fixture: "cl-case-citations-ok",
        input: { pathParams: { case_id: CASE }, queryParams: { limit: 2 } },
        usage: { credits: { default: 1 }, evidence: { RESULT: 1 } },
    },
    "vaquill#us/cases/{case_id}/parentheticals": {
        fixture: "cl-case-parentheticals-ok",
        input: { pathParams: { case_id: CASE }, queryParams: { limit: 2 } },
        usage: { credits: { default: 1 }, evidence: { RESULT: 1 } },
    },
    "vaquill#us/cases/{case_id}/statutes": {
        fixture: "cl-case-statutes-ok",
        input: {
            pathParams: { case_id: "USCASE_D6761FFD30B3C775F6EB" },
            queryParams: { limit: 100 },
        },
        usage: { credits: { default: 1 }, evidence: { RESULT: 1 } },
    },
    "vaquill#us/opinions/{opinion_id}": {
        fixture: "cl-opinion-ok",
        input: {
            pathParams: { opinion_id: OPINION },
            queryParams: { format: "text" },
        },
        usage: {
            credits: { default: 6 },
            evidence: { RESULT: 1 },
            mismatch: { derived: { default: 2 } },
        },
    },
    "vaquill#us/opinions/batch": {
        fixture: "cl-opinions-batch-ok",
        input: {
            body: {
                opinionIds: [OPINION, "USOP_00000000000000000000"],
                format: "text",
            },
        },
        usage: {
            credits: { default: 6 },
            evidence: { RESULT: 1 },
            mismatch: { derived: { default: 2 } },
        },
    },
    "vaquill#us/opinions/{opinion_id}/citations": {
        fixture: "cl-opinion-citations-ok",
        input: {
            pathParams: { opinion_id: OPINION },
            queryParams: { limit: 2 },
        },
        usage: { credits: { default: 1 }, evidence: { RESULT: 1 } },
    },
    "vaquill#us/courts": {
        fixture: "cl-courts-ok",
        input: { queryParams: { system: "federal", limit: 2 } },
        usage: { credits: {}, evidence: {} },
    },
    "vaquill#us/courts/{court_id}": {
        fixture: "cl-court-ok",
        input: {
            pathParams: { court_id: "US_FED_SCOTUS" },
            queryParams: { include: "coverage" },
        },
        usage: { credits: {}, evidence: {} },
    },
    "vaquill#us/judges": {
        fixture: "cl-judges-ok",
        input: { queryParams: { name: "Sotomayor", limit: 2 } },
        usage: {
            credits: { default: 2 },
            evidence: { RESULT: 1 },
            mismatch: { derived: { default: 1 } },
        },
    },
    "vaquill#us/judges/{judge_id}": {
        fixture: "cl-judge-ok",
        input: { pathParams: { judge_id: JUDGE } },
        usage: {
            credits: { default: 2 },
            evidence: { judge: 1 },
            mismatch: { derived: { default: 1 } },
        },
    },
    "vaquill#us/judges/{judge_id}/disclosures": {
        fixture: "cl-judge-disclosures-ok",
        input: { pathParams: { judge_id: JUDGE }, queryParams: { limit: 2 } },
        usage: { credits: { default: 1 }, evidence: { RESULT: 1 } },
    },
    "vaquill#us/dockets/list": {
        fixture: "cl-dockets-list-ok",
        input: { queryParams: { courtId: "US_FED_CA9", limit: 2 } },
        usage: { credits: { default: 2 }, evidence: { RESULT: 1 } },
    },
    "vaquill#us/dockets/{docket_id}": {
        fixture: "cl-docket-ok",
        input: { pathParams: { docket_id: "USDKT_A88870EFFDBBD5C3E802" } },
        usage: {
            credits: { default: 2 },
            evidence: { RESULT: 1 },
            mismatch: { derived: { default: 1 } },
        },
    },
    "vaquill#us/oral-arguments/list": {
        fixture: "cl-oral-arguments-list-ok",
        input: { queryParams: { courtId: "US_FED_SCOTUS", limit: 2 } },
        usage: { credits: { default: 1 }, evidence: { RESULT: 1 } },
    },
    "vaquill#us/oral-arguments/{argument_id}": {
        fixture: "cl-oral-argument-ok",
        input: { pathParams: { argument_id: "USARG_5AFE93558DBD3D47A512" } },
        usage: {
            credits: { default: 2 },
            evidence: { RESULT: 1 },
            mismatch: { derived: { default: 1 } },
        },
    },
};

/**
 * Answers Vaquill recorded at a ZERO receipt (`creditsConsumed: 0`). Each
 * endpoint's evidence reads the same answer as empty, so the derived fold is
 * zero too and the call settles at nothing: a flat line would fold to the
 * list price once the zero claim pruned away.
 */
const REFUNDED: (Row & { id: string })[] = [
    {
        id: "vaquill#us/statutes/count",
        fixture: "count-empty-ok",
        input: { body: { corpusType: "USC", titleNumber: 99 } },
        usage: { credits: {}, evidence: { RESULT: 0 } },
    },
    {
        id: "vaquill#us/statutes/divisions",
        fixture: "divisions-empty-ok",
        input: { queryParams: { corpusType: "USC", titleNumber: 99 } },
        usage: { credits: {}, evidence: { RESULT: 0 } },
    },
    {
        id: "vaquill#us/statutes/search",
        fixture: "search-filtered-empty-ok",
        input: {
            body: {
                query: "habeas corpus",
                corpusType: "USC",
                titleNumber: 99,
                limit: 1,
            },
        },
        usage: { credits: {}, evidence: { call: 0 } },
    },
    {
        id: "vaquill#us/statutes/section/{act_id}/body",
        fixture: "body-no-text-ok",
        input: {
            pathParams: { act_id: A },
            queryParams: { asOf: "1901-01-01" },
        },
        usage: { credits: {}, evidence: { call: 0 } },
    },
    {
        id: "vaquill#us/statutes/section/{act_id}/related",
        fixture: "related-empty-ok",
        input: { pathParams: { act_id: "CONST_US_A7_S1" } },
        usage: { credits: {}, evidence: { call: 0 } },
    },
    {
        id: "vaquill#us/statutes/section/{act_id}/cited-by",
        fixture: "cited-by-empty-ok",
        input: { pathParams: { act_id: CA } },
        usage: { credits: {}, evidence: { call: 0 } },
    },
    {
        id: "vaquill#us/statutes/section/{act_id}/definitions",
        fixture: "definitions-empty-ok",
        input: { pathParams: { act_id: CA } },
        usage: { credits: {}, evidence: { call: 0 } },
    },
    {
        id: "vaquill#us/statutes/section/{act_id}/cross-state",
        fixture: "cross-state-empty-ok",
        input: { pathParams: { act_id: A }, queryParams: { limit: 3 } },
        usage: { credits: {}, evidence: { call: 0 } },
    },
    {
        id: "vaquill#us/cases/{case_id}/statutes",
        fixture: "cl-case-statutes-unfinished-ok",
        input: { pathParams: { case_id: CASE }, queryParams: { limit: 1 } },
        usage: { credits: {}, evidence: { RESULT: 0 } },
    },
];

/**
 * Empty answers Vaquill CHARGED for. The receipt is the bill, so each one
 * settles at exactly what Vaquill took: nothing on our side declines the
 * claim because the answer came back empty.
 */
const CHARGED_EMPTY: { id: string; fixture: string; input: RunInput }[] = [
    {
        id: "vaquill#us/statutes/search",
        fixture: "search-empty-ok",
        input: {
            body: {
                query: "zzqxv plorfgh wuxtrel",
                matchType: "phrase",
                corpusType: "CONSTITUTION",
                limit: 1,
            },
        },
    },
    {
        id: "vaquill#us/statutes/section/{act_id}/body",
        fixture: "body-unavailable-ok",
        input: {
            pathParams: { act_id: "USC_T28_C85_S1343" },
            queryParams: { asOf: "1901-01-01" },
        },
    },
    {
        id: "vaquill#us/statutes/section/{act_id}/changes",
        fixture: "changes-empty-ok",
        input: { pathParams: { act_id: A }, queryParams: { limit: 3 } },
    },
    {
        id: "vaquill#us/statutes/section/{act_id}/cross-state",
        fixture: "cross-state-citation-empty-ok",
        input: { pathParams: { act_id: "42 USC 1983" } },
    },
    {
        id: "vaquill#us/cases/search",
        fixture: "cl-case-search-empty-ok",
        input: { body: { query: "zzqxv plonkwort frimble" } },
    },
    {
        id: "vaquill#us/cases/list",
        fixture: "cl-cases-list-empty-ok",
        input: {
            queryParams: {
                courtId: ["US_FED_SCOTUS"],
                dateFrom: "1600-01-01",
                dateTo: "1600-01-02",
            },
        },
    },
    {
        id: "vaquill#us/cases/changes",
        fixture: "cl-cases-changes-empty-ok",
        input: { queryParams: { since: "2027-06-01T00:00:00Z" } },
    },
    {
        id: "vaquill#us/cases/{case_id}/citations",
        fixture: "cl-case-citations-empty-ok",
        input: {
            pathParams: { case_id: CASE },
            queryParams: { offset: 10000 },
        },
    },
    {
        id: "vaquill#us/cases/{case_id}/parentheticals",
        fixture: "cl-case-parentheticals-empty-ok",
        input: {
            pathParams: { case_id: CASE },
            queryParams: { offset: 10000 },
        },
    },
    {
        id: "vaquill#us/cases/{case_id}/statutes",
        fixture: "cl-case-statutes-empty-ok",
        input: {
            pathParams: { case_id: "USCASE_BA60F9FBD21AE585E5BD" },
            queryParams: { offset: 10000 },
        },
    },
    {
        id: "vaquill#us/opinions/{opinion_id}/citations",
        fixture: "cl-opinion-citations-empty-ok",
        input: {
            pathParams: { opinion_id: OPINION },
            queryParams: { offset: 10000 },
        },
    },
    {
        id: "vaquill#us/judges",
        fixture: "cl-judges-empty-ok",
        input: { queryParams: { name: "Zzqxvplonk" } },
    },
    {
        id: "vaquill#us/judges/{judge_id}/disclosures",
        fixture: "cl-judge-disclosures-empty-ok",
        input: {
            pathParams: { judge_id: JUDGE },
            queryParams: { offset: 10000 },
        },
    },
    {
        id: "vaquill#us/dockets/list",
        fixture: "cl-dockets-list-empty-ok",
        input: {
            queryParams: {
                docketNumber: "zz-99-nope-77",
                courtId: "US_FED_CA9",
            },
        },
    },
    {
        id: "vaquill#us/oral-arguments/list",
        fixture: "cl-oral-arguments-list-empty-ok",
        input: {
            queryParams: { dateFrom: "1700-01-01", dateTo: "1700-01-02" },
        },
    },
];

/**
 * The priced add-ons, each on the answer that carries it: bodies on a
 * search (2 per row with text), the body on a section, the citation lookup
 * (1 on top), and a judge's stats (2 on top).
 */
const ADD_ONS: (Row & { id: string })[] = [
    {
        id: "vaquill#us/statutes/search",
        fixture: "search-bodies-ok",
        input: {
            body: {
                query: "insider trading penalties",
                limit: 2,
                includeBody: true,
                fields: ["actId", "citation", "title", "body"],
                excludeRepealed: false,
                offset: 0,
                excerptChars: 500,
                matchType: "any",
            },
        },
        usage: {
            credits: { default: 16 },
            evidence: { call: 1, body: 2 },
            mismatch: { derived: { default: 6 } },
        },
    },
    {
        id: "vaquill#us/statutes/section/{act_id}",
        fixture: "section-with-body-ok",
        input: {
            pathParams: { act_id: "USC_T17_C1_S107" },
            queryParams: { include: "body" },
        },
        usage: {
            credits: { default: 6 },
            evidence: { body: 1, call: 1 },
            mismatch: { derived: { default: 2 } },
        },
    },
    {
        id: "vaquill#us/statutes/section/{act_id}",
        fixture: "section-citation-ok",
        input: { pathParams: { act_id: "42 USC 1983" } },
        usage: {
            credits: { default: 4 },
            evidence: { lookup: 1, call: 1 },
            mismatch: { derived: { default: 2 } },
        },
    },
    {
        // the lookup is kept when the rest of the call is free
        id: "vaquill#us/statutes/section/{act_id}/cross-state",
        fixture: "cross-state-citation-empty-ok",
        input: { pathParams: { act_id: "42 USC 1983" } },
        usage: {
            credits: { default: 2 },
            evidence: { call: 0, lookup: 1 },
            mismatch: { derived: { default: 1 } },
        },
    },
    {
        id: "vaquill#us/judges/{judge_id}",
        fixture: "cl-judge-stats-ok",
        input: {
            pathParams: { judge_id: JUDGE },
            queryParams: { include: "stats" },
        },
        usage: {
            credits: { default: 4 },
            evidence: { stats: 1, judge: 1 },
            mismatch: { derived: { default: 3 } },
        },
    },
];

const replay = async (id: string, fixture: string, input: RunInput) => {
    const unit = await testSealedUnit(id);
    const loaded = await loadFixture(`${FIXTURES}${fixture}.json`);
    const result = await runEndpoint({
        unit,
        input,
        mode: "replay",
        fixture: loaded,
    });
    assertEquals(result.httpStatus, 200, `${id} ${fixture}`);
    assertEquals(result.isProviderError, false, `${id} ${fixture}`);
    return {
        result,
        receipt: (loaded.calls[0].res.body as Record<string, Json>)
            .creditsConsumed,
    };
};

const estimated = async (id: string, input: RunInput) =>
    (await estimateEndpoint(await testSealedUnit(id), input)).credits;

const vaquillIds = async (): Promise<string[]> => {
    const bundle = await testBundle();
    return Object.keys(bundle.endpoints)
        .filter((id) => id.startsWith("vaquill#"))
        .sort();
};

Deno.test("vaquill: the literal rate table covers exactly the compiled endpoints", async () => {
    const ids = await vaquillIds();
    assertEquals(ids.length, 34);
    assertEquals(ids, Object.keys(RATE).sort());
});

Deno.test("vaquill: every endpoint settles its recorded answer, and the receipt leaves the payload", async () => {
    for (const [id, { fixture, input, usage }] of Object.entries(RATE)) {
        const { result } = await replay(id, fixture, input);
        assertEquals(result.usage, usage, id);
        const output = result.output as Record<string, Json>;
        assertEquals("creditsConsumed" in output, false, id);
        // coverage reports its receipt under `meta`; that copy goes too
        const meta = output.meta;
        if (meta !== undefined && meta !== null && typeof meta === "object") {
            assertEquals(
                "creditsConsumed" in (meta as Record<string, Json>),
                false,
                `${id} carries a nested receipt`,
            );
        }
    }
});

Deno.test("vaquill: an answer Vaquill did not charge for settles at nothing", async () => {
    for (const { id, fixture, input, usage } of REFUNDED) {
        const { result, receipt } = await replay(id, fixture, input);
        // the fixture really did record a zero charge, not an absent one
        assertEquals(receipt, 0, fixture);
        assertEquals(result.usage, usage, `${id} ${fixture}`);
    }
});

Deno.test("vaquill: an empty answer Vaquill charged for settles at its receipt", async () => {
    for (const { id, fixture, input } of CHARGED_EMPTY) {
        const { result, receipt } = await replay(id, fixture, input);
        assert(
            typeof receipt === "number" && receipt > 0,
            `${fixture} must record a vendor charge`,
        );
        assertEquals(result.usage.credits, { default: receipt }, fixture);
    }
});

Deno.test("vaquill: each add-on settles on the answer that carries it", async () => {
    for (const { id, fixture, input, usage } of ADD_ONS) {
        const { result } = await replay(id, fixture, input);
        assertEquals(result.usage, usage, `${id} ${fixture}`);
    }
    // the hold quotes each add-on the input asks for
    assertEquals(
        await estimated("vaquill#us/statutes/search", ADD_ONS[0].input),
        { default: 6 },
    );
    assertEquals(
        await estimated("vaquill#us/statutes/section/{act_id}", {
            pathParams: { act_id: "42 USC 1983" },
            queryParams: { include: "body" },
        }),
        { default: 3 },
    );
    assertEquals(
        await estimated("vaquill#us/judges/{judge_id}", ADD_ONS[4].input),
        { default: 3 },
    );
    assertEquals(
        await estimated("vaquill#us/statutes/sections", {
            body: { actIds: [A, "42 USC 1983", "42 USC 1983"] },
        }),
        { default: 3 },
    );
});

Deno.test("vaquill: a resolver bills the citations it answered, not Vaquill's receipt", async () => {
    const cases = "vaquill#us/cases/resolve";
    // 12 citations, 9 distinct to Vaquill, 2 of them not_found: 7 matched
    const mixed = await loadFixture(`${FIXTURES}cl-case-resolve-mixed-ok.json`);
    const mixedInput = { body: mixed.calls[0].req.body as Json };
    const text = {
        body: {
            text: "See 323 U. S. 134, 140; Gray v. Powell, 314 U. S. 402; " +
                "322 U. S. 111; Michigan v. EPA, 576 U. S. 743, 750; " +
                "522 U. S. 359, 374; 517 U. S. 735; 545 U. S. 967.",
        },
    };
    const statutes = {
        body: { citations: ["42 U.S.C. 1983", "99 Z.Z.C. 12345"] },
    };
    for (
        const [id, fixture, input, matched, receipt] of [
            [cases, "cl-case-resolve-mixed-ok", mixedInput, 7, 18],
            [cases, "cl-case-resolve-text-ok", text, 7, 14],
            [
                "vaquill#us/statutes/resolve",
                "resolve-partial-ok",
                statutes,
                1,
                4,
            ],
        ] as const
    ) {
        const run = await replay(id, fixture, input);
        assertEquals(run.receipt, receipt, fixture);
        // a clean fold: the claim is declined, so no `mismatch` rides out
        assertEquals(run.result.usage, {
            credits: { default: matched },
            evidence: { RESULT: matched },
        }, fixture);
    }
    // the hold: distinct strings sent, distinct citation shapes in a text
    assertEquals(await estimated(cases, mixedInput), { default: 11 });
    assertEquals(await estimated(cases, text), { default: 7 });
    assertEquals(await estimated("vaquill#us/statutes/resolve", statutes), {
        default: 2,
    });
});

Deno.test("vaquill: a resolver answer Vaquill did not charge for settles at nothing", async () => {
    for (
        const [id, fixture, input] of [
            [
                "vaquill#us/cases/resolve",
                "cl-case-resolve-ok",
                RATE[
                    "vaquill#us/cases/resolve"
                ].input,
            ],
            [
                "vaquill#us/statutes/resolve",
                "resolve-ok",
                RATE[
                    "vaquill#us/statutes/resolve"
                ].input,
            ],
        ] as const
    ) {
        for (const receipt of [0, undefined]) {
            const loaded = await loadFixture(`${FIXTURES}${fixture}.json`);
            const body = loaded.calls[0].res.body as Record<string, Json>;
            if (receipt === undefined) delete body.creditsConsumed;
            else body.creditsConsumed = receipt;
            const result = await runEndpoint({
                unit: await testSealedUnit(id),
                input,
                mode: "replay",
                fixture: loaded,
            });
            assertEquals(result.usage, {
                credits: {},
                evidence: { RESULT: 0 },
            }, `${fixture} receipt ${receipt}`);
        }
    }
});

Deno.test("vaquill: a batch bills the rows that came back, not the ids sent", async () => {
    // [endpoint, hold for the two ids sent, bill for the one row back]
    for (
        const [id, hold, bill] of [
            ["vaquill#us/cases/batch", 2, 1],
            ["vaquill#us/opinions/batch", 4, 2],
        ] as const
    ) {
        const { fixture, input } = RATE[id];
        const loaded = await loadFixture(`${FIXTURES}${fixture}.json`);
        const rows = (loaded.calls[0].res.body as Record<string, Json[]>)
            .results.length;
        assertEquals(rows, 1, `${fixture} answered one of two ids`);
        const { result } = await replay(id, fixture, input);
        assertEquals(result.usage.evidence, { RESULT: 1 }, id);
        assertEquals(result.usage.mismatch?.derived, { default: bill }, id);
        assertEquals(await estimated(id, input), { default: hold }, id);
    }
});

Deno.test("vaquill: an answer with a 0 or missing receipt bills nothing, on every endpoint", async () => {
    // Each recorded answer, with Vaquill's receipt set to 0 and then
    // removed: the hosted connector bills zero units at $0, so no count of
    // our own may stand in for a charge Vaquill did not report.
    for (const [id, { fixture, input }] of Object.entries(RATE)) {
        for (const receipt of [0, undefined]) {
            const loaded = await loadFixture(`${FIXTURES}${fixture}.json`);
            const body = loaded.calls[0].res.body as Record<string, Json>;
            if (receipt === undefined) delete body.creditsConsumed;
            else body.creditsConsumed = receipt;
            const result = await runEndpoint({
                unit: await testSealedUnit(id),
                input,
                mode: "replay",
                fixture: loaded,
            });
            assertEquals(result.isProviderError, false, id);
            assertEquals(
                result.usage.credits,
                {},
                `${id} receipt ${receipt}`,
            );
        }
    }
});

Deno.test("vaquill: every hook that tells a citation from an actId agrees with ACT_ID_SHAPE", async () => {
    const samples = [
        A,
        CA,
        "CONST_US_A7_S1",
        "a.b-c_d",
        "42 USC 1983",
        "42 U.S.C. § 1983",
        "AB_",
        "_AB",
        "A B_C",
    ];
    const single = [
        "vaquill#us/statutes/section/{act_id}",
        "vaquill#us/statutes/section/{act_id}/body",
        "vaquill#us/statutes/section/{act_id}/related",
        "vaquill#us/statutes/section/{act_id}/changes",
        "vaquill#us/statutes/section/{act_id}/cited-by",
        "vaquill#us/statutes/section/{act_id}/definitions",
        "vaquill#us/statutes/section/{act_id}/cross-state",
    ];
    for (const id of single) {
        const base = (await estimated(id, { pathParams: { act_id: A } }))
            .default ?? 0;
        for (const act_id of samples) {
            const lookup = ACT_ID_SHAPE.test(act_id) ? 0 : 1;
            assertEquals(
                await estimated(id, { pathParams: { act_id } }),
                { default: base + lookup },
                `${id} ${act_id}`,
            );
        }
    }
    for (const act_id of samples.slice(1)) {
        const lookup = ACT_ID_SHAPE.test(act_id) ? 0 : 1;
        assertEquals(
            await estimated("vaquill#us/statutes/sections", {
                body: { actIds: [A, act_id] },
            }),
            { default: 2 + lookup },
            `sections ${act_id}`,
        );
    }
});

Deno.test("vaquill: usage fn provenance: one auth, one provider consolidate, own evidence where metered", async () => {
    const bundle = await testBundle();
    const ids = await vaquillIds();
    const provider = bundle.endpoints["vaquill#us/statutes/coverage"];
    // the resolvers decline Vaquill's claim and bill their own count
    const ownConsolidate = [
        "vaquill#us/cases/resolve",
        "vaquill#us/statutes/resolve",
    ];
    for (const id of ids) {
        const doc = bundle.endpoints[id];
        assertEquals(doc.auth.inject.$fn.key, provider.auth.inject.$fn.key, id);
        assertEquals(
            doc.usage.consolidate?.$fn.key ===
                provider.usage.consolidate?.$fn.key,
            !ownConsolidate.includes(id),
            id,
        );
        // the validated input IS the wire request on every endpoint
        assertEquals(doc.input.toRequest, undefined, id);
        assertEquals(doc.output.fromResponse, undefined, id);
    }
    // every charged doc owns its evidence, which reads Vaquill's receipt;
    // only the free ones are compiler-synthesized
    const own = ids.filter((id) =>
        bundle.fnTable[bundle.endpoints[id].usage.evidence.$fn.key]
            .provenance !== "core#usage.synthesizedEmpty"
    );
    assertEquals(own.sort(), [
        "vaquill#us/cases/batch",
        "vaquill#us/cases/changes",
        "vaquill#us/cases/list",
        "vaquill#us/cases/resolve",
        "vaquill#us/cases/search",
        "vaquill#us/cases/{case_id}",
        "vaquill#us/cases/{case_id}/citations",
        "vaquill#us/cases/{case_id}/parentheticals",
        "vaquill#us/cases/{case_id}/statutes",
        "vaquill#us/dockets/list",
        "vaquill#us/dockets/{docket_id}",
        "vaquill#us/judges",
        "vaquill#us/judges/{judge_id}",
        "vaquill#us/judges/{judge_id}/disclosures",
        "vaquill#us/opinions/batch",
        "vaquill#us/opinions/{opinion_id}",
        "vaquill#us/opinions/{opinion_id}/citations",
        "vaquill#us/oral-arguments/list",
        "vaquill#us/oral-arguments/{argument_id}",
        "vaquill#us/statutes/count",
        "vaquill#us/statutes/divisions",
        "vaquill#us/statutes/resolve",
        "vaquill#us/statutes/search",
        "vaquill#us/statutes/section/{act_id}",
        "vaquill#us/statutes/section/{act_id}/body",
        "vaquill#us/statutes/section/{act_id}/changes",
        "vaquill#us/statutes/section/{act_id}/cited-by",
        "vaquill#us/statutes/section/{act_id}/cross-state",
        "vaquill#us/statutes/section/{act_id}/definitions",
        "vaquill#us/statutes/section/{act_id}/related",
        "vaquill#us/statutes/sections",
    ]);
});

Deno.test("vaquill: every endpoint stays on the documented base url", async () => {
    const bundle = await testBundle();
    for (const id of await vaquillIds()) {
        const url = bundle.endpoints[id].request.url;
        assert(
            url.startsWith("https://api.vaquill.ai/api/v1/us/"),
            `${id} left the documented US surface: ${url}`,
        );
    }
});
