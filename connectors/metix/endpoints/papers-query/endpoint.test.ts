import { assert, assertEquals } from "@std/assert";
import type { Json } from "@shared/core";
import {
    estimateEndpoint,
    liveSkip,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import { assertGate, PROVIDER_UNAVAILABLE, replay } from "../../test-data.ts";

const ID = "metix#v1/papers/query";
const where = {
    "all": [{ "field": "title", "eq": "Attention Is All You Need" }],
} as Json;

Deno.test("metix#v1/papers/query happy (recorded): one block costs 3, whole output", async () => {
    const { result, recorded } = await replay(
        ID,
        { where, size: 2, order_by: "citations" },
        "recorded-papers-query-ok",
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

Deno.test("metix#v1/papers/query empty: no matches bills 0", async () => {
    const empty = { code: 200, msg: "ok", data: { paper_ids: [], total: 0 } };
    const { result } = await replay(
        ID,
        { where, size: 25 },
        "recorded-papers-query-ok",
        empty,
    );
    assertEquals(result.usage, { credits: {}, evidence: { RESULT: 0 } });
    assertEquals(result.output, empty);
});

Deno.test("metix#v1/papers/query provider error (401): neutral, zero usage", async () => {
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

Deno.test("metix#v1/papers/query: the schema gate", async () => {
    await assertGate(ID, "recorded-papers-query-ok", {
        rejected: [
            {},
            { where },
            { where, size: 0 },
            { where, size: 10001 },
            { where, size: 2, sizee: 2 },
            { where, size: 2, paper_match: "top" },
            { size: 2 },
        ],
        passing: [
            { where, size: 1 },
            { where, size: 10000, after: null },
            { where, size: 1, order_by: null },
        ],
    });
});

Deno.test("metix#v1/papers/query estimate: 3 credits per block of 25", async () => {
    const unit = await testSealedUnit(ID);
    for (const [size, credits] of [[1, 3], [25, 3], [26, 6], [10000, 1200]]) {
        assertEquals(
            await estimateEndpoint(unit, { body: { where, size } }),
            { credits: { default: credits }, evidence: { RESULT: size } },
        );
    }
});

Deno.test({
    name: "metix#v1/papers/query live (gated on METIX_CREDENTIALS_API_KEY)",
    ignore: liveSkip("metix"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: {
                body: {
                    where: {
                        all: [{
                            field: "title",
                            eq: "Attention Is All You Need",
                        }],
                    } as Json,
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
        assert(Array.isArray(data.paper_ids), "paper_ids array present");
        assertEquals(result.usage.evidence.RESULT, data.paper_ids.length);
    },
});
