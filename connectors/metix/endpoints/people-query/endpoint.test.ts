import { assert, assertEquals, assertRejects } from "@std/assert";
import type { Json } from "@shared/core";
import { fromFileUrl } from "@std/path";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const where = {
    all: [{ field: "current_title", match: "data engineer" }],
} as Json;

Deno.test("metix#v1/people/query happy (synthetic): 2 IDs settle one block", async () => {
    const unit = await testSealedUnit("metix#v1/people/query");
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-people-query-ok.json`,
    );
    const result = await runEndpoint({
        unit,
        input: { body: { where, size: 2 } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    // No consolidate, so no vendor claim: the derived fold IS the bill.
    // ceil(2 / 25) = 1.
    assertEquals(result.usage, {
        credits: { default: 1 },
        evidence: { RESULT: 2 },
    });
    // The envelope reaches the caller exactly as Metix sent it.
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test("metix#v1/people/query empty (synthetic): no matches bills 0", async () => {
    const unit = await testSealedUnit("metix#v1/people/query");
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-people-query-empty.json`,
    );
    const result = await runEndpoint({
        unit,
        input: {
            body: {
                where: {
                    all: [{ field: "current_title", match: "zzqxv no such" }],
                } as Json,
                size: 25,
            },
        },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: { RESULT: 0 } });
    // The envelope reaches the caller exactly as Metix sent it.
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test("metix#v1/people/query provider error (401): data, zero usage", async () => {
    const unit = await testSealedUnit("metix#v1/people/query");
    const fixture = await loadFixture(
        `${fixturesDir}recorded-unauthorized.json`,
    );
    const result = await runEndpoint({
        unit,
        input: { body: { where, size: 10 } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    // One operator key serves every caller, so a problem with that key is
    // not the caller's to read about.
    assertEquals(result.output, {
        code: "provider_unavailable",
        message: "Service temporarily unavailable. Retry later.",
    });
});

Deno.test("metix#v1/people/query refused query (400): translated before billing", async () => {
    const unit = await testSealedUnit("metix#v1/people/query");
    const fixture = await loadFixture(
        `${fixturesDir}recorded-query-refused.json`,
    );
    const result = await runEndpoint({
        unit,
        input: {
            body: {
                where: {
                    all: [{ field: "current_title", gte: "x" }],
                } as Json,
                size: 10,
            },
        },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 400);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    // The caller can repair this one, so the code, message and docs page
    // come through; the trace id and the envelope do not.
    assertEquals(result.output, {
        code: "query_spec",
        message: "Field 'current_title' is free text. It takes match, eq, in " +
            "or exists. gte, gt, lte and lt compare numbers and dates only.",
        docs_url:
            "https://platform.metix.ai/docs/reference/errors#query-refusals",
    });
});

Deno.test("metix#v1/people/query: the schema gate — size required, strict, bounds", async () => {
    const unit = await testSealedUnit("metix#v1/people/query");
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-people-query-ok.json`,
    );
    const rejected: Json[] = [
        {},
        // `size` is optional to the vendor and REQUIRED at this binding:
        // it is what the estimate is computed from.
        { where },
        { where, size: 0 },
        { where, size: 10001 },
        { where, size: 2.5 },
        { where, size: "2" },
        // Strict, as the vendor declares (additionalProperties: false), so
        // a misspelled key fails here instead of running with the vendor
        // defaults and being billed.
        { where, size: 2, sizee: 2 },
        { where, size: 2, limit: 2 },
        { size: 2 },
        { where, size: 2, after: "x".repeat(2049) },
    ];
    for (const body of rejected) {
        await assertRejects(
            () =>
                runEndpoint({ unit, input: { body }, mode: "replay", fixture }),
            Error,
            "INVALID_INPUT",
            JSON.stringify(body),
        );
    }
    const passing: Json[] = [
        { where, size: 1 },
        { where, size: 10000 },
        { where, size: 2, after: null },
        { where, size: 2, after: "eyJhZnRlciI6Mn0" },
        // The tree is opaque by design: the live vocabulary is GET
        // /contract and the vendor refuses an unknown field, or an empty
        // tree, with a 400 before anything is charged, so the connector
        // forwards the tree rather than pre-judging it. An empty `where`
        // therefore passes HERE and is refused upstream, which is the
        // division of labour, not a gap — see the 400 test above.
        {
            where: { any: [{ field: "skills", match: "spark" }] } as Json,
            size: 2,
        },
    ];
    for (const body of passing) {
        const ok = await runEndpoint({
            unit,
            input: { body },
            mode: "replay",
            fixture,
        });
        assertEquals(ok.isProviderError, false, JSON.stringify(body));
    }
});

Deno.test("metix#v1/people/query estimate: blocks of 25", async () => {
    const unit = await testSealedUnit("metix#v1/people/query");
    for (const [size, credits] of [[1, 1], [25, 1], [26, 2], [10000, 400]]) {
        assertEquals(
            await estimateEndpoint(unit, { body: { where, size } }),
            { credits: { default: credits }, evidence: { RESULT: size } },
        );
    }
});

Deno.test({
    name: "metix#v1/people/query live (gated on METIX_CREDENTIALS_API_KEY)",
    ignore: liveSkip("metix"),
    fn: async () => {
        const unit = await testSealedUnit("metix#v1/people/query");
        const result = await runEndpoint({
            unit,
            input: { body: { where, size: 2 } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(Object.keys(result.usage.evidence), ["RESULT"]);
        assertEquals(result.usage.credits.default, 1);
        const data = (result.output as Record<string, Json>).data as Record<
            string,
            Json
        >;
        assert(Array.isArray(data.profile_ids), "profile_ids array present");
        assert(
            (data.profile_ids as Json[]).length <= 2,
            "no more IDs than the stated size",
        );
    },
});
