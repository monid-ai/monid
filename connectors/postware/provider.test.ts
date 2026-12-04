import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";

/**
 * The postware provider suite: six endpoints, one auth header, one error
 * envelope, one rate. Rates are literals on purpose: deriving them from each
 * doc's model would make the test a tautology. A new endpoint must state its
 * row here.
 */

const E = (name: string) =>
    fromFileUrl(new URL("./endpoints/" + name + "/fixtures/", import.meta.url));
const WS = "ws-3f9c1b7a2d4e6f8091a2b3c4";
const PAID = { credits: { default: 0.001 }, evidence: { CALL: 1 } };
const FREE = { credits: {}, evidence: {} };

const RATE: Record<string, "FREE" | "PER_CALL"> = {
    "postware#platform/agent/workspaces": "PER_CALL",
    "postware#platform/agent/workspaces/{slug}": "FREE",
    "postware#w/{workspace}/v1/schema": "PER_CALL",
    "postware#w/{workspace}/v1/schema/{model}": "PER_CALL",
    "postware#w/{workspace}/v1/{model}/query": "PER_CALL",
    "postware#w/{workspace}/v1/{model}/upsert": "PER_CALL",
};

const run = async (
    id: string,
    input: RunInput,
    dir: string,
    fixture: string,
) => await runEndpoint({
    unit: await testSealedUnit(id),
    input,
    mode: "replay",
    fixture: await loadFixture(E(dir) + fixture + ".json"),
});

const rejects = async (id: string, input: RunInput) =>
    await assertRejects(
        async () => await estimateEndpoint(await testSealedUnit(id), input),
        Error,
        "INVALID_INPUT",
        id + " " + JSON.stringify(input),
    );

Deno.test("postware docs: the six ids are exactly the rate table", async () => {
    const bundle = await testBundle();
    const ids = Object.keys(bundle.endpoints).filter((id) =>
        id.startsWith("postware#")
    ).sort();
    assertEquals(ids, Object.keys(RATE).sort());
});

Deno.test("postware docs: one host, bearer auth, one pool, the rate card", async () => {
    const bundle = await testBundle();
    for (const [id, kind] of Object.entries(RATE)) {
        const doc = bundle.endpoints[id];
        assertEquals(
            doc.request.url,
            "https://api.postware.ai/" + id.split("#")[1],
            id,
        );
        assertEquals(
            bundle.fnTable[doc.auth.inject.$fn.key].provenance,
            "presets#auth.bearer",
            id,
        );
        assertEquals(doc.timeouts, { requestMs: 30_000, runMs: 30_000 }, id);
        assertEquals(doc.usage.model.kind, kind, id);
        if (kind === "PER_CALL") {
            assertEquals(
                (doc.usage.model as { consumes: Json }).consumes,
                { credit: "default", amount: 0.001 },
                id,
            );
        }
        assertEquals(doc.usage.consolidate, undefined, id);
        assertEquals(doc.lifecycle, undefined, id);
    }
});

Deno.test("postware meta: canonical description and docs links", async () => {
    const bundle = await testBundle();
    assertEquals(
        bundle.providers["postware"].meta.description,
        "The business database for AI agents. Data models for every use " +
            "case (CRM, support, billing) and the skills to use them. " +
            "Replace legacy SaaS and let your agents run the company, " +
            "without seat fees or daily caps.",
    );
    for (const id of Object.keys(RATE)) {
        assert(
            bundle.endpoints[id].meta.docsUrl?.startsWith(
                "https://postware.ai/docs/",
            ),
            id,
        );
    }
});

Deno.test("postware#platform/agent/workspaces (synthetic): one call, the workspace comes back", async () => {
    const id = "postware#platform/agent/workspaces";
    const result = await run(
        id,
        { body: { name: "Acme" } },
        "create-workspace",
        "synthetic-created",
    );
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, PAID);
    const out = result.output as Record<string, Json>;
    assertEquals(out.slug, WS);
    assertEquals(out.free_calls_left, 499);
    assertEquals("api_key" in out, false);
});

