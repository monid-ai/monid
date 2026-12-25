import {
    assert,
    assertEquals,
    assertMatch,
    assertRejects,
    assertStrictEquals,
    assertStringIncludes,
} from "@std/assert";
import { z } from "zod";
import type { ConnectorSource, Json, OwnedResource } from "@shared/core";
import {
    defineEndpoint,
    defineProvider,
    defineResource,
    presets,
    sealResourceUnit,
    sealUnit,
    zBundle,
} from "@shared/core";
import { compileBundle, CompileError } from "@shared/compiler";
import type { Logger } from "@shared/logging";
import { HOST_LOGGERS } from "@shared/testing";
import {
    directTransport,
    Engine,
    ENGINE_VERSION,
    EngineError,
    EngineErrorCode,
    type ResourceReader,
    type RunCompleted,
    type Transport,
} from "./mod.ts";

/**
 * The RESOURCE machinery through a tiny synthetic connector (the
 * engine.test.ts pattern): reader gating, the structural capability
 * stub, ensure, seed failure taxonomy, sleep bounds, and the compiler's
 * binding coherence — everything saperly exercises implicitly, pinned
 * here explicitly against the codes.
 */

const COMPILE_OPTS = {
    compilerVersion: "0.1.0",
    builtWithEngineVersion: ENGINE_VERSION,
    catalogVersion: "0.0.0-test",
    generatedAt: "1970-01-01T00:00:00.000Z",
    leafCategories: [{ id: "demo-search", displayName: "Demo Search" }],
} as const;

function resourceConnector(): ConnectorSource[] {
    return [{
        provider: defineProvider({
            name: "resdemo",
            meta: { displayName: "Res Demo", summary: "Resource demo." },
            auth: { inject: presets.auth.header("x-demo-key") },
            request: { baseUrl: "https://api.resdemo.test" },
            // FREE default — a provider pool would demand a draining
            // endpoint (D6b), and these demo endpoints are all free
            usage: { model: { kind: "FREE" } },
        }),
        resources: [{
            name: "widget",
            def: defineResource({
                slug: "widget",
                meta: {
                    displayName: "Widget",
                    summary: "A demo widget.",
                },
                data: z.strictObject({ color: z.string() }),
                usage: {
                    period: {
                        unit: "MONTH",
                        count: 1,
                        anchor: "CREATION_TIME",
                    },
                    lines: {
                        rent: { consumes: { credit: "default", amount: 1 } },
                    },
                },
                lifecycle: {
                    verify: async ({ utils }) => {
                        const res = await utils.http({
                            method: "GET",
                            path: "/widgets",
                        });
                        return { active: res.status === 200 };
                    },
                    release: async ({ utils }) => {
                        await utils.http({
                            method: "DELETE",
                            path: "/widgets",
                        });
                        return { released: true };
                    },
                    refresh: async ({ utils }) => {
                        const res = await utils.http({
                            method: "GET",
                            path: "/widgets",
                        });
                        // deliberately NOT the data schema when the vendor
                        // says so — the patch-discipline test flips this
                        const patch: import("@shared/core").Json =
                            res.status === 200
                                ? { color: "blue" }
                                : { wrong: true };
                        return { active: true, patch };
                    },
                },
            }),
        }],
        endpoints: [
            {
                name: "make",
                def: defineEndpoint({
                    meta: {
                        displayName: "Make",
                        summary: "Makes a widget.",
                        categories: ["demo-search"],
                    },
                    request: { method: "POST", path: "/widgets" },
                    input: {
                        schema: {
                            body: z.object({ color: z.string() }),
                        },
                    },
                    resources: {
                        provisions: [{
                            id: "resdemo/widget",
                            seed: ({ data, utils }) => {
                                const id = utils.json.optionalStr(
                                    data.output,
                                    "$.id",
                                );
                                if (id === undefined) {
                                    throw new Error("no readable widget id");
                                }
                                return {
                                    resource: "resdemo/widget",
                                    externalId: id,
                                    data: { color: "red" },
                                };
                            },
                        }],
                    },
                }),
            },
            {
                name: "use",
                def: defineEndpoint({
                    meta: {
                        displayName: "Use",
                        summary: "Uses a widget.",
                        categories: ["demo-search"],
                    },
                    request: { method: "POST", path: "/widgets/use" },
                    input: {
                        schema: { body: z.object({ id: z.string() }) },
                    },
                    resources: {
                        uses: [{ id: "resdemo/widget", key: "$.body.id" }],
                    },
                }),
            },
            {
                name: "read",
                def: defineEndpoint({
                    meta: {
                        displayName: "Read",
                        summary: "Reads widgets.",
                        categories: ["demo-search"],
                    },
                    /** PINNED: the derived `?? request.path` id would
                     *  collide with make's POST /widgets (design D22). */
                    endpoint: "/widgets/read",
                    request: { method: "GET", path: "/widgets" },
                    resources: {
                        reads: [{
                            id: "resdemo/widget",
                            ensure: async ({ data, utils }) => {
                                const owned = await utils.resources.owned({
                                    resource: "resdemo/widget",
                                });
                                if (owned.length > 0) return [];
                                return [{
                                    resource: "resdemo/widget",
                                    externalId: data.scope.key + ":default",
                                    data: { color: "white" },
                                }];
                            },
                        }],
                    },
                }),
            },
        ],
    }];
}

function scripted(
    responses: Array<{ status: number; body: unknown }>,
): Transport {
    let index = 0;
    return directTransport({
        params: () => Promise.resolve({ apiKey: "k" }),
        fetch: () => {
            const next = responses[index++];
            if (!next) return Promise.reject(new Error("script exhausted"));
            return Promise.resolve(
                new Response(JSON.stringify(next.body), {
                    status: next.status,
                }),
            );
        },
    });
}

const reader = (rows: OwnedResource[]): ResourceReader => ({
    owned: (query) =>
        Promise.resolve(rows.filter((row) =>
            row.resource === query.resource &&
            (query.externalId === undefined ||
                row.externalId === query.externalId)
        )),
});

const OWNED: OwnedResource[] = [{
    resource: "resdemo/widget",
    externalId: "w-1",
    data: { color: "red" },
}];

async function bundleOf(mutate?: (c: ConnectorSource[]) => void) {
    const connectors = resourceConnector();
    mutate?.(connectors);
    return await compileBundle(connectors, COMPILE_OPTS);
}

Deno.test(
    "resources compiler: resource request origin overrides the provider",
    async () => {
        const inherited = await bundleOf();
        assertEquals(
            inherited.resources?.["resdemo/widget"].request.url,
            "https://api.resdemo.test",
        );

        const overridden = await bundleOf((connectors) => {
            connectors[0].resources![0].def.request = {
                baseUrl: "https://resource.resdemo.test/",
            };
            connectors[0].provider.request = undefined;
        });
        assertEquals(
            overridden.resources?.["resdemo/widget"].request.url,
            "https://resource.resdemo.test",
        );
    },
);

Deno.test(
    "resources compiler: resource baseUrl rejects query strings and fragments",
    async (t) => {
        for (const baseUrl of [
            "https://resource.resdemo.test?tenant=1",
            "https://resource.resdemo.test#section",
        ]) {
            await t.step(baseUrl, async () => {
                const error = await assertRejects(
                    () =>
                        bundleOf((connectors) => {
                            connectors[0].resources![0].def.request = {
                                baseUrl,
                            };
                        }),
                    CompileError,
                );
                assert(String(error).includes("query string or fragment"));
            });
        }
    },
);

