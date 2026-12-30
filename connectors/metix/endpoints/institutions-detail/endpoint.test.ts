import { assert, assertEquals } from "@std/assert";
import type { Json } from "@shared/core";
import {
    estimateEndpoint,
    liveSkip,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import { assertGate, PROVIDER_UNAVAILABLE, replay } from "../../test-data.ts";

const ID = "metix#entity/v1/institutions/detail-by-id";
const ids = ["0Wmub9eGn1j9_thgm3fulA"];

Deno.test("metix#entity/v1/institutions/detail-by-id happy (recorded): a partial block costs 3, whole output", async () => {
    const { result, recorded } = await replay(
        ID,
        { institution_ids: ids },
        "recorded-institutions-detail-ok",
    );
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    // 3 * ceil(1 / 5) = 3, off the integer `found`.
    assertEquals(result.usage, {
        credits: { default: 3 },
        evidence: { RESULT: 1 },
    });
    assertEquals(result.output, recorded);
});

Deno.test("metix#entity/v1/institutions/detail-by-id none found: bills 0", async () => {
    const none = {
        code: 200,
        msg: "ok",
        data: { total: 1, found: 0, not_found: ["x"], results: [] },
    };
    const { result } = await replay(
        ID,
        { institution_ids: ["x"] },
        "recorded-institutions-detail-ok",
        none,
    );
    assertEquals(result.usage, { credits: {}, evidence: { RESULT: 0 } });
    assertEquals(result.output, none);
});

Deno.test("metix#entity/v1/institutions/detail-by-id provider error (401): neutral, zero usage", async () => {
    const { result } = await replay(
        ID,
        { institution_ids: ids },
        "recorded-unauthorized",
    );
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, PROVIDER_UNAVAILABLE);
});

Deno.test("metix#entity/v1/institutions/detail-by-id: the schema gate", async () => {
    await assertGate(ID, "recorded-institutions-detail-ok", {
        rejected: [
            {},
            { institution_ids: [] },
            { institution_ids: Array(101).fill("x") },
            { institution_ids: "one-id-not-a-list" },
            { profile_ids: ids },
            // Strict: Metix ignores a misspelled key and bills the record.
            { institution_ids: ids, _sourc: ["id"] },
        ],
        passing: [
            { institution_ids: Array(100).fill("x") },
            { institution_ids: ids, _source: ["name"] },
            { institution_ids: ids, source: false },
        ],
    });
});

Deno.test("metix#entity/v1/institutions/detail-by-id estimate: 3 credits per block of 5", async () => {
    const unit = await testSealedUnit(ID);
    for (const [count, credits] of [[1, 3], [5, 3], [6, 6], [100, 60]]) {
        assertEquals(
            await estimateEndpoint(unit, {
                body: { institution_ids: Array(count).fill("x") },
            }),
            { credits: { default: credits }, evidence: { RESULT: count } },
        );
    }
});

Deno.test({
    name:
        "metix#entity/v1/institutions/detail-by-id live (gated on METIX_CREDENTIALS_API_KEY)",
    ignore: liveSkip("metix"),
    fn: async () => {
        // A read needs an ID a search returned, so search first. Both bill.
        const search = await runEndpoint({
            unit: await testSealedUnit("metix#v1/institutions/query"),
            input: {
                body: {
                    where: { all: [{ field: "acronyms", eq: "MIT" }] } as Json,
                    size: 1,
                },
            },
            mode: "live",
        });
        const found = search.output as { data: { institution_ids: string[] } };
        assert(
            found.data.institution_ids.length > 0,
            "the search returned an ID",
        );
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { body: { institution_ids: found.data.institution_ids } },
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