Deno.test("postware#platform/agent/workspaces (synthetic): a key that is not a gateway key is a free 401, digested", async () => {
    const result = await run(
        "postware#platform/agent/workspaces",
        { body: { name: "Acme" } },
        "create-workspace",
        "synthetic-unauthorized",
    );
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, FREE);
    const out = result.output as { message: string; error_code: string };
    assertEquals(out.error_code, "unauthorized");
    assertEquals(out.message, "a gateway key is required");
});

Deno.test("postware#platform/agent/workspaces/{slug} (synthetic): a check is free", async () => {
    const result = await run(
        "postware#platform/agent/workspaces/{slug}",
        { pathParams: { slug: WS } },
        "check-workspace",
        "synthetic-active",
    );
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, FREE);
    assertEquals((result.output as Record<string, Json>).free_calls_left, 380);
});

Deno.test("postware#platform/agent/workspaces/{slug} (synthetic): an unknown slug is a free 404", async () => {
    const result = await run(
        "postware#platform/agent/workspaces/{slug}",
        { pathParams: { slug: "ws-unknown" } },
        "check-workspace",
        "synthetic-not-found",
    );
    assertEquals(result.httpStatus, 404);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, FREE);
    assertEquals(
        (result.output as { error_code: string }).error_code,
        "not_found",
    );
});