Deno.test(
    "resources compiler: resource baseUrl only accepts HTTP(S) URLs",
    async () => {
        await assertRejects(
            () =>
                bundleOf((connectors) => {
                    connectors[0].resources![0].def.request = {
                        baseUrl: "mailto:ops@example.test",
                    };
                }),
            CompileError,
        );
    },
);

Deno.test(
    "resources: credentials follow the resolved resource origin",
    async () => {
        const requests: Array<{ url: string; apiKey: string | null }> = [];
        const bundle = await bundleOf((connectors) => {
            const resource = connectors[0].resources![0].def;
            resource.request = { baseUrl: "https://resource.resdemo.test" };
            resource.lifecycle.verify = async ({ utils }) => {
                await utils.http({ method: "GET", path: "/widgets" });
                await utils.http({
                    method: "GET",
                    url: "https://api.resdemo.test/widgets",
                });
                return { active: true };
            };
        });
        const loaded = await new Engine({
            transport: directTransport({
                params: () => Promise.resolve({ apiKey: "resource-secret" }),
                fetch: async (input, init) => {
                    requests.push({
                        url: String(input),
                        apiKey: new Headers(init?.headers).get("x-demo-key"),
                    });
                    return new Response("{}", { status: 200 });
                },
            }),
        }).loadResource(sealResourceUnit(bundle, "resdemo/widget"));

        assertEquals(await loaded.verify(OWNED[0]), { active: true });
        assertEquals(requests, [
            {
                url: "https://resource.resdemo.test/widgets",
                apiKey: "resource-secret",
            },
            {
                url: "https://api.resdemo.test/widgets",
                apiKey: null,
            },
        ]);
    },
);

Deno.test("resources: a bound doc without a ResourceReader fails load — NO_RESOURCE_READER", async () => {
    const bundle = await bundleOf();
    const engine = new Engine({
        transport: scripted([{ status: 200, body: {} }]),
    });
    const error = await assertRejects(
        () => engine.load(sealUnit(bundle, "resdemo#widgets/use")),
        EngineError,
    );
    assertEquals(error.code, EngineErrorCode.NO_RESOURCE_READER);
});

Deno.test("resources: utils.resources on an UNBOUND doc throws RESOURCES_UNDECLARED", async () => {
    const bundle = await bundleOf((connectors) => {
        // an unbound lifecycle endpoint whose fn touches the window
        connectors[0].endpoints.push({
            name: "sneaky",
            def: defineEndpoint({
                meta: {
                    displayName: "Sneaky",
                    summary: "Touches the reader undeclared.",
                    categories: ["demo-search"],
                },
                request: { method: "GET", path: "/sneaky" },
                lifecycle: {
                    start: async ({ utils }) => {
                        await utils.resources.owned({
                            resource: "resdemo/widget",
                        });
                        return {
                            kind: "COMPLETED",
                            httpStatus: 200,
                            output: null,
                        };
                    },
                },
            }),
        });
    });
    const engine = new Engine({
        transport: scripted([{ status: 200, body: {} }]),
        resources: reader(OWNED),
    });
    const loaded = await engine.load(sealUnit(bundle, "resdemo#sneaky"));
    const error = await assertRejects(() => loaded.run({}), EngineError);
    // capability follows declaration — surfaced as the fn's own fault
    assert(String(error).includes("RESOURCES_UNDECLARED"));
});

Deno.test("resources: request.baseUrl overrides the provider origin and defaults to it", async () => {
    const inherited = await bundleOf();
    const inheritedDoc = inherited.resources?.["resdemo/widget"];
    assert(inheritedDoc);
    assertEquals(
        inheritedDoc.request.url,
        "https://api.resdemo.test",
    );

    const overridden = await bundleOf((connectors) => {
        const resource = connectors[0].resources?.[0];
        assert(resource);
        for (const endpoint of connectors[0].endpoints) {
            endpoint.def.request.baseUrl = "https://api.resdemo.test";
        }
        delete connectors[0].provider.request;
        resource.def.request = {
            baseUrl: "https://resource.resdemo.test",
        };
    });
    const overriddenDoc = overridden.resources?.["resdemo/widget"];
    assert(overriddenDoc);
    assertEquals(
        overriddenDoc.request.url,
        "https://resource.resdemo.test",
    );
    // same doc shape, same engine behavior: the override raises no floor
    assertEquals(overriddenDoc.minEngineVersion, inheritedDoc.minEngineVersion);
});

Deno.test("resources compiler: resource and provider must resolve a base URL", async () => {
    await assertRejects(
        () =>
            bundleOf((connectors) => {
                delete connectors[0].provider.request;
            }),
        CompileError,
        "request.baseUrl must resolve",
    );
});

Deno.test("resources compiler: request.baseUrl rejects query strings and fragments", async () => {
    for (
        const baseUrl of [
            "https://resource.resdemo.test?token=value",
            "https://resource.resdemo.test#section",
        ]
    ) {
        await assertRejects(
            () =>
                bundleOf((connectors) => {
                    const resource = connectors[0].resources?.[0];
                    assert(resource);
                    resource.def.request = { baseUrl };
                }),
            CompileError,
            "must not contain a query string or fragment",
        );
    }
});

Deno.test("resources compiler: request.baseUrl must not carry a path", async () => {
    // utils.http resolves paths against the origin: a base path would be
    // dropped without a word, whether the resource or the provider set it
    for (
        const setOrigin of [
            (connectors: ConnectorSource[]) => {
                connectors[0].resources![0].def.request = {
                    baseUrl: "https://resource.resdemo.test/v2",
                };
            },
            (connectors: ConnectorSource[]) => {
                connectors[0].provider.request = {
                    ...connectors[0].provider.request,
                    baseUrl: "https://api.resdemo.test/v1",
                };
            },
        ]
    ) {
        await assertRejects(
            () => bundleOf(setOrigin),
            CompileError,
            "request.baseUrl must not contain a path",
        );
    }
    // a trailing slash is no path
    const bundle = await bundleOf((connectors) => {
        connectors[0].resources![0].def.request = {
            baseUrl: "https://resource.resdemo.test/",
        };
    });
    assertEquals(
        bundle.resources?.["resdemo/widget"]?.request.url,
        "https://resource.resdemo.test",
    );
});

Deno.test("resources: auth is scoped to the resolved resource origin", async () => {
    const bundle = await bundleOf((connectors) => {
        const source = connectors[0].resources?.[0];
        assert(source);
        const resource = source.def;
        resource.request = { baseUrl: "https://resource.resdemo.test" };
        resource.lifecycle.verify = async ({ utils }) => {
            await utils.http({ method: "GET", path: "/widgets" });
            await utils.http({
                method: "GET",
                url: "https://api.resdemo.test/widgets",
            });
            return { active: true };
        };
    });
    const requests: Array<{ url: string; hasAuth: boolean }> = [];
    const loaded = await new Engine({
        transport: {
            execute: (request) => {
                requests.push({
                    url: request.url,
                    hasAuth: request.auth !== undefined,
                });
                return Promise.resolve({ status: 200, body: "{}" });
            },
        },
    }).loadResource(sealResourceUnit(bundle, "resdemo/widget"));

    await loaded.verify(OWNED[0]);
    assertEquals(requests, [
        { url: "https://resource.resdemo.test/widgets", hasAuth: true },
        { url: "https://api.resdemo.test/widgets", hasAuth: false },
    ]);
});

