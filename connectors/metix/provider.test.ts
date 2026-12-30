import { assert, assertEquals } from "@std/assert";
import type { Fixture } from "@shared/testing";
import {
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";
import { fromFileUrl } from "@std/path";

const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));

/** Any endpoint answers for all of them: they share one `fromError`. */
async function answer(fixture: Fixture) {
    return await runEndpoint({
        unit: await testSealedUnit("metix#v1/people/query"),
        input: {
            body: {
                where: { all: [{ field: "skills", match: "x" }] },
                size: 1,
            },
        },
        mode: "replay",
        fixture,
    });
}

Deno.test("metix: fifteen sync docs, one pool, the published rates, receipts on contact only", async () => {
    const bundle = await testBundle();
    const ids = Object.keys(bundle.endpoints).filter((id) =>
        id.startsWith("metix#")
    ).sort();
    assertEquals(ids, [
        "metix#entity/v1/companies/detail-by-id",
        "metix#entity/v1/institutions/detail-by-id",
        "metix#entity/v1/jobs/detail-by-id",
        "metix#entity/v1/papers/detail-by-id",
        "metix#entity/v1/profiles/detail-by-id",
        "metix#entity/v1/researchers/detail-by-id",
        "metix#v1/companies/query",
        "metix#v1/contact/probe",
        "metix#v1/contact/unlock",
        "metix#v1/institutions/query",
        "metix#v1/jobs/query",
        "metix#v1/papers/query",
        "metix#v1/people-search",
        "metix#v1/people/query",
        "metix#v1/researchers/query",
    ]);

    // Every doc: POST, one credit pool and no async lifecycle. Only the two
    // contact endpoints have a vendor meter to read, and so billing marks to
    // take out of a success.
    for (const id of ids) {
        const doc = bundle.endpoints[id];
        assertEquals(doc.request.method, "POST", id);
        // No endpoint renames its route, so the id IS the path. Replay binds
        // the url to the doc's own, so nothing else would catch a typo.
        assertEquals(
            doc.request.url,
            `https://mira-api.metix.ai/${id.slice("metix#".length)}`,
        );
        assertEquals(Object.keys(doc.usage.credits), ["default"], id);
        const metered = id.startsWith("metix#v1/contact/");
        assertEquals(doc.usage.consolidate !== undefined, metered, id);
        assertEquals(doc.output?.fromResponse !== undefined, metered, id);
        assertEquals(doc.input.toRequest, undefined, id);
        assertEquals(doc.lifecycle, undefined, id);
    }

    // One auth fn and one error projection across the provider, each
    // interned once.
    const authKeys = new Set(
        ids.map((id) => bundle.endpoints[id].auth.inject.$fn.key),
    );
    assertEquals(authKeys.size, 1);
    const errorKeys = new Set(
        ids.map((id) => bundle.endpoints[id].output?.fromError?.$fn.key),
    );
    assertEquals(errorKeys.size, 1);
    assert(!errorKeys.has(undefined), "every endpoint projects its errors");

    // Block rates and credits per block, as GET /contract publishes them:
    // 25 IDs on a search, 5 records on a read, and three times the credits
    // on the research datasets.
    const blocks: Record<string, [every: number, amount: number]> = {
        "metix#v1/people/query": [25, 1],
        "metix#v1/jobs/query": [25, 1],
        "metix#v1/companies/query": [25, 1],
        "metix#v1/researchers/query": [25, 3],
        "metix#v1/papers/query": [25, 3],
        "metix#v1/institutions/query": [25, 3],
        "metix#entity/v1/profiles/detail-by-id": [5, 1],
        "metix#entity/v1/jobs/detail-by-id": [5, 1],
        "metix#entity/v1/companies/detail-by-id": [5, 1],
        "metix#entity/v1/researchers/detail-by-id": [5, 3],
        "metix#entity/v1/papers/detail-by-id": [5, 3],
        "metix#entity/v1/institutions/detail-by-id": [5, 3],
        "metix#v1/contact/probe": [25, 1],
    };
    for (const [id, [every, amount]] of Object.entries(blocks)) {
        const model = bundle.endpoints[id].usage.model;
        assertEquals(model.kind, "PER_UNIT", id);
        assertEquals("every" in model ? model.every : undefined, every, id);
        assertEquals("unit" in model ? model.unit : undefined, "RESULT", id);
        assertEquals(
            "consumes" in model ? model.consumes : undefined,
            { credit: "default", amount },
            id,
        );
    }

    // Every search counts `body.size`, so the six share one estimate fn.
    const queryEstimates = new Set(
        Object.keys(blocks).filter((id) => id.endsWith("/query")).map((id) =>
            bundle.endpoints[id].usage.estimate.$fn.key
        ),
    );
    assertEquals(queryEstimates.size, 1, "the query estimates intern");

    // Contact unlock is one line per kind, each a flat rate per value.
    const unlock = bundle.endpoints["metix#v1/contact/unlock"].usage.model;
    assert(unlock.kind === "COMPOSITE");
    assertEquals(
        Object.entries(unlock.components).map((
            [kind, line],
        ) => [kind, line.consumes]),
        [
            ["personal_email", { credit: "default", amount: 8 }],
            ["work_email", { credit: "default", amount: 3 }],
            ["phone", { credit: "default", amount: 15 }],
        ],
    );

    // The natural-language search: a flat base of 5 AND the same per-25
    // line.
    const search = bundle.endpoints["metix#v1/people-search"].usage.model;
    assertEquals(search.kind, "COMPOSITE");
    const components = "components" in search ? search.components : {};
    assertEquals(Object.keys(components).sort(), [
        "ai_search_base",
        "profile_ids",
    ]);
    assertEquals(components.ai_search_base, {
        kind: "PER_CALL",
        label: "AI search base",
        description: "drawn on every successful response, " +
            "including one that returns no IDs",
        consumes: { credit: "default", amount: 5 },
    });
    const metered = components.profile_ids;
    assertEquals(metered.kind, "PER_UNIT");
    assertEquals("every" in metered ? metered.every : undefined, 25);
    assertEquals(metered.consumes, { credit: "default", amount: 1 });

    // Categories: only leaves that already exist in the registry.
    for (const id of ids) {
        const leaves = bundle.endpoints[id].meta.categories ?? [];
        assert(leaves.length > 0, `${id} declares a category`);
        for (const leaf of leaves) {
            assert(
                [
                    "people-enrichment",
                    "company-enrichment",
                    "jobs",
                    "academic-search",
                ].includes(leaf),
                `${id} leaf ${leaf}`,
            );
        }
    }
});