Deno.test("postware#w/{workspace}/v1/schema (recorded): one call", async () => {
    const id = "postware#w/{workspace}/v1/schema";
    const fixture = await loadFixture(E("list-models") + "list.json");
    const result = await runEndpoint({
        unit: await testSealedUnit(id),
        input: { pathParams: { workspace: WS } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, PAID);
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test("postware#w/{workspace}/v1/schema: 429 and plan_limit are free provider errors", async () => {
    for (
        const [fixture, status, code] of [
            ["synthetic-rate-limited", 429, "rate_limited"],
            ["synthetic-plan-limit", 403, "plan_limit"],
        ] as const
    ) {
        const result = await run(
            "postware#w/{workspace}/v1/schema",
            { pathParams: { workspace: WS } },
            "list-models",
            fixture,
        );
        assertEquals(result.httpStatus, status, fixture);
        assertEquals(result.isProviderError, true, fixture);
        assertEquals(result.usage, FREE, fixture);
        assertEquals(
            (result.output as { error_code: string }).error_code,
            code,
            fixture,
        );
    }
});

Deno.test("postware#w/{workspace}/v1/schema/{model} (recorded): one call, and a missing model is a free 404", async () => {
    const id = "postware#w/{workspace}/v1/schema/{model}";
    const ok = await run(
        id,
        { pathParams: { workspace: WS, model: "person" } },
        "describe-model",
        "person",
    );
    assertEquals(ok.isProviderError, false);
    assertEquals(ok.usage, PAID);
    const miss = await run(
        id,
        { pathParams: { workspace: WS, model: "nosuchmodel" } },
        "describe-model",
        "not-found",
    );
    assertEquals(miss.httpStatus, 404);
    assertEquals(miss.isProviderError, true);
    assertEquals(miss.usage, FREE);
    assertEquals(
        (miss.output as { message: string }).message,
        "model nosuchmodel not found",
    );
});

Deno.test("postware#w/{workspace}/v1/{model}/query (recorded): one call", async () => {
    const result = await run(
        "postware#w/{workspace}/v1/{model}/query",
        {
            pathParams: { workspace: WS, model: "person" },
            body: { where: { "emails.value": "jane@example.com" }, limit: 5 },
        },
        "query-records",
        "person",
    );
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, PAID);
    const out = result.output as { data: Json[]; next_cursor: Json };
    assertEquals(Array.isArray(out.data), true);
    assertEquals(out.data.length, 1);
});

Deno.test("postware#w/{workspace}/v1/{model}/upsert (recorded): one call, and a bad field is a free 400", async () => {
    const id = "postware#w/{workspace}/v1/{model}/upsert";
    const path = { workspace: WS, model: "person" };
    const ok = await run(
        id,
        {
            pathParams: path,
            body: {
                name: { full: "Jane Example" },
                emails: [{ value: "jane@example.com", primary: true }],
            },
        },
        "upsert-record",
        "person",
    );
    assertEquals(ok.isProviderError, false);
    assertEquals(ok.usage, PAID);
    const bad = await run(
        id,
        { pathParams: path, body: { name: 5 } },
        "upsert-record",
        "invalid",
    );
    assertEquals(bad.httpStatus, 400);
    assertEquals(bad.isProviderError, true);
    assertEquals(bad.usage, FREE);
    assertEquals(
        (bad.output as { error_code: string }).error_code,
        "validation_failed",
    );
});

Deno.test("postware: the schema gates, with passing near twins", async () => {
    const create = "postware#platform/agent/workspaces";
    await rejects(create, { body: {} });
    await rejects(create, { body: { name: "" } });
    await rejects(create, { body: { name: "Acme", plan: "paid" } });
    await estimateEndpoint(await testSealedUnit(create), {
        body: { name: "x".repeat(200) },
    });

    for (
        const id of [
            "postware#w/{workspace}/v1/schema",
            "postware#platform/agent/workspaces/{slug}",
        ]
    ) {
        const key = id.includes("{slug}") ? "slug" : "workspace";
        for (const bad of ["", "../x", "A B", "ws/other", "UPPER"]) {
            await rejects(id, { pathParams: { [key]: bad } });
        }
    }
    const describe = "postware#w/{workspace}/v1/schema/{model}";
    for (const bad of ["", "../person", "Person", "a b", "person/x"]) {
        await rejects(describe, { pathParams: { workspace: WS, model: bad } });
    }
    const query = "postware#w/{workspace}/v1/{model}/query";
    const path = { workspace: WS, model: "person" };
    await rejects(query, { pathParams: path, body: { limit: 0 } });
    await rejects(query, { pathParams: path, body: { limit: 501 } });
    await rejects(query, { pathParams: path, body: { querry: "x" } });
    await rejects(query, { pathParams: path, body: { where: "x" } });
    await estimateEndpoint(await testSealedUnit(query), {
        pathParams: path,
        body: { limit: 500, order: ["-updated_at"], search: "jane" },
    });
});

Deno.test({
    name:
        "postware live (gated on POSTWARE_API_KEY and POSTWARE_E2E_WORKSPACE)",
    ignore: liveSkip("postware") || !Deno.env.get("POSTWARE_E2E_WORKSPACE"),
    fn: async () => {
        const workspace = Deno.env.get("POSTWARE_E2E_WORKSPACE")!;
        for (
            const [id, input] of [
                [
                    "postware#platform/agent/workspaces/{slug}",
                    { pathParams: { slug: workspace } },
                ],
                [
                    "postware#w/{workspace}/v1/schema",
                    { pathParams: { workspace } },
                ],
                [
                    "postware#w/{workspace}/v1/schema/{model}",
                    { pathParams: { workspace, model: "person" } },
                ],
                [
                    "postware#w/{workspace}/v1/{model}/query",
                    {
                        pathParams: { workspace, model: "person" },
                        body: { limit: 1 },
                    },
                ],
            ] as [string, RunInput][]
        ) {
            const result = await runEndpoint({
                unit: await testSealedUnit(id),
                input,
                mode: "live",
            });
            assertEquals(
                result.isProviderError,
                false,
                id + " " + JSON.stringify(result.output).slice(0, 300),
            );
            const live = result.output as Record<string, unknown>;
            if (id.endsWith("/{slug}")) {
                assertEquals(live.slug, workspace);
            } else if (id.endsWith("/schema")) {
                assertEquals(typeof live, "object");
            } else if (id.endsWith("/query")) {
                assertEquals(Array.isArray(live.data), true);
            } else {
                assertEquals(typeof live.name, "string");
            }
        }
    },
});