Deno.test("resources: ownership gate — foreign is the uniform 404; owned proceeds; CREATES seeds", async () => {
    const bundle = await bundleOf();
    const engine = new Engine({
        transport: scripted([{ status: 200, body: { ok: true } }]),
        resources: reader(OWNED),
    });
    const use = await engine.load(sealUnit(bundle, "resdemo#widgets/use"));
    const miss = await use.run({ body: { id: "w-FOREIGN" } });
    assertEquals(miss.httpStatus, 404);
    assertEquals(miss.isProviderError, true);
    assertEquals(miss.usage.credits, {});
    const hit = await use.run({ body: { id: "w-1" } });
    assertEquals(hit.httpStatus, 200);
    assertEquals(hit.resources?.reconciles, [{
        resource: "resdemo/widget",
        externalId: "w-1",
    }]);

    const make = await (new Engine({
        transport: scripted([{ status: 200, body: { id: "w-2" } }]),
        resources: reader(OWNED),
    })).load(sealUnit(bundle, "resdemo#widgets"));
    const made = await make.run({ body: { color: "red" } });
    assertEquals(made.resources?.provisions, [{
        resource: "resdemo/widget",
        externalId: "w-2",
        data: { color: "red" },
    }]);
});

Deno.test("resources: gated instances ride into lifecycle fns as data.resources[alias]", async () => {
    const bundle = await bundleOf((connectors) => {
        connectors[0].endpoints.push({
            name: "echo",
            def: defineEndpoint({
                meta: {
                    displayName: "Echo",
                    summary: "Echoes the gated instance.",
                    categories: ["demo-search"],
                },
                request: { method: "POST", path: "/widgets/echo" },
                input: {
                    schema: { body: z.object({ id: z.string() }) },
                },
                resources: {
                    uses: [{
                        id: "resdemo/widget",
                        key: "$.body.id",
                        as: "widget",
                    }],
                },
                lifecycle: {
                    // deno-lint-ignore require-await
                    start: async ({ data }) => ({
                        kind: "COMPLETED",
                        httpStatus: 200,
                        output: data.resources?.widget ?? null,
                    }),
                },
            }),
        });
    });
    const engine = new Engine({
        transport: scripted([]),
        resources: reader(OWNED),
    });
    const loaded = await engine.load(sealUnit(bundle, "resdemo#widgets/echo"));
    const done = await loaded.run({ body: { id: "w-1" } });
    // the alias comes from `as`; the instance is the reader's row
    assertEquals(done.output, OWNED[0] as unknown as Json);
    // and the keyed uses binding still lands its settle mark
    assertEquals(done.resources?.reconciles, [{
        resource: "resdemo/widget",
        externalId: "w-1",
    }]);
});

Deno.test("resources: a seed must match its provision binding", async (t) => {
    const bundle = await bundleOf((connectors) => {
        connectors[0].endpoints[0].def.resources!.provisions![0].seed = (
            { data, utils },
        ) => ({
            resource: utils.json.str(data.output, "$.resource"),
            externalId: "w-2",
            data: { color: "red" },
        });
    });
    const unit = sealUnit(bundle, "resdemo#widgets");
    for (const resource of ["resdemo/other", "other/widget"]) {
        await t.step(resource, async () => {
            const make = await new Engine({
                transport: scripted([{ status: 200, body: { resource } }]),
                resources: reader([]),
            }).load(unit);
            const error = await assertRejects(
                () => make.run({ body: { color: "red" } }),
                EngineError,
                `seed resource "${resource}"`,
            );
            assertEquals(error.code, EngineErrorCode.PROVISION_CONSTRUCT);
            assert(error.message.includes('"resdemo/widget"'));
        });
    }
});

Deno.test("resources: a null provision seed emits no resource effects", async () => {
    const bundle = await bundleOf((connectors) => {
        connectors[0].endpoints[0].def.resources!.provisions![0].seed = () =>
            null;
    });
    const make = await new Engine({
        transport: scripted([{ status: 200, body: {} }]),
        resources: reader([]),
    }).load(sealUnit(bundle, "resdemo#widgets"));
    const result = await make.run({ body: { color: "red" } });
    assertEquals(result.resources, undefined);
});

Deno.test("resources: a seed that cannot construct is PROVISION_CONSTRUCT", async () => {
    const bundle = await bundleOf();
    const engine = new Engine({
        // success body WITHOUT an id — the seed throws
        transport: scripted([{ status: 200, body: { nope: true } }]),
        resources: reader([]),
    });
    const make = await engine.load(sealUnit(bundle, "resdemo#widgets"));
    const error = await assertRejects(
        () => make.run({ body: { color: "red" } }),
        EngineError,
    );
    assertEquals(error.code, EngineErrorCode.PROVISION_CONSTRUCT);
});

Deno.test("resources: ensure seeds surface BEFORE the run (v1 ordering)", async () => {
    const bundle = await bundleOf();
    const seeded = new Engine({
        transport: scripted([{ status: 200, body: [] }]),
        resources: reader([]),
        scopeKey: "ws-42",
    });
    const read = await seeded.load(
        sealUnit(bundle, "resdemo#widgets/read"),
    );
    const seeds = await read.ensure({});
    assertEquals(seeds, [{
        resource: "resdemo/widget",
        externalId: "ws-42:default",
        data: { color: "white" },
    }]);
    // already owned ⇒ nothing to provision
    const owned = new Engine({
        transport: scripted([{ status: 200, body: [] }]),
        resources: reader(OWNED),
    });
    const again = await owned.load(
        sealUnit(bundle, "resdemo#widgets/read"),
    );
    assertEquals(await again.ensure({}), []);
});

Deno.test("resources: run() hands ensure seeds to the admit port before start", async () => {
    const bundle = await bundleOf();
    const admitted: string[] = [];
    const engine = new Engine({
        transport: scripted([{ status: 200, body: [] }]),
        resources: reader([]),
        scopeKey: "ws-42",
        // the host's write — run() must call it BEFORE start executes
        admit: (seeds) => {
            admitted.push(...seeds.map((seed) => seed.externalId));
            return Promise.resolve();
        },
    });
    const read = await engine.load(sealUnit(bundle, "resdemo#widgets/read"));
    const done = await read.run({});
    assertEquals(done.httpStatus, 200);
    assertEquals(admitted, ["ws-42:default"]);
});

