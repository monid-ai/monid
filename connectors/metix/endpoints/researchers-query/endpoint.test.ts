import { assert, assertEquals } from "@std/assert";
import type { Json } from "@shared/core";
import {
    estimateEndpoint,
    liveSkip,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import { assertGate, PROVIDER_UNAVAILABLE, replay } from "../../test-data.ts";

const ID = "metix#v1/researchers/query";
const where = {
    "has_paper": { "all": [{ "field": "title", "match": "kv cache" }] },
} as Json;

Deno.test("metix#v1/researchers/query happy (synthetic): one block costs 3, whole output", async () => {
    const { result, recorded } = await replay(
        ID,
        { where, size: 2, order_by: "citations" },
        "synthetic-researchers-query-ok",
    );
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    // 3 * ceil(2 / 25) = 3
    assertEquals(result.usage, {
        credits: { default: 3 },
        evidence: { RESULT: 2 },
    });
    assertEquals(result.output, recorded);
});

Deno.test("metix#v1/researchers/query empty: no matches bills 0", async () => {
    const empty = {
        code: 200,
        msg: "ok",
        data: { researcher_ids: [], total: 0 },
    };
    const { result } = await replay(
        ID,
        { where, size: 25 },
        "synthetic-researchers-query-ok",
        empty,
    );
    assertEquals(result.usage, { credits: {}, evidence: { RESULT: 0 } });
    assertEquals(result.output, empty);
});

Deno.test("metix#v1/researchers/query provider error (401): neutral, zero usage", async () => {
    const { result } = await replay(
        ID,
        { where, size: 2 },
        "recorded-unauthorized",
    );
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, PROVIDER_UNAVAILABLE);
});

Deno.test("metix#v1/researchers/query too broad (recorded 400): the caller is told how to narrow it", async () => {
    const { result, recorded } = await replay(
        ID,
        { where, size: 1 },
        "recorded-paper-condition-too-broad",
    );
    assertEquals(result.httpStatus, 400);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const refusal = recorded as Record<string, Json>;
    assertEquals(result.output, {
        code: "paper_condition_too_broad",
        message: refusal.msg,
        docs_url: refusal.docs_url,
    });
});

Deno.test("metix#v1/researchers/query: the schema gate", async () => {
    await assertGate(ID, "synthetic-researchers-query-ok", {
        rejected: [
            {},
            { where },
            { where, size: 0 },
            { where, size: 10001 },
            { where, size: 2, sizee: 2 },
            { where, size: 2, order_by: 1 },
            { where, size: 2, paper_match: true },
            { size: 2 },
        ],
        passing: [
            { where, size: 1 },
            { where, size: 10000, after: null },
            { where, size: 1, order_by: "h_index", paper_match: "top" },
        ],
    });
});

Deno.test("metix#v1/researchers/query estimate: 3 credits per block of 25", async () => {
    const unit = await testSealedUnit(ID);
    for (const [size, credits] of [[1, 3], [25, 3], [26, 6], [10000, 1200]]) {
        assertEquals(
            await estimateEndpoint(unit, { body: { where, size } }),
            { credits: { default: credits }, evidence: { RESULT: size } },
        );
    }
});

Deno.test({
    name:
        "metix#v1/researchers/query live (gated on METIX_CREDENTIALS_API_KEY)",
    ignore: liveSkip("metix"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: {
                body: {
                    where: { all: [{ field: "h_index", gte: 100 }] } as Json,
                    size: 2,
                },
            },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        const { data } = result.output as { data: Record<string, Json> };
        assert(
            Array.isArray(data.researcher_ids),
            "researcher_ids array present",
        );
        assertEquals(result.usage.evidence.RESULT, data.researcher_ids.length);
    },
});
