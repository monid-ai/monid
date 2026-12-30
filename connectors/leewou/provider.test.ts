import { assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { RunInput } from "@shared/core";
import {
    estimateEndpoint,
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";

const HERE = fromFileUrl(new URL("./", import.meta.url));

/**
 * Leewou's draw per endpoint, from the `**Cost:**` line of each operation
 * in https://api.leewou.com/docs (checked 2026-12-09): search 1 per creator
 * returned, report 65, contacts 16, audience overlap 40 per creator
 * compared, email lookup 4 per matched email, reach estimate 10, purchase
 * intent 150, brand collaborations 20, and nothing for lookup and the
 * dictionaries. `settled` is what each endpoint's happy chain settles on
 * Leewou's receipt; `ceiling` is the pre-run estimate for the same input.
 * Written as LITERALS on purpose (clay D7a): deriving them from each doc's
 * own model would make this test a tautology. A new endpoint must state
 * its row here.
 */
const RATE: Record<
    string,
    {
        folder: string;
        fixture: string;
        input: RunInput;
        settled: Record<string, unknown>;
        ceiling: Record<string, number>;
    }
> = {
    "leewou#creators/search": {
        folder: "creators-search",
        fixture: "happy",
        input: {
            body: {
                platform: "instagram",
                filters: {
                    creator: {
                        account_types: ["business"],
                        followers: { min: 1000000 },
                    },
                    content: { keywords: "energy drink" },
                },
                page_size: 2,
            },
        },
        settled: { credits: { default: 2 }, evidence: { CREDIT: 2 } },
        ceiling: { default: 2 },
    },
    "leewou#creators/report": {
        folder: "creators-report",
        fixture: "happy",
        input: {
            body: {
                platform: "instagram",
                username: "liquiddeath",
                format: "summary",
            },
        },
        settled: { credits: { default: 65 }, evidence: { CREDIT: 65 } },
        ceiling: { default: 65 },
    },
    "leewou#creators/contacts": {
        folder: "creators-contacts",
        fixture: "happy",
        input: { body: { platform: "instagram", username: "liquiddeath" } },
        settled: { credits: { default: 16 }, evidence: { CREDIT: 16 } },
        ceiling: { default: 16 },
    },
    "leewou#creators/audience-overlap": {
        folder: "creators-audience-overlap",
        fixture: "happy",
        input: {
            body: {
                platform: "instagram",
                usernames: ["liquiddeath", "redbull"],
            },
        },
        settled: { credits: { default: 80 }, evidence: { CREDIT: 80 } },
        ceiling: { default: 80 },
    },
    "leewou#creators/email-lookup": {
        folder: "creators-email-lookup",
        fixture: "synthetic-matched",
        input: {
            body: { emails: ["creator@example.com", "nobody@example.com"] },
        },
        settled: { credits: { default: 4 }, evidence: { CREDIT: 4 } },
        ceiling: { default: 8 },
    },
    "leewou#creators/reach-estimate": {
        folder: "creators-reach-estimate",
        fixture: "happy",
        input: {
            body: {
                platform: "instagram",
                username: "liquiddeath",
                content_type: "reel",
            },
        },
        settled: { credits: { default: 10 }, evidence: { CREDIT: 10 } },
        ceiling: { default: 10 },
    },
    "leewou#creators/purchase-intent": {
        folder: "creators-purchase-intent",
        fixture: "happy",
        input: { body: { platform: "instagram", username: "liquiddeath" } },
        settled: { credits: { default: 150 }, evidence: { CREDIT: 150 } },
        ceiling: { default: 150 },
    },
    "leewou#brands/collaborations": {
        folder: "brands-collaborations",
        fixture: "happy",
        input: {
            body: { platform: "instagram", brand: "liquiddeath", limit: 10 },
        },
        settled: { credits: { default: 20 }, evidence: { CREDIT: 20 } },
        ceiling: { default: 20 },
    },
    "leewou#creators/lookup": {
        folder: "creators-lookup",
        fixture: "happy",
        input: {
            queryParams: { platform: "instagram", query: "liquidd", limit: 2 },
        },
        settled: { credits: {}, evidence: {} },
        ceiling: {},
    },
    "leewou#dictionaries/locations": {
        folder: "dictionaries-locations",
        fixture: "happy",
        input: {
            queryParams: { platform: "instagram", query: "Par", limit: 2 },
        },
        settled: { credits: {}, evidence: {} },
        ceiling: {},
    },
    "leewou#dictionaries/interests": {
        folder: "dictionaries-interests",
        fixture: "happy",
        input: { queryParams: { platform: "instagram" } },
        settled: { credits: {}, evidence: {} },
        ceiling: {},
    },
    "leewou#dictionaries/languages": {
        folder: "dictionaries-languages",
        fixture: "happy",
        input: { queryParams: { platform: "tiktok" } },
        settled: { credits: {}, evidence: {} },
        ceiling: {},
    },
    "leewou#dictionaries/brands": {
        folder: "dictionaries-brands",
        fixture: "happy",
        input: { queryParams: { query: "nik", limit: 2 } },
        settled: { credits: {}, evidence: {} },
        ceiling: {},
    },
    "leewou#dictionaries/topics": {
        folder: "dictionaries-topics",
        fixture: "happy",
        input: {
            queryParams: { platform: "instagram", query: "vegan", limit: 2 },
        },
        settled: { credits: {}, evidence: {} },
        ceiling: {},
    },
    "leewou#dictionaries/categories": {
        folder: "dictionaries-categories",
        fixture: "happy",
        input: { queryParams: { query: "fitness", limit: 2 } },
        settled: { credits: {}, evidence: {} },
        ceiling: {},
    },
    "leewou#dictionaries/hashtags": {
        folder: "dictionaries-hashtags",
        fixture: "happy",
        input: {
            queryParams: { platform: "tiktok", query: "travel", limit: 2 },
        },
        settled: { credits: {}, evidence: {} },
        ceiling: {},
    },
};

const JOBS = [
    "leewou#brands/collaborations",
    "leewou#creators/audience-overlap",
    "leewou#creators/email-lookup",
    "leewou#creators/purchase-intent",
    "leewou#creators/reach-estimate",
];

const leewouIds = async (): Promise<string[]> => {
    const bundle = await testBundle();
    return Object.keys(bundle.endpoints)
        .filter((id) => id.startsWith("leewou#"))
        .sort();
};

Deno.test("leewou: the literal rate table covers exactly the compiled endpoints", async () => {
    const ids = await leewouIds();
    assertEquals(ids.length, 16);
    assertEquals(ids, Object.keys(RATE).sort());
});

Deno.test("leewou: every happy chain settles Leewou's receipt, under its ceiling", async () => {
    for (const [id, row] of Object.entries(RATE)) {
        const unit = await testSealedUnit(id);
        const fixture = await loadFixture(
            `${HERE}endpoints/${row.folder}/fixtures/${row.fixture}.json`,
        );
        const result = await runEndpoint({
            unit,
            input: row.input,
            mode: "replay",
            fixture,
        });
        assertEquals(result.httpStatus, 200, id);
        assertEquals(result.isProviderError, false, id);
        assertEquals(result.usage, row.settled, id);
        assertEquals(
            (await estimateEndpoint(unit, row.input)).credits,
            row.ceiling,
            id,
        );
    }
});

Deno.test("leewou: fn provenance — one auth, one fromError, one receipt; one sync relay, one job lifecycle", async () => {
    const bundle = await testBundle();
    const ids = await leewouIds();
    const doc = (id: string) => bundle.endpoints[id];
    const search = doc("leewou#creators/search");
    const overlap = doc("leewou#creators/audience-overlap");
    for (const id of ids) {
        assertEquals(
            doc(id).request.url.startsWith("https://api.leewou.com/v1/"),
            true,
            id,
        );
        assertEquals(
            doc(id).auth.inject.$fn.key,
            search.auth.inject.$fn.key,
            id,
        );
        assertEquals(
            doc(id).output.fromError?.$fn.key,
            search.output.fromError?.$fn.key,
            id,
        );
        // the receipt is read once, at provider level, for every doc
        assertEquals(
            doc(id).usage.consolidate?.$fn.key,
            search.usage.consolidate?.$fn.key,
            id,
        );
        assertEquals(doc(id).output.fromResponse, undefined, id);
        // only search rewrites its request: it turns exclude_hidden off
        assertEquals(
            doc(id).input.toRequest !== undefined,
            id === "leewou#creators/search",
            id,
        );
        // every doc runs a lifecycle: the sync relay or the job one
        const shared = JOBS.includes(id) ? overlap : search;
        assertEquals(
            doc(id).lifecycle?.start.$fn.key,
            shared.lifecycle?.start.$fn.key,
            id,
        );
        assertEquals(
            doc(id).lifecycle?.poll?.$fn.key,
            shared.lifecycle?.poll?.$fn.key,
            id,
        );
    }
    // the two lifecycles are different fns; only jobs poll
    assertEquals(
        search.lifecycle?.start.$fn.key === overlap.lifecycle?.start.$fn.key,
        false,
    );
    assertEquals(search.lifecycle?.poll, undefined);
    assertEquals(typeof overlap.lifecycle?.poll?.$fn.key, "string");
    // the billed docs read the provider's receipt as their evidence
    const billed = ids.filter((id) => doc(id).usage.model.kind === "PER_UNIT");
    assertEquals(billed, [
        "leewou#brands/collaborations",
        "leewou#creators/audience-overlap",
        "leewou#creators/contacts",
        "leewou#creators/email-lookup",
        "leewou#creators/purchase-intent",
        "leewou#creators/reach-estimate",
        "leewou#creators/report",
        "leewou#creators/search",
    ]);
    for (const id of billed) {
        assertEquals(
            doc(id).usage.evidence.$fn.key,
            search.usage.evidence.$fn.key,
            id,
        );
    }
    // the job budgets cover Leewou's slowest case for each analysis
    assertEquals(
        JOBS.map((id) => doc(id).timeouts),
        [
            { requestMs: 30_000, runMs: 780_000, pollMs: 5_000 },
            { requestMs: 30_000, runMs: 780_000, pollMs: 3_000 },
            { requestMs: 30_000, runMs: 600_000, pollMs: 3_000 },
            { requestMs: 30_000, runMs: 2_820_000, pollMs: 30_000 },
            { requestMs: 30_000, runMs: 420_000, pollMs: 3_000 },
        ],
    );
});