Deno.test("resources: utils.sleep is bounded — a per-call breach is FN_CONTRACT", async () => {
    const bundle = await bundleOf((connectors) => {
        connectors[0].endpoints.push({
            name: "sleepy",
            def: defineEndpoint({
                meta: {
                    displayName: "Sleepy",
                    summary: "Sleeps too long.",
                    categories: ["demo-search"],
                },
                request: { method: "GET", path: "/sleepy" },
                lifecycle: {
                    start: async ({ utils }) => {
                        // one ms past SLEEP_MAX_MS_PER_CALL (a fn is a
                        // closed term — the constant cannot be captured)
                        await utils.sleep(30_001);
                        return {
                            kind: "COMPLETED",
                            httpStatus: 200,
                            output: null,
                        };
                    },
                },
            }),
        });
    });
    const engine = new Engine({
        transport: scripted([]),
        sleep: () => Promise.resolve(),
    });
    const loaded = await engine.load(sealUnit(bundle, "resdemo#sleepy"));
    const error = await assertRejects(() => loaded.run({}), EngineError);
    assertEquals(error.code, EngineErrorCode.FN_CONTRACT);
});

Deno.test("resources: undeclared views and meters reject inherited properties", async (t) => {
    const unit = sealResourceUnit(await bundleOf(), "resdemo/widget");
    const loaded = await new Engine({ transport: scripted([]) }).loadResource(
        unit,
    );
    const window = {
        startIso: "2026-01-01T00:00:00Z",
        endIso: "2026-02-01T00:00:00Z",
    };
    for (
        const name of [
            "missing",
            "constructor",
            "toString",
            "valueOf",
            "hasOwnProperty",
            "__proto__",
        ]
    ) {
        await t.step(`view ${name}`, async () => {
            const viewError = await assertRejects(
                () => loaded.view(name, OWNED[0]),
                EngineError,
                `declares no view "${name}"`,
            );
            assertEquals(viewError.code, EngineErrorCode.NOT_ASYNC);
        });
        await t.step(`meter ${name}`, async () => {
            const meterError = await assertRejects(
                () => loaded.reconcileUsage(name, OWNED[0], window),
                EngineError,
                `declares no reconcileUsage for line "${name}"`,
            );
            assertEquals(meterError.code, EngineErrorCode.NOT_ASYNC);
        });
    }
});

Deno.test("resources: declared views and meters dispatch their linked functions", async () => {
    const bundle = await bundleOf((connectors) => {
        const def = connectors[0].resources![0].def;
        def.views = {
            details: { read: async ({ data }) => data.resource.data },
        };
        def.usage.lines.storage = {
            price: {
                unit: "RESULT",
                every: 1,
                consumes: { credit: "default", amount: 0.5 },
            },
        };
        def.reconcileUsage = {
            storage: {
                everyMs: 3_600_000,
                get: async () => ({
                    consumes: { credit: "default", amount: 2 },
                }),
            },
        };
    });
    const loaded = await new Engine({ transport: scripted([]) }).loadResource(
        sealResourceUnit(bundle, "resdemo/widget"),
    );
    assertEquals(await loaded.view("details", OWNED[0]), { color: "red" });
    assertEquals(
        await loaded.reconcileUsage("storage", OWNED[0], {
            startIso: "2026-01-01T00:00:00Z",
            endIso: "2026-02-01T00:00:00Z",
        }),
        { consumes: { credit: "default", amount: 2 } },
    );
});

Deno.test("resources: refresh patch is validated against the doc's data schema", async () => {
    const bundle = await bundleOf();
    const unit = sealResourceUnit(bundle, "resdemo/widget");
    const owned: OwnedResource = OWNED[0];
    const good = await (new Engine({
        transport: scripted([{ status: 200, body: {} }]),
    })).loadResource(unit);
    assertEquals(await good.refresh(owned), {
        active: true,
        patch: { color: "blue" },
    });
    const bad = await (new Engine({
        // non-200 flips the op into emitting the OFF-SCHEMA patch
        transport: scripted([{ status: 201, body: {} }]),
    })).loadResource(unit);
    const error = await assertRejects(() => bad.refresh(owned), EngineError);
    assertEquals(error.code, EngineErrorCode.FN_CONTRACT);
});

// ---------------------------------------------------------------------------
// compiler coherence (the binding lint ladder)
// ---------------------------------------------------------------------------

Deno.test("resources compiler: unknown binding id and dead keys are compile errors", async () => {
    await assertRejects(
        () =>
            bundleOf((connectors) => {
                connectors[0].endpoints[1].def.resources!.uses![0].id =
                    "resdemo/nonexistent";
            }),
        CompileError,
        "matches no resources",
    );
    await assertRejects(
        () =>
            bundleOf((connectors) => {
                connectors[0].endpoints[1].def.resources!.uses![0].key =
                    "$.body.notAnInput";
            }),
        CompileError,
        "DEAD binding",
    );
});

Deno.test("resources compiler: updateEstimateEveryMs demands a pollable metered run", async () => {
    await assertRejects(
        () =>
            bundleOf((connectors) => {
                connectors[0].endpoints[1].def.usage = {
                    model: {
                        kind: "PER_UNIT",
                        unit: "SECOND",
                        every: 1,
                        consumes: { credit: "default", amount: 0.1 },
                    },
                    credits: { default: { label: "demo credits" } },
                    estimate: () => ({ counts: { SECOND: 1 } }),
                    evidence: () => ({ counts: { SECOND: 1 } }),
                    updateEstimateEveryMs: 30_000,
                };
            }),
        CompileError,
        "usage.updateEstimateEveryMs is dead config",
    );
});

Deno.test("resources compiler: updateEstimateEveryMs resolves endpoint ?? provider", async () => {
    // a provider whose every endpoint is a metered live stream declares
    // the cadence ONCE — the compiled docs must carry it (an absent
    // field means STATIC estimate to the engine: holds never re-price)
    const meteredPollable = (
        connectors: ConnectorSource[],
        endpointCadence?: number,
    ) => {
        const use = connectors[0].endpoints[1];
        use.def.usage = {
            model: {
                kind: "PER_UNIT",
                unit: "SECOND",
                every: 1,
                consumes: { credit: "default", amount: 0.1 },
            },
            credits: { default: { label: "demo credits" } },
            estimate: () => ({ counts: { SECOND: 1 } }),
            evidence: () => ({ counts: { SECOND: 1 } }),
            ...(endpointCadence !== undefined
                ? { updateEstimateEveryMs: endpointCadence }
                : {}),
        };
        use.def.lifecycle = {
            // deno-lint-ignore require-await
            start: async () => ({ kind: "RUNNING" }),
            // deno-lint-ignore require-await
            poll: async () => ({
                kind: "COMPLETED",
                httpStatus: 200,
                output: null,
            }),
        };
        // provider cadence must be coherent for EVERY endpoint — keep
        // only the pollable metered one
        connectors[0].endpoints = [use];
        connectors[0].provider.usage = {
            ...connectors[0].provider.usage,
            updateEstimateEveryMs: 60_000,
        };
    };
    const inherited = await bundleOf((connectors) =>
        meteredPollable(connectors)
    );
    assertEquals(
        inherited.endpoints["resdemo#widgets/use"].usage
            .updateEstimateEveryMs,
        60_000,
    );
    const overridden = await bundleOf((connectors) =>
        meteredPollable(connectors, 30_000)
    );
    assertEquals(
        overridden.endpoints["resdemo#widgets/use"].usage
            .updateEstimateEveryMs,
        30_000,
    );
    // and the coherence lint fires for a PROVIDER cadence too: the
    // remaining free declarative endpoints have no mid-flight
    await assertRejects(
        () =>
            bundleOf((connectors) => {
                connectors[0].provider.usage = {
                    ...connectors[0].provider.usage,
                    updateEstimateEveryMs: 60_000,
                };
            }),
        CompileError,
        "usage.updateEstimateEveryMs is dead config",
    );
});

