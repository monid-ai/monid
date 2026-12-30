import { assert, assertEquals } from "@std/assert";
import type { Json } from "@shared/core";
import {
    estimateEndpoint,
    liveSkip,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import { assertGate, PROVIDER_UNAVAILABLE, replay } from "../../test-data.ts";

const ID = "metix#entity/v1/researchers/detail-by-id";
const ids = ["SyNtHeTiCrEsEaRcH0000A", "SyNtHeTiCrEsEaRcH0000B"];

Deno.test("metix#entity/v1/researchers/detail-by-id happy (synthetic): a partial block costs 3, whole output", async () => {
    const { result, recorded } = await replay(
        ID,
        { researcher_ids: ids },
        "synthetic-researchers-detail-ok",
    );
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    // 3 * ceil(2 / 5) = 3, off the integer `found`.
    assertEquals(result.usage, {
        credits: { default: 3 },
        evidence: { RESULT: 2 },
    });
    assertEquals(result.output, recorded);
});

Deno.test("metix#entity/v1/researchers/detail-by-id none found: bills 0", async () => {
    const none = {
        code: 200,
        msg: "ok",
        data: { total: 1, found: 0, not_found: ["x"], results: [] },
    };
    const { result } = await replay(
        ID,
        { researcher_ids: ["x"] },
        "synthetic-researchers-detail-ok",
        none,
    );
    assertEquals(result.usage, { credits: {}, evidence: { RESULT: 0 } });
    assertEquals(result.output, none);
});

Deno.test("metix#entity/v1/researchers/detail-by-id provider error (401): neutral, zero usage", async () => {
    const { result } = await replay(
        ID,
        { researcher_ids: ids },
        "recorded-unauthorized",
    );
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, PROVIDER_UNAVAILABLE);
});

Deno.test("metix#entity/v1/researchers/detail-by-id: the schema gate", async () => {
    await assertGate(ID, "synthetic-researchers-detail-ok", {
        rejected: [
            {},
            { researcher_ids: [] },
            { researcher_ids: Array(101).fill("x") },
            { researcher_ids: "one-id-not-a-list" },
            { profile_ids: ids },
            // Strict: Metix ignores a misspelled key and bills the record.
            { researcher_ids: ids, _sourc: ["id"] },
        ],
        passing: [
            { researcher_ids: Array(100).fill("x") },
            { researcher_ids: ids, _source: ["name", "affiliations"] },
            { researcher_ids: ids, source: false },
        ],
    });
});

Deno.test("metix#entity/v1/researchers/detail-by-id estimate: 3 credits per block of 5", async () => {
    const unit = await testSealedUnit(ID);
    for (const [count, credits] of [[1, 3], [5, 3], [6, 6], [100, 60]]) {
        assertEquals(
            await estimateEndpoint(unit, {
                body: { researcher_ids: Array(count).fill("x") },
            }),
            { credits: { default: credits }, evidence: { RESULT: count } },
        );
    }
});

Deno.test({
    name:
        "metix#entity/v1/researchers/detail-by-id live (gated on METIX_CREDENTIALS_API_KEY)",
    ignore: liveSkip("metix"),
    fn: async () => {
        // A read needs an ID a search returned, so search first. Both bill.
        const search = await runEndpoint({
            unit: await testSealedUnit("metix#v1/researchers/query"),
            input: {
                body: {
                    where: { all: [{ field: "h_index", gte: 100 }] } as Json,
                    size: 1,
                },
            },
            mode: "live",
        });
        const found = search.output as { data: { researcher_ids: string[] } };
        assert(
            found.data.researcher_ids.length > 0,
            "the search returned an ID",
        );
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { body: { researcher_ids: found.data.researcher_ids } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        // Shape, not amounts: the replay and estimate tests pin those.
        const { data } = result.output as {
            data: { found: number; results: Json[] };
        };
        assertEquals(typeof data.found, "number");
        assertEquals(data.results.length, data.found);
        assertEquals(result.usage.evidence.RESULT, data.found);
    },
});