Deno.test("metix errors about the account: neutral, whatever Metix wrote", async () => {
    const neutral = {
        code: "provider_unavailable",
        message: "Service temporarily unavailable. Retry later.",
    };
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-out-of-credits.json`,
    );
    const result = await answer(fixture);
    assertEquals(result.httpStatus, 402);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, neutral);

    // Fails closed: a disabled key, a server fault, a code this connector
    // has never seen, and a body that is not Metix's envelope at all.
    for (
        const [status, body] of [
            [403, {
                code: 403,
                msg: "API key is disabled",
                error_code: "forbidden",
            }],
            [500, { code: 500, msg: "boom", error_code: "internal_error" }],
            [400, { code: 400, msg: "new", error_code: "some_future_code" }],
            [502, "<html>Bad gateway</html>"],
        ] as const
    ) {
        const changed = structuredClone(fixture);
        changed.calls[0].res = { status, body };
        const other = await answer(changed);
        assertEquals(other.httpStatus, status);
        assertEquals(other.output, neutral);
    }
});

Deno.test("metix rate limited: the delay reaches the caller, the account's limit does not", async () => {
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-rate-limited.json`,
    );
    const result = await answer(fixture);
    assertEquals(result.httpStatus, 429);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const limited = {
        code: "rate_limited",
        message: "Too many requests right now. Retry later.",
    };
    assertEquals(result.output, { ...limited, retry_after_seconds: 7 });

    const bare = structuredClone(fixture);
    bare.calls[0].res.body = { code: 429, error_code: "rate_limited" };
    assertEquals((await answer(bare)).output, limited);
});

Deno.test("metix error codes: about the request comes through, about the account does not", async () => {
    const fixture = await loadFixture(
        `${fixturesDir}recorded-query-refused.json`,
    );
    const said = async (code: string) => {
        const changed = structuredClone(fixture);
        changed.calls[0].res.body = {
            code: 400,
            msg: `about ${code}`,
            data: null,
            error_code: code,
            docs_url: "https://platform.metix.ai/docs/reference/errors",
        };
        return (await answer(changed)).output;
    };
    for (
        const code of [
            "query_spec",
            "unsupported_query_field",
            "unavailable_field",
            "unsupported_source_field",
            "renamed_source_field",
            "invalid_request",
            "validation_error",
            "invalid_id",
            "invalid_cursor",
            "request_too_large",
            "dsl_generation_invalid",
            "paper_condition_too_broad",
        ]
    ) {
        assertEquals(await said(code), {
            code,
            message: `about ${code}`,
            docs_url: "https://platform.metix.ai/docs/reference/errors",
        });
    }
    for (
        const code of [
            "missing_api_key",
            "invalid_api_key",
            "auth_error",
            "key_revoked",
            "insufficient_scope",
            "forbidden",
            "insufficient_quota",
            "quota_period_changed",
            "quota_settlement_unconfirmed",
            "service_unavailable",
            "not_found",
        ]
    ) {
        assertEquals(await said(code), {
            code: "provider_unavailable",
            message: "Service temporarily unavailable. Retry later.",
        }, code);
    }
});

Deno.test("metix validation error: every fault the message counts is in the output", async () => {
    const fixture = await loadFixture(
        `${fixturesDir}recorded-query-refused.json`,
    );
    const errors = [0, 1].map((index) => ({
        type: "value_error",
        loc: ["body", "people", index],
        msg: "Value error, each person needs linkedin_url or profile_id",
    }));
    const message = "Validation Error at body.people.0: Value error, each " +
        "person needs linkedin_url or profile_id (1 more in data.errors)";
    fixture.calls[0].res = {
        status: 422,
        body: {
            code: 422,
            msg: message,
            data: { errors },
            error_code: "validation_error",
        },
    };
    assertEquals((await answer(fixture)).output, {
        code: "validation_error",
        message,
        data: { errors },
    });
});