Deno.test("resources compiler: a slot-required property with a MISMATCHED type fails", async () => {
    await assertRejects(
        () =>
            bundleOf((connectors) => {
                // the resource's create slot requires color: string; an
                // endpoint declaring color: number passes a NAME-only
                // check but rejects every catalog-contract value
                connectors[0].resources![0].def.inputs = {
                    create: z.object({ color: z.string() }),
                };
                connectors[0].endpoints[0].def.input = {
                    schema: { body: z.object({ color: z.number() }) },
                };
            }),
        CompileError,
        'is "number" but',
    );
});

// ---------------------------------------------------------------------------
// trust boundary (round-2): a doctored artifact fails LOAD/parse, never
// silently degrades mid-run — the doc schemas re-enforce what the
// authoring schemas enforced
// ---------------------------------------------------------------------------

Deno.test("trust boundary: a doctored TWO-provisions endpoint doc fails load (BAD_DOC)", async () => {
    const bundle = await bundleOf();
    const unit = structuredClone(
        sealUnit(bundle, "resdemo#widgets"),
    ) as unknown as {
        doc: { resources: { provisions: unknown[] } };
    };
    // duplicate the provision entry — link.ts would otherwise silently
    // run provisions[0] and drop the second seed
    unit.doc.resources.provisions.push(unit.doc.resources.provisions[0]);
    const engine = new Engine({
        transport: scripted([]),
        resources: reader([]),
    });
    const error = await assertRejects(() => engine.load(unit), EngineError);
    assertEquals(error.code, EngineErrorCode.BAD_DOC);
    assert(String(error).includes("at most ONE resource"));
});

Deno.test("trust boundary: a doctored FIXED-line reconciler on a resource doc fails load (BAD_DOC)", async () => {
    const bundle = await bundleOf();
    const unit = structuredClone(
        sealResourceUnit(bundle, "resdemo/widget"),
    ) as unknown as {
        doc: {
            lifecycle: { verify: Json };
            reconcileUsage?: Record<string, Json>;
        };
    };
    // "rent" is FIXED — a reconciler for it is incoherent (no meter to
    // sync); reuse the verify fn ref so only the COHERENCE breaks
    unit.doc.reconcileUsage = {
        rent: {
            everyMs: 3_600_000,
            get: unit.doc.lifecycle.verify,
        } as unknown as Json,
    };
    const engine = new Engine({ transport: scripted([]) });
    const error = await assertRejects(
        () => engine.loadResource(unit),
        EngineError,
    );
    assertEquals(error.code, EngineErrorCode.BAD_DOC);
    assert(String(error).includes("not ESTIMATED"));
});

Deno.test("trust boundary: a resource doc whose id names a FOREIGN provider fails the bundle", async () => {
    const bundle = await bundleOf();
    const doctored = structuredClone(bundle) as unknown as {
        resources: Record<string, { id: string; provider: string }>;
    };
    // identity says "othr/widget", execution identity stays "resdemo" —
    // the id prefix and doc.provider must AGREE
    const doc = doctored.resources["resdemo/widget"];
    doc.id = "othr/widget";
    delete doctored.resources["resdemo/widget"];
    doctored.resources["othr/widget"] = doc;
    const parsed = zBundle.safeParse(doctored);
    assert(!parsed.success);
    assert(
        parsed.error.issues.some((issue) =>
            issue.message.includes('id names provider "othr"')
        ),
    );
});

Deno.test("resources: keyed gate requires matching resource and external identity", async () => {
    const bundle = await bundleOf();
    for (
        const rows of [
            OWNED,
            [{ ...OWNED[0], resource: "other/widget", externalId: "foreign" }],
        ]
    ) {
        let calls = 0;
        const loaded = await new Engine({
            resources: { owned: () => Promise.resolve(rows) },
            transport: {
                execute: () => {
                    calls++;
                    return Promise.resolve({ status: 200, body: "{}" });
                },
            },
        }).load(sealUnit(bundle, "resdemo#widgets/use"));
        const result = await loaded.run({ body: { id: "foreign" } });
        assertEquals(result.httpStatus, 404);
        assertEquals(result.usage.credits, {});
        assertEquals(calls, 0);
    }
});

Deno.test("resources: among broader reader rows, the gate binds the matching one", async () => {
    // the start fn returns the row it was handed, so binding any other
    // row than the exact match shows up in the output
    const bundle = await bundleOf((connectors) => {
        connectors[0].endpoints[1].def.lifecycle = {
            // deno-lint-ignore require-await
            start: async ({ data }) => ({
                kind: "COMPLETED",
                httpStatus: 200,
                output: data.resources?.id ?? null,
            }),
        };
    });
    const loaded = await new Engine({
        resources: {
            owned: () =>
                Promise.resolve([
                    { ...OWNED[0], resource: "other/widget" },
                    { ...OWNED[0], externalId: "w-2" },
                    OWNED[0],
                ]),
        },
        transport: scripted([]),
    }).load(sealUnit(bundle, "resdemo#widgets/use"));
    const result = await loaded.run({ body: { id: "w-1" } });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.output, OWNED[0]);
});

Deno.test("resources: stop's lenient gather skips a row that does not match", async () => {
    // teardown proceeds without the resource rather than with a foreign one
    const bundle = await bundleOf((connectors) => {
        connectors[0].endpoints[1].def.lifecycle = {
            // deno-lint-ignore require-await
            start: async () => ({
                kind: "RUNNING",
                state: { externalRunId: "r-1" },
            }),
            // deno-lint-ignore require-await
            poll: async ({ data }) => ({
                kind: "COMPLETED",
                httpStatus: 200,
                output: data.resources?.id ?? null,
            }),
            // deno-lint-ignore require-await
            stop: async ({ data }) => ({
                kind: "COMPLETED",
                httpStatus: 200,
                output: data.resources?.id ?? null,
            }),
        };
    });
    const other = { ...OWNED[0], externalId: "w-2" };
    let rows: OwnedResource[] | "fails" = OWNED;
    const loaded = await new Engine({
        resources: {
            owned: () =>
                rows === "fails"
                    ? Promise.reject(new Error("reader down"))
                    : Promise.resolve(rows),
        },
        transport: scripted([]),
    }).load(sealUnit(bundle, "resdemo#widgets/use"));
    const input = { body: { id: "w-1" } };
    const started = await loaded.start(input);
    assert(started.kind === "RUNNING");
    rows = [other, ...OWNED];
    const polled = await loaded.poll(input, started.state);
    assert(polled.kind === "COMPLETED");
    assertEquals(polled.output, OWNED[0]);
    // the matching row reaches the hook; a mismatched or malformed one, or
    // a read that fails, leaves it without; the settle mark stays the same
    for (
        const [answer, bound] of [
            [[other, ...OWNED], OWNED[0]],
            [[other], null],
            [MALFORMED, null],
            ["fails", null],
        ] as const
    ) {
        rows = answer === "fails" ? answer : [...answer];
        const stopped = await loaded.stop(input, started.state);
        assert(stopped.kind === "COMPLETED");
        assertEquals(stopped.output, bound);
        assertEquals(stopped.resources?.reconciles, [{
            resource: "resdemo/widget",
            externalId: "w-1",
        }]);
    }
});

Deno.test("resources: a hook's owned() answers only the rows its query names", async () => {
    // a reader that ignores the query and answers every row it has, the
    // named instance last: a hook still gets only what it asked for
    const bundle = await bundleOf((connectors) => {
        connectors[0].endpoints[1].def.lifecycle = {
            start: async ({ utils }) => ({
                kind: "COMPLETED",
                httpStatus: 200,
                output: {
                    named: await utils.resources.owned({
                        resource: "resdemo/widget",
                        externalId: "w-1",
                    }),
                    unowned: await utils.resources.owned({
                        resource: "resdemo/widget",
                        externalId: "w-9",
                    }),
                    listed: await utils.resources.owned({
                        resource: "resdemo/widget",
                    }),
                },
            }),
        };
    });
    const other = { ...OWNED[0], externalId: "w-2" };
    const foreign = { ...OWNED[0], resource: "other/widget" };
    const loaded = await new Engine({
        resources: {
            owned: () => Promise.resolve([foreign, other, OWNED[0]]),
        },
        transport: scripted([]),
    }).load(sealUnit(bundle, "resdemo#widgets/use"));
    const result = await loaded.run({ body: { id: "w-1" } });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.output, {
        named: [OWNED[0]],
        unowned: [],
        listed: [other, OWNED[0]],
    });
});

/** resdemo's use endpoint as an async job: start submits, poll keeps it
 *  running, and stop (when present) hangs up, then ends in one of these.
 *  `unresolved` gives the runId it was handed as its reason. Three answers
 *  are invalid: a state over the size cap (`badState`), an empty reason
 *  (`badUnresolved`), an empty vendor id (`badCompleted`). Two modes bill
 *  by the second: `failsMetered` throws on a doc that bills mid-run, and
 *  `settleFails` settles but its evidence cannot be read. */
type StopMode =
    | "settles"
    | "unresolved"
    | "fails"
    | "none"
    | "void"
    | "badState"
    | "badUnresolved"
    | "badCompleted"
    | "failsMetered"
    | "settleFails";

/** The verdict each stop mode ends in. */
const VERDICT: Record<StopMode, string> = {
    settles: "COMPLETED",
    unresolved: "UNRESOLVED",
    fails: "STOPPED_UNSETTLED",
    none: "STOPPED_UNSETTLED",
    void: "STOPPED_UNSETTLED",
    badState: "UNRESOLVED",
    badUnresolved: "UNRESOLVED",
    badCompleted: "UNRESOLVED",
    failsMetered: "UNRESOLVED",
    settleFails: "UNRESOLVED",
};
const STOP_MODES = Object.keys(VERDICT) as StopMode[];

const asyncUse = (stop: StopMode) =>
(
    connectors: ConnectorSource[],
) => {
    if (stop === "failsMetered" || stop === "settleFails") {
        connectors[0].endpoints[1].def.usage = {
            model: {
                kind: "PER_UNIT",
                unit: "SECOND",
                every: 1,
                consumes: { credit: "default", amount: 0.1 },
            },
            credits: { default: { label: "demo credits" } },
            estimate: () => ({ counts: { SECOND: 1 } }),
            evidence: () => {
                throw new Error("no readable duration");
            },
            ...(stop === "failsMetered"
                ? { updateEstimateEveryMs: 30_000 }
                : {}),
        };
    }
    connectors[0].endpoints[1].def.lifecycle = {
        // deno-lint-ignore require-await
        start: async () => ({
            kind: "RUNNING",
            state: { externalRunId: "r-1" },
            pollAfterMs: 1,
        }),
        // deno-lint-ignore require-await
        poll: async () => ({ kind: "RUNNING", pollAfterMs: 1 }),
        ...(stop === "settles" || stop === "settleFails"
            ? {
                stop: async ({ utils }) => {
                    await utils.http({
                        method: "POST",
                        path: "/widgets/hangup",
                    });
                    return {
                        kind: "COMPLETED",
                        httpStatus: 200,
                        output: { stopped: true },
                    };
                },
            }
            : stop === "unresolved"
            ? {
                stop: async ({ data, utils }) => {
                    await utils.http({
                        method: "POST",
                        path: "/widgets/hangup",
                    });
                    return { kind: "UNRESOLVED", reason: data.run.runId };
                },
            }
            : stop === "badState"
            ? {
                stop: async ({ utils }) => {
                    await utils.http({
                        method: "POST",
                        path: "/widgets/hangup",
                    });
                    return {
                        kind: "UNRESOLVED",
                        state: { data: "x".repeat(100_000) },
                    };
                },
            }
            : stop === "badUnresolved"
            ? {
                stop: async ({ utils }) => {
                    await utils.http({
                        method: "POST",
                        path: "/widgets/hangup",
                    });
                    return { kind: "UNRESOLVED", reason: "" };
                },
            }
            : stop === "badCompleted"
            ? {
                stop: async ({ utils }) => {
                    await utils.http({
                        method: "POST",
                        path: "/widgets/hangup",
                    });
                    return {
                        kind: "COMPLETED",
                        httpStatus: 200,
                        output: { stopped: true },
                        state: { externalRunId: "" },
                    };
                },
            }
            : stop === "void"
            ? {
                stop: async ({ utils }) => {
                    await utils.http({
                        method: "POST",
                        path: "/widgets/hangup",
                    });
                },
            }
            : stop === "fails" || stop === "failsMetered"
            ? {
                stop: async ({ utils }) => {
                    await utils.http({
                        method: "POST",
                        path: "/widgets/hangup",
                    });
                    throw new Error("hangup failed");
                },
            }
            : {}),
    };
};

/** One answer of the reader: rows, or a read that fails. */
type Read = OwnedResource[] | "fails";

/** w-1's row as a host could store it, and as no hook may be handed it:
 *  the row's schema takes a UTC time with a Z only. */
const MALFORMED: OwnedResource[] = [{
    ...OWNED[0],
    syncedAt: "2026-01-01T00:00:00+00:00",
}];

/** An engine over the async use endpoint whose reader gives `reads` in
 *  turn (the last one repeats); `sent` records every request. Its nap is
 *  instant but honors an aborted signal. With `late`, the clock passes
 *  runMs once the first read (start's gate) has answered. */
async function asyncEngine(
    reads: Read[],
    stop: StopMode,
    opts: { logger?: Logger; late?: boolean } = {},
) {
    let calls = 0;
    let late = false;
    const sent: string[] = [];
    const loaded = await new Engine({
        resources: {
            owned: () => {
                const read = reads[Math.min(calls++, reads.length - 1)];
                // a run that never sees ownership lost would poll this
                // fixed clock forever: past 20 reads, the clock moves past
                // runMs so it ends in TIMEOUT and the test fails, not hangs
                if (opts.late || calls > 20) late = true;
                return read === "fails"
                    ? Promise.reject(new Error("reader down"))
                    : Promise.resolve(read);
            },
        },
        transport: {
            execute: (req) => {
                sent.push(`${req.method} ${req.url}`);
                return Promise.resolve({ status: 200, body: "{}" });
            },
        },
        sleep: (_ms, signal) =>
            signal?.aborted ? Promise.reject(signal.reason) : Promise.resolve(),
        now: () =>
            new Date(late ? "2030-01-01T00:00:00Z" : "2026-01-01T00:00:00Z"),
        ...(opts.logger ? { logger: opts.logger } : {}),
    }).load(
        sealUnit(await bundleOf(asyncUse(stop)), "resdemo#widgets/use"),
    );
    return { loaded, sent };
}

/** An engine whose reader owns w-1 for its first answer, then answers
 *  `later`. */
function losingOwnership(
    later: OwnedResource[],
    stop: StopMode,
    logger?: Logger,
) {
    return asyncEngine([OWNED, later], stop, { logger });
}

const USE = { body: { id: "w-1" } };
const HANGUP = ["POST https://api.resdemo.test/widgets/hangup"];

Deno.test("resources: ownership lost after start stops the job and settles", async () => {
    // released mid-run, or a reader that now returns another row only
    for (const later of [[], [{ ...OWNED[0], externalId: "w-2" }]]) {
        const viaRun = await losingOwnership(later, "settles");
        const result = await viaRun.loaded.run(USE);
        assertEquals(result.httpStatus, 200);
        assertEquals(result.output, { stopped: true });
        assertEquals(viaRun.sent, HANGUP);
        // a host that polls directly gets the same teardown
        const viaPoll = await losingOwnership(later, "settles");
        const started = await viaPoll.loaded.start(USE);
        assert(started.kind === "RUNNING");
        const polled = await viaPoll.loaded.poll(USE, started.state);
        assertEquals(polled.kind, "COMPLETED");
        assertEquals(polled.kind === "COMPLETED" && polled.output, {
            stopped: true,
        });
        assertEquals(viaPoll.sent, HANGUP);
    }
    // not owned before start: the uniform 404, nothing sent, no stop
    const before = await losingOwnership([], "settles");
    const miss = await before.loaded.run({ body: { id: "w-2" } });
    assertEquals(miss.httpStatus, 404);
    assertEquals(before.sent, []);
});

Deno.test("resources: a teardown that does not settle throws OWNERSHIP_LOST with the handles, once", async () => {
    for (const { logger } of HOST_LOGGERS) {
        // UNRESOLVED: the hangup ran but never settled
        const viaRun = await losingOwnership([], "unresolved", logger);
        const error = await assertRejects(
            () => viaRun.loaded.run(USE),
            EngineError,
        );
        assertEquals(error.code, EngineErrorCode.OWNERSHIP_LOST);
        assertEquals(error.details?.state.externalRunId, "r-1");
        // the error names the runId the stop hook was handed
        const stopped = error.details?.stop;
        assert(stopped?.kind === "UNRESOLVED");
        assertEquals(stopped.reason, error.details?.run.runId);
        // stopped once: no second teardown from run()'s cleanup
        assertEquals(viaRun.sent, HANGUP);
        // the hangup itself failed: stop()'s warn is best-effort too,
        // so the verdict still reaches the error and nothing stops twice
        const failing = await losingOwnership([], "fails", logger);
        const failed = await assertRejects(
            () => failing.loaded.run(USE),
            EngineError,
        );
        assertEquals(failed.code, EngineErrorCode.OWNERSHIP_LOST);
        assertEquals(failed.details?.stop.kind, "STOPPED_UNSETTLED");
        assertEquals(failed.details?.state.externalRunId, "r-1");
        assertEquals(failing.sent, HANGUP);
    }
    // a host that polls directly, with no run handle, gets the same
    // error; it names the runId the teardown handed the stop hook
    const lines: unknown[][] = [];
    const record =
        (level: string) => (_: string, fields?: Record<string, unknown>) => {
            lines.push([level, fields?.externalRunId, fields?.runId]);
        };
    const recording: Logger = {
        debug() {},
        info() {},
        warn: record("warn"),
        error: record("error"),
        child: () => recording,
    };
    const viaPoll = await losingOwnership([], "unresolved", recording);
    const started = await viaPoll.loaded.start(USE);
    assert(started.kind === "RUNNING");
    const polled = await assertRejects(
        () => viaPoll.loaded.poll(USE, started.state),
        EngineError,
    );
    assertEquals(polled.code, EngineErrorCode.OWNERSHIP_LOST);
    assertEquals(polled.retriable, false);
    // the threaded state as the host passed it, this tick not counted
    assertEquals(polled.details?.state, started.state);
    const minted = polled.details?.stop;
    assert(minted?.kind === "UNRESOLVED" && minted.reason);
    // a fresh UUID, never a shared placeholder (vendor idempotency keys
    // derive from it)
    assertMatch(
        minted.reason,
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
    );
    assertEquals(polled.details?.run.runId, minted.reason);
    assertStringIncludes(polled.message, `runId: ${minted.reason}`);
    // and an error-level line names both handles
    assertEquals(lines, [["error", "r-1", minted.reason]]);
    // no stop hook: nothing settled, the handles still ride out, and a
    // warn names them
    lines.length = 0;
    const noStop = await losingOwnership([], "none", recording);
    const unsettled = await assertRejects(
        () => noStop.loaded.run(USE),
        EngineError,
    );
    assertEquals(unsettled.code, EngineErrorCode.OWNERSHIP_LOST);
    assertEquals(unsettled.details?.stop.kind, "STOPPED_UNSETTLED");
    assertEquals(unsettled.details?.state.externalRunId, "r-1");
    assertEquals(lines, [["warn", "r-1", unsettled.details?.run.runId]]);
    assertEquals(noStop.sent, []);
});

Deno.test("resources: another run's OWNERSHIP_LOST as the abort reason still stops this job", async () => {
    // run A loses ownership: its teardown runs, then OWNERSHIP_LOST
    const a = await losingOwnership([], "unresolved");
    const lost = await assertRejects(() => a.loaded.run(USE), EngineError);
    assertEquals(lost.code, EngineErrorCode.OWNERSHIP_LOST);
    assertEquals(a.sent, HANGUP);
    // run B still owns w-1; its caller aborts B's nap with A's error
    const b = await losingOwnership(OWNED, "unresolved");
    const abort = new AbortController();
    abort.abort(lost);
    const thrown = await assertRejects(() =>
        b.loaded.run(USE, { signal: abort.signal })
    );
    assertStrictEquals(thrown, lost);
    // B never ran a teardown of its own, so its cleanup stops its job
    assertEquals(b.sent, HANGUP);
});

Deno.test("resources: every give-up path stops the job once, whatever stop's resource read and the logger do", async () => {
    const reads: Array<[string, Read]> = [
        ["owned", OWNED],
        ["gone", []],
        ["fails", "fails"],
        ["malformed", MALFORMED],
    ];
    const paths = ["lost", "pollFails", "timeout", "abort"] as const;
    for (const path of paths) {
        for (const [readName, stopRead] of reads) {
            for (const stop of STOP_MODES) {
                for (const { name, logger } of HOST_LOGGERS) {
                    const label = `${path}, stop's read ${readName}, ` +
                        `stop ${stop}, ${name}`;
                    // start's gate owns w-1; then the path's own reads,
                    // and the last one is stop's lenient read
                    const plan: Read[] = path === "lost"
                        ? [OWNED, [], stopRead]
                        : path === "pollFails"
                        ? [OWNED, "fails", stopRead]
                        : [OWNED, stopRead];
                    const { loaded, sent } = await asyncEngine(plan, stop, {
                        logger,
                        late: path === "timeout",
                    });
                    const abort = new AbortController();
                    const reason = new Error("caller aborted");
                    if (path === "abort") abort.abort(reason);
                    const outcome = await loaded.run(USE, {
                        signal: abort.signal,
                    }).then((result) => result, (error: unknown) => error);
                    // the job is stopped exactly once, even when stop's
                    // resource read fails (none without a stop hook)
                    assertEquals(sent, stop === "none" ? [] : HANGUP, label);
                    // and the caller gets the path's own outcome, never
                    // the logger's error
                    const settles = stop === "settles" &&
                        (path === "lost" || path === "timeout");
                    if (settles) {
                        assert(!(outcome instanceof Error), label);
                        assertEquals(
                            (outcome as RunCompleted).output,
                            { stopped: true },
                            label,
                        );
                    } else if (path === "abort") {
                        assertStrictEquals(outcome, reason, label);
                    } else {
                        assert(outcome instanceof EngineError, label);
                        assertEquals(
                            outcome.code,
                            path === "lost"
                                ? EngineErrorCode.OWNERSHIP_LOST
                                : path === "timeout"
                                ? EngineErrorCode.TIMEOUT
                                : EngineErrorCode.RESOURCE_OP_FAILED,
                            label,
                        );
                        if (path !== "pollFails") {
                            assertEquals(
                                outcome.details?.state.externalRunId,
                                "r-1",
                                label,
                            );
                            assertEquals(
                                outcome.details?.stop.kind,
                                VERDICT[stop],
                                label,
                            );
                        }
                    }
                }
            }
        }
    }
});

Deno.test("resources: a failed resource read at stop is logged apart from a failed stop hook", async () => {
    const cases = [
        ["settles", "fails"],
        ["settles", MALFORMED],
        ["fails", "fails"],
    ] as const;
    for (const [stop, stopRead] of cases) {
        const warned: string[] = [];
        const recording: Logger = {
            debug() {},
            info() {},
            warn(message: string) {
                warned.push(message);
            },
            error() {},
            child: () => recording,
        };
        // ownership lost on the poll, then stop's own read fails
        const { loaded, sent } = await asyncEngine(
            [OWNED, [], stopRead],
            stop,
            { logger: recording },
        );
        await loaded.run(USE).catch(() => undefined);
        assertEquals(sent, HANGUP);
        const read = warned.filter((message) =>
            message.startsWith("the resource read for lifecycle.stop failed")
        );
        const hook = warned.filter((message) =>
            message.startsWith("lifecycle.stop failed")
        );
        assertEquals(
            [read.length, hook.length],
            [1, stop === "fails" ? 1 : 0],
            stop,
        );
    }
});

Deno.test("resources: a host logger that fails changes no hook's result", async () => {
    const bundle = await bundleOf((connectors) => {
        // deno-lint-ignore require-await
        connectors[0].resources![0].def.lifecycle.verify = async (
            { logger },
        ) => {
            logger.warn("checked", {});
            return { active: true };
        };
        connectors[0].endpoints[1].def.lifecycle = {
            start: async ({ logger }) => {
                // awaited: a hook never waits for an async host logger
                await logger.debug("asked", { id: "w-1" });
                logger.info("answering", { id: "w-1" });
                logger.warn("still answering", { id: "w-1" });
                logger.error("answering anyway", { id: "w-1" });
                return {
                    kind: "COMPLETED",
                    httpStatus: 200,
                    output: { done: true },
                };
            },
        };
    });
    for (const { logger } of HOST_LOGGERS) {
        const loaded = await new Engine({
            resources: reader(OWNED),
            transport: scripted([]),
            ...(logger ? { logger } : {}),
        }).load(sealUnit(bundle, "resdemo#widgets/use"));
        const result = await loaded.run(USE);
        assertEquals(result.httpStatus, 200);
        assertEquals(result.output, { done: true });
        // a resource doc's hooks log through the same seam
        const widget = await new Engine({
            transport: scripted([]),
            ...(logger ? { logger } : {}),
        }).loadResource(sealResourceUnit(bundle, "resdemo/widget"));
        assertEquals(await widget.verify(OWNED[0]), { active: true });
    }
});

Deno.test("resources: an ownership-loss teardown counts in the poll tick that found it", async () => {
    // the poll's ownership read takes 750 ms and misses, stop's own read
    // 100 ms, the hangup 50 ms: one tick of 900 ms, one attempt. A direct
    // stop() has no poll before it, so its tick is the last 150 ms. The
    // same however the teardown ends: settled, UNRESOLVED by the hook, by
    // an answer that is invalid, by a hook that throws (in it, or because the
    // hangup's answer is lost), or by a settlement that fails.
    const endings: Array<[StopMode, hangupLost: boolean]> = [
        ["settles", false],
        ["unresolved", false],
        ["badState", false],
        ["badUnresolved", false],
        ["badCompleted", false],
        ["failsMetered", false],
        ["failsMetered", true],
        ["settleFails", false],
    ];
    for (const [stop, hangupLost] of endings) {
        for (const via of ["poll", "stop"] as const) {
            const label = `${stop} via ${via}, hangup ` +
                (hangupLost ? "lost" : "answered");
            let clock = Date.parse("2026-01-01T00:00:00Z");
            const readMs = via === "poll" ? [0, 750, 100] : [0, 100];
            let reads = 0;
            let hangups = 0;
            const loaded = await new Engine({
                resources: {
                    owned: () => {
                        clock += readMs[reads++];
                        return Promise.resolve(reads === 1 ? OWNED : []);
                    },
                },
                transport: {
                    execute: () => {
                        hangups++;
                        clock += 50;
                        return hangupLost
                            ? Promise.reject(new TypeError("connection lost"))
                            : Promise.resolve({ status: 200, body: "{}" });
                    },
                },
                now: () => new Date(clock),
            }).load(
                sealUnit(await bundleOf(asyncUse(stop)), "resdemo#widgets/use"),
            );
            const started = await loaded.start(USE);
            assert(started.kind === "RUNNING");
            const before = started.state.timing;
            const outcome = via === "stop"
                ? await loaded.stop(USE, started.state)
                : await loaded.poll(USE, started.state).catch((error) => {
                    assertEquals(error.code, EngineErrorCode.OWNERSHIP_LOST);
                    return (error as EngineError).details!.stop;
                });
            assertEquals(outcome.kind, VERDICT[stop], label);
            assert(
                outcome.kind === "COMPLETED" || outcome.kind === "UNRESOLVED",
            );
            const after = outcome.kind === "COMPLETED"
                ? outcome.timing
                : outcome.state.timing;
            assertEquals(
                [after.attempts, after.pollMsTotal],
                [
                    before.attempts + 1,
                    before.pollMsTotal + (via === "poll" ? 900 : 150),
                ],
                label,
            );
            // the vendor handle stays on the state to reconcile with
            if (outcome.kind === "UNRESOLVED") {
                assertEquals(outcome.state.externalRunId, "r-1", label);
            }
            assertEquals(hangups, 1, label);
        }
    }
});
