/**
 * deno task mcp [--allow-providers <a,b>] [--read-only] [--max-credits <n>]
 *               [--resources <file>] [--scope-key <key>]
 *
 * Local MCP (Model Context Protocol) server over stdio (newline-delimited
 * JSON-RPC 2.0). Exposes Monid's discover / inspect / estimate / run /
 * resources workflow across all compiled endpoints using local credentials
 * (`<PROVIDER>_CREDENTIALS_<FIELD>` / `<PROVIDER>_API_KEY`) and the local
 * Deno KV resource store (`.output/local.db`).
 *
 * All diagnostic logs go to stderr; stdout carries JSON-RPC frames only.
 */
import { Command } from "@cliffy/command";
import { z } from "zod";
import {
    credentialEnvVarsFor,
    credentialFieldsOf,
    directTransport,
    Engine,
    ENGINE_VERSION,
    EngineError,
    EngineErrorCode,
    envCredentialsPresent,
    type ResourceReader,
    type RunnableEndpoint,
    type RunnableResource,
    type Transport,
} from "@monid/connector-engine";
import {
    type Bundle,
    inspectEndpoint,
    inspectResource,
    type Json,
    type OwnedResource,
    parseSchema,
    type ResourceEffects,
    type RunInput,
    searchEndpoints,
    sealResourceUnit,
    sealUnit,
    ValidationError,
    zOwnedResource,
    zRunInput,
} from "@shared/core";
import { compileToOutput } from "./lib.ts";
import { admitInto, KvResourceStore, persistEffects } from "./store/kv.ts";

const SUPPORTED_PROTOCOL_VERSIONS = ["2025-03-26", "2024-11-05"] as const;

export interface JsonRpcRequest {
    jsonrpc: "2.0";
    id?: string | number | null;
    method: string;
    params?: Record<string, unknown>;
}

export interface JsonRpcResponse {
    jsonrpc: "2.0";
    id: string | number | null;
    result?: unknown;
    error?: { code: number; message: string; data?: unknown };
}

export interface McpResourceStore extends ResourceReader {
    list(): Promise<OwnedResource[]>;
    admit?: (seeds: Parameters<ReturnType<typeof admitInto>>[0]) => Promise<void>;
    persist?: (
        effects: Parameters<typeof persistEffects>[1],
    ) => Promise<void>;
    close?(): void;
}

export interface McpServerOptions {
    bundle: Bundle;
    allowProviders?: ReadonlySet<string>;
    readOnly?: boolean;
    maxCredits?: number;
    scopeKey?: string;
    transport?: Transport;
    resourceStore?: McpResourceStore;
    credentialsPresent?: (
        provider: string,
        fields?: readonly string[],
    ) => boolean;
    log?: (line: string) => void;
}

interface McpToolDef {
    name: string;
    description: string;
    inputSchema: Record<string, unknown>;
}

const INPUT_ARGS_SCHEMA = {
    body: {
        description: "JSON request body matching the endpoint's input.body schema.",
    },
    queryParams: {
        type: "object",
        description:
            "Query parameters matching the endpoint's input.queryParams schema.",
    },
    pathParams: {
        type: "object",
        additionalProperties: { type: "string" },
        description:
            "Path parameters matching the endpoint's input.pathParams schema.",
    },
};

function toolDefinitions(readOnly: boolean): McpToolDef[] {
    const tools: McpToolDef[] = [
        {
            name: "monid_discover",
            description:
                "Search available Monid endpoints across all providers by keyword, category, usage kind, or credential readiness. Always start here to find the right tool id before inspecting or running.",
            inputSchema: {
                type: "object",
                properties: {
                    query: {
                        type: "string",
                        description:
                            "Search keywords (e.g. 'linkedin profile', 'web search', 'text to video'). Empty lists top endpoints.",
                    },
                    provider: {
                        type: "string",
                        description: "Filter to one provider name (e.g. 'exa').",
                    },
                    category: {
                        type: "string",
                        description:
                            "Filter to one category id (e.g. 'web-search').",
                    },
                    usageKinds: {
                        type: "array",
                        items: {
                            type: "string",
                            enum: ["FREE", "PER_CALL", "PER_UNIT", "COMPOSITE"],
                        },
                        description: "Filter by billing model kind.",
                    },
                    configuredOnly: {
                        type: "boolean",
                        description:
                            "When true, return only endpoints whose local provider credentials are present.",
                    },
                    limit: {
                        type: "integer",
                        minimum: 1,
                        maximum: 100,
                        description: "Maximum results to return (default 20).",
                    },
                },
            },
        },
        {
            name: "monid_inspect",
            description:
                "Inspect an endpoint or resource contract: returns input JSON Schemas, output schema, operational notes, docs URL, billing model, and required credential env vars.",
            inputSchema: {
                type: "object",
                required: ["id"],
                properties: {
                    id: {
                        type: "string",
                        description:
                            "Endpoint id ('<provider>#<endpoint>') or resource id ('<provider>/<slug>').",
                    },
                    kind: {
                        type: "string",
                        enum: ["endpoint", "resource"],
                        description:
                            "Whether to inspect an endpoint or owned resource (inferred from '#' vs '/' if omitted).",
                    },
                },
            },
        },
        {
            name: "monid_estimate",
            description:
                "Compute a pure pre-run cost/credit estimate for an endpoint input without making any network call or spending credits.",
            inputSchema: {
                type: "object",
                required: ["endpointId"],
                properties: {
                    endpointId: {
                        type: "string",
                        description: "Endpoint id ('<provider>#<endpoint>').",
                    },
                    ...INPUT_ARGS_SCHEMA,
                },
            },
        },
        {
            name: "monid_resources",
            description:
                "List locally owned durable resources (such as provisioned phone numbers) from the local resource store.",
            inputSchema: {
                type: "object",
                properties: {
                    provider: {
                        type: "string",
                        description: "Optional provider name filter.",
                    },
                    resource: {
                        type: "string",
                        description:
                            "Optional resource id filter ('<provider>/<slug>').",
                    },
                },
            },
        },
    ];

    if (!readOnly) {
        tools.push({
            name: "monid_run",
            description:
                "Execute a Monid endpoint with local credentials and return { httpStatus, isProviderError, output, usage, timing, resources }. Inspect and optionally estimate first.",
            inputSchema: {
                type: "object",
                required: ["endpointId"],
                properties: {
                    endpointId: {
                        type: "string",
                        description: "Endpoint id ('<provider>#<endpoint>').",
                    },
                    ...INPUT_ARGS_SCHEMA,
                },
            },
        });
    }
    return tools;
}

function asRunInput(args: Record<string, unknown>): RunInput {
    const raw: Record<string, unknown> = {};
    if ("body" in args && args.body !== undefined) raw.body = args.body;
    if ("queryParams" in args && args.queryParams !== undefined) {
        raw.queryParams = args.queryParams;
    }
    if ("pathParams" in args && args.pathParams !== undefined) {
        raw.pathParams = args.pathParams;
    }
    try {
        return parseSchema(zRunInput, raw, "runInput");
    } catch (error) {
        if (error instanceof ValidationError) {
            throw new EngineError(
                EngineErrorCode.INVALID_INPUT,
                error.message,
                { cause: error },
            );
        }
        throw error;
    }
}

export function createMemoryResourceStore(
    initialRows: OwnedResource[] = [],
    log: (line: string) => void = (line) => console.error(`[mcp] ${line}`),
): McpResourceStore {
    const rows = new Map<string, OwnedResource>();
    const keyOf = (resource: string, externalId: string) =>
        `${resource}\0${externalId}`;
    for (const row of initialRows) {
        rows.set(keyOf(row.resource, row.externalId), row);
    }

    const store: McpResourceStore = {
        owned: (q) => {
            const out: OwnedResource[] = [];
            for (const row of rows.values()) {
                if (
                    row.resource === q.resource &&
                    (q.externalId === undefined ||
                        row.externalId === q.externalId)
                ) {
                    out.push(row);
                }
            }
            return Promise.resolve(out);
        },
        list: () => Promise.resolve([...rows.values()]),
        admit: (seeds) => {
            for (const seed of seeds) {
                rows.set(keyOf(seed.resource, seed.externalId), {
                    resource: seed.resource,
                    externalId: seed.externalId,
                    data: seed.data,
                });
                log(
                    `ensure provisioned ${seed.resource} "${
                        seed.identifier ?? seed.externalId
                    }" (session overlay)`,
                );
            }
            return Promise.resolve();
        },
        persist: (effects) => {
            if (!effects) return Promise.resolve();
            for (const seed of effects.provisions ?? []) {
                rows.set(keyOf(seed.resource, seed.externalId), {
                    resource: seed.resource,
                    externalId: seed.externalId,
                    data: seed.data,
                });
                log(
                    `provisioned ${seed.resource} "${
                        seed.identifier ?? seed.externalId
                    }" (session overlay)`,
                );
            }
            for (const target of effects.releases ?? []) {
                rows.delete(keyOf(target.resource, target.externalId));
                log(
                    `released ${target.resource} "${target.externalId}" (session overlay)`,
                );
            }
            return Promise.resolve();
        },
    };
    return store;
}

function toolResult(payload: unknown, isError = false) {
    return {
        content: [{ type: "text", text: JSON.stringify(payload, null, 2) }],
        ...(isError ? { isError: true } : {}),
    };
}

export function createMcpHandler(opts: McpServerOptions) {
    const {
        bundle,
        allowProviders,
        readOnly = false,
        maxCredits,
        scopeKey = "local",
    } = opts;
    const checkCreds = opts.credentialsPresent ?? envCredentialsPresent;
    const log = opts.log ?? ((line: string) => console.error(`[mcp] ${line}`));
    const transport = opts.transport ?? directTransport();
    const store: McpResourceStore = opts.resourceStore ?? {
        owned: () => Promise.resolve([]),
        list: () => Promise.resolve([]),
    };

    const estimateEngine = new Engine({
        transport: {
            execute: () =>
                Promise.reject(new Error("estimate is pure — no IO allowed")),
        },
        // Estimate never reads resources, but Engine.load fail-closes bound
        // endpoints unless a ResourceReader is wired.
        resources: { owned: () => Promise.resolve([]) },
    });

    const runEngine = new Engine({
        transport,
        resources: store,
        ...(store.admit ? { admit: store.admit } : {}),
        scopeKey,
    });

    const estimateCache = new Map<string, Promise<RunnableEndpoint>>();
    const runCache = new Map<string, Promise<RunnableEndpoint>>();
    const resourceCache = new Map<string, Promise<RunnableResource>>();
    const pendingEffects: ResourceEffects[] = [];

    const loadForEstimate = (endpointId: string): Promise<RunnableEndpoint> => {
        let pending = estimateCache.get(endpointId);
        if (!pending) {
            pending = estimateEngine.load(sealUnit(bundle, endpointId));
            estimateCache.set(endpointId, pending);
        }
        return pending;
    };

    const loadForRun = (endpointId: string): Promise<RunnableEndpoint> => {
        let pending = runCache.get(endpointId);
        if (!pending) {
            pending = runEngine.load(sealUnit(bundle, endpointId));
            runCache.set(endpointId, pending);
        }
        return pending;
    };

    const loadResourceForRelease = (
        resourceId: string,
    ): Promise<RunnableResource> => {
        let pending = resourceCache.get(resourceId);
        if (!pending) {
            pending = runEngine.loadResource(
                sealResourceUnit(bundle, resourceId),
            );
            resourceCache.set(resourceId, pending);
        }
        return pending;
    };

    const assertProviderAllowed = (provider: string) => {
        if (allowProviders && !allowProviders.has(provider)) {
            throw new Error(
                `provider "${provider}" is not in --allow-providers`,
            );
        }
    };

    const credentialsSummary = (
        provider: string,
        credentialsSchema: Record<string, Json>,
    ) => {
        const fields = credentialFieldsOf(credentialsSchema);
        return {
            fields,
            envVars: fields.map((f) => credentialEnvVarsFor(provider, f)),
            configured: checkCreds(provider, fields),
        };
    };

    const callTool = async (
        name: string,
        args: Record<string, unknown>,
    ) => {
        switch (name) {
            case "monid_discover": {
                const query = typeof args.query === "string" ? args.query : "";
                const provider = typeof args.provider === "string"
                    ? args.provider
                    : undefined;
                if (provider !== undefined) assertProviderAllowed(provider);
                const category = typeof args.category === "string"
                    ? args.category
                    : undefined;
                const usageKinds = Array.isArray(args.usageKinds)
                    ? args.usageKinds.filter((v): v is string =>
                        typeof v === "string"
                    )
                    : undefined;
                const configuredOnly = args.configuredOnly === true;
                const requestedLimit = typeof args.limit === "number"
                    ? Math.max(1, Math.min(args.limit, 100))
                    : 20;

                const hits = searchEndpoints(bundle, query, {
                    provider,
                    category,
                    usageKinds,
                    limit: Math.max(1, Object.keys(bundle.endpoints).length),
                });

                const eligible = hits
                    .filter((hit) =>
                        !allowProviders || allowProviders.has(hit.provider)
                    )
                    .map((hit) => {
                        const doc = bundle.endpoints[hit.id];
                        const configured = checkCreds(
                            hit.provider,
                            credentialFieldsOf(doc.auth.credentials),
                        );
                        return {
                            ...hit,
                            credentialsConfigured: configured,
                        };
                    })
                    .filter((hit) =>
                        !configuredOnly || hit.credentialsConfigured
                    );
                const results = eligible.slice(0, requestedLimit);

                return toolResult({
                    totalMatched: eligible.length,
                    returnedCount: results.length,
                    results,
                });
            }

            case "monid_inspect": {
                const id = args.id;
                if (typeof id !== "string" || id.length === 0) {
                    throw new Error("id must be a non-empty string");
                }
                const kind = args.kind === "resource" ||
                        (args.kind === undefined && !id.includes("#"))
                    ? "resource"
                    : "endpoint";

                if (kind === "resource") {
                    const doc = inspectResource(bundle, id);
                    assertProviderAllowed(doc.provider);
                    return toolResult({
                        kind: "resource",
                        doc,
                        credentials: credentialsSummary(
                            doc.provider,
                            doc.auth.credentials,
                        ),
                    });
                }

                const doc = inspectEndpoint(bundle, id);
                assertProviderAllowed(doc.provider);
                return toolResult({
                    kind: "endpoint",
                    id: doc.id,
                    provider: doc.provider,
                    method: doc.request.method,
                    url: doc.request.url,
                    meta: doc.meta,
                    inputSchema: doc.input.schema,
                    outputSchema: doc.output.schema ?? null,
                    usage: {
                        model: doc.usage.model,
                        credits: doc.usage.credits,
                    },
                    timeouts: doc.timeouts,
                    resources: doc.resources ?? null,
                    credentials: credentialsSummary(
                        doc.provider,
                        doc.auth.credentials,
                    ),
                });
            }

            case "monid_estimate": {
                const endpointId = args.endpointId;
                if (typeof endpointId !== "string" || endpointId.length === 0) {
                    throw new Error("endpointId must be a non-empty string");
                }
                const doc = inspectEndpoint(bundle, endpointId);
                assertProviderAllowed(doc.provider);
                const input = asRunInput(args);
                const loaded = await loadForEstimate(endpointId);
                return toolResult({
                    endpointId,
                    usage: loaded.estimate(input),
                });
            }

            case "monid_resources": {
                const provider = typeof args.provider === "string"
                    ? args.provider
                    : undefined;
                if (provider !== undefined) assertProviderAllowed(provider);
                const resourceFilter = typeof args.resource === "string"
                    ? args.resource
                    : undefined;
                const rows = await store.list();
                const filtered = rows.filter((row) => {
                    const rowProvider = row.resource.split("/")[0];
                    if (allowProviders && !allowProviders.has(rowProvider)) {
                        return false;
                    }
                    if (provider !== undefined && rowProvider !== provider) {
                        return false;
                    }
                    if (
                        resourceFilter !== undefined &&
                        row.resource !== resourceFilter
                    ) {
                        return false;
                    }
                    return true;
                });
                return toolResult({ count: filtered.length, resources: filtered });
            }

            case "monid_run": {
                if (readOnly) {
                    throw new Error(
                        "monid_run is disabled because the server was started with --read-only",
                    );
                }
                const endpointId = args.endpointId;
                if (typeof endpointId !== "string" || endpointId.length === 0) {
                    throw new Error("endpointId must be a non-empty string");
                }
                const doc = inspectEndpoint(bundle, endpointId);
                assertProviderAllowed(doc.provider);
                const input = asRunInput(args);

                if (maxCredits !== undefined) {
                    const estimator = await loadForEstimate(endpointId);
                    const est = estimator.estimate(input);
                    for (const [pool, amount] of Object.entries(est.credits)) {
                        if (amount > maxCredits) {
                            throw new Error(
                                `${endpointId}: estimated cost ${amount} in credit pool "${pool}" exceeds --max-credits ${maxCredits}`,
                            );
                        }
                    }
                }

                const loaded = await loadForRun(endpointId);
                const result = await loaded.run(input);
                let persistenceError: string | undefined;
                if (result.resources) {
                    try {
                        for (
                            const target of result.resources.releases ?? []
                        ) {
                            if (!bundle.resources?.[target.resource]) continue;
                            const ownedRows = await store.owned({
                                resource: target.resource,
                                externalId: target.externalId,
                            });
                            if (ownedRows.length === 0) continue;
                            const loadedRes = await loadResourceForRelease(
                                target.resource,
                            );
                            const outcome = await loadedRes.release(
                                ownedRows[0],
                            );
                            if (!outcome.released) {
                                throw new Error(
                                    `resource release did not complete for ${target.resource} "${target.externalId}"`,
                                );
                            }
                        }
                        if (store.persist) {
                            await store.persist(result.resources);
                        }
                    } catch (error) {
                        persistenceError = error instanceof Error
                            ? error.message
                            : String(error);
                        pendingEffects.push(result.resources);
                        log(
                            `run ${endpointId} persisted with error (retained in pendingEffects): ${persistenceError}`,
                        );
                    }
                }
                log(
                    `run ${endpointId} → ${result.httpStatus} (error=${result.isProviderError})`,
                );
                return toolResult({
                    endpointId,
                    httpStatus: result.httpStatus,
                    ...(result.providerHttpStatus !== undefined
                        ? { providerHttpStatus: result.providerHttpStatus }
                        : {}),
                    isProviderError: result.isProviderError,
                    output: result.output,
                    usage: result.usage,
                    timing: result.timing,
                    ...(result.resources !== undefined
                        ? { resources: result.resources }
                        : {}),
                    ...(persistenceError !== undefined
                        ? {
                            persistenceStatus: "failed",
                            persistenceError,
                            pendingEffectsCount: pendingEffects.length,
                        }
                        : {}),
                });
            }

            default:
                throw new Error(`unknown tool: ${name}`);
        }
    };

    const handleMessage = async (
        msg: JsonRpcRequest,
    ): Promise<JsonRpcResponse | null> => {
        const hasId = msg.id !== undefined;
        const id = msg.id ?? null;

        try {
            switch (msg.method) {
                case "initialize": {
                    const requested = typeof msg.params?.protocolVersion === "string"
                        ? msg.params.protocolVersion
                        : undefined;
                    const protocolVersion = requested &&
                            (SUPPORTED_PROTOCOL_VERSIONS as readonly string[])
                                .includes(requested)
                        ? requested
                        : SUPPORTED_PROTOCOL_VERSIONS[1];
                    return hasId
                        ? {
                            jsonrpc: "2.0",
                            id,
                            result: {
                                protocolVersion,
                                capabilities: { tools: {} },
                                serverInfo: {
                                    name: "monid",
                                    version: ENGINE_VERSION,
                                },
                            },
                        }
                        : null;
                }

                case "notifications/initialized":
                case "notifications/cancelled":
                    return null;

                case "ping":
                    return hasId ? { jsonrpc: "2.0", id, result: {} } : null;

                case "tools/list":
                    return hasId
                        ? {
                            jsonrpc: "2.0",
                            id,
                            result: { tools: toolDefinitions(readOnly) },
                        }
                        : null;

                case "tools/call": {
                    const params = msg.params ?? {};
                    const toolName = params.name;
                    if (typeof toolName !== "string") {
                        return hasId
                            ? {
                                jsonrpc: "2.0",
                                id,
                                error: {
                                    code: -32602,
                                    message: "tools/call requires params.name",
                                },
                            }
                            : null;
                    }
                    const toolArgs = params.arguments !== null &&
                            typeof params.arguments === "object" &&
                            !Array.isArray(params.arguments)
                        ? params.arguments as Record<string, unknown>
                        : {};
                    try {
                        const result = await callTool(toolName, toolArgs);
                        return hasId ? { jsonrpc: "2.0", id, result } : null;
                    } catch (error) {
                        const message = error instanceof Error
                            ? error.message
                            : String(error);
                        return hasId
                            ? {
                                jsonrpc: "2.0",
                                id,
                                result: toolResult({ error: message }, true),
                            }
                            : null;
                    }
                }

                default:
                    return hasId
                        ? {
                            jsonrpc: "2.0",
                            id,
                            error: {
                                code: -32601,
                                message: `Method not found: ${msg.method}`,
                            },
                        }
                        : null;
            }
        } catch (error) {
            if (!hasId) return null;
            return {
                jsonrpc: "2.0",
                id,
                error: {
                    code: -32603,
                    message: error instanceof Error
                        ? error.message
                        : String(error),
                },
            };
        }
    };

    return { handleMessage };
}

function isValidRpcId(id: unknown): id is string | number | null | undefined {
    return (
        id === undefined ||
        id === null ||
        typeof id === "string" ||
        (typeof id === "number" && Number.isFinite(id))
    );
}

export async function serveStdio(
    handler: ReturnType<typeof createMcpHandler>,
    readable: ReadableStream<Uint8Array> = Deno.stdin.readable,
    writable: WritableStream<Uint8Array> = Deno.stdout.writable,
): Promise<void> {
    const decoder = new TextDecoder();
    const encoder = new TextEncoder();
    const writer = writable.getWriter();
    let buffer = "";
    let writeChain = Promise.resolve();
    const inFlight = new Set<Promise<void>>();

    const writeResponse = (res: JsonRpcResponse): Promise<void> => {
        const encoded = encoder.encode(JSON.stringify(res) + "\n");
        const next = writeChain.then(() => writer.write(encoded));
        writeChain = next.catch(() => {});
        return next;
    };

    const processLine = async (rawLine: string) => {
        const line = rawLine.trim();
        if (line.length === 0) return;
        let parsed: unknown;
        try {
            parsed = JSON.parse(line);
        } catch {
            await writeResponse({
                jsonrpc: "2.0",
                id: null,
                error: { code: -32700, message: "Parse error" },
            });
            return;
        }
        const candidate = parsed as {
            jsonrpc?: unknown;
            id?: unknown;
            method?: unknown;
        };
        if (
            parsed === null || typeof parsed !== "object" ||
            Array.isArray(parsed) ||
            candidate.jsonrpc !== "2.0" ||
            typeof candidate.method !== "string" ||
            !isValidRpcId(candidate.id)
        ) {
            await writeResponse({
                jsonrpc: "2.0",
                id: null,
                error: { code: -32600, message: "Invalid Request" },
            });
            return;
        }
        const response = await handler.handleMessage(
            parsed as JsonRpcRequest,
        );
        if (response !== null) await writeResponse(response);
    };

    const dispatchLine = (rawLine: string) => {
        const task = processLine(rawLine).finally(() => {
            inFlight.delete(task);
        });
        inFlight.add(task);
    };

    try {
        const reader = readable.getReader();
        while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            while (true) {
                const nl = buffer.indexOf("\n");
                if (nl === -1) break;
                const line = buffer.slice(0, nl);
                buffer = buffer.slice(nl + 1);
                dispatchLine(line);
            }
        }
        buffer += decoder.decode();
        if (buffer.trim().length > 0) {
            dispatchLine(buffer);
        }
        await Promise.allSettled([...inFlight]);
        await writeChain;
    } finally {
        writer.releaseLock();
    }
}

if (import.meta.main) {
    const { options } = await new Command()
        .name("mcp")
        .description(
            "Start a local MCP server (stdio) exposing Monid discover, inspect, estimate, run, and resources.",
        )
        .option(
            "--allow-providers <list:string>",
            "Comma-separated provider allowlist.",
        )
        .option(
            "--read-only",
            "Disable monid_run (only discover, inspect, estimate, and resources are exposed).",
        )
        .option(
            "--max-credits <n:number>",
            "Reject monid_run before execution if any pool's estimated credits exceed <n>.",
        )
        .option(
            "--resources <file:string>",
            "Owned-resource rows JSON file instead of .output/local.db.",
        )
        .option(
            "--scope-key <key:string>",
            "Opaque scope token ensure fns see (default: local).",
        )
        .parse(Deno.args);

    const log = (line: string) => console.error(`[mcp] ${line}`);
    const { bundle, cacheHit } = await compileToOutput();
    log(
        `${cacheHit ? "cache hit" : "compiled"} — ${
            Object.keys(bundle.endpoints).length
        } endpoints ready`,
    );

    const allowProviders = options.allowProviders
        ? new Set(
            options.allowProviders.split(",").map((s) => s.trim()).filter(
                Boolean,
            ),
        )
        : undefined;

    const kvStore = options.resources === undefined
        ? await KvResourceStore.open()
        : undefined;
    const fixtureRows: OwnedResource[] = options.resources !== undefined
        ? parseSchema(
            z.array(zOwnedResource),
            JSON.parse(await Deno.readTextFile(options.resources)),
            `--resources ${options.resources}`,
        )
        : [];

    const resourceStore: McpResourceStore = kvStore
        ? {
            owned: (q) => kvStore.owned(q),
            list: () => kvStore.list(),
            admit: admitInto(kvStore, log),
            persist: (effects) => persistEffects(kvStore, effects, log),
            close: () => kvStore.close(),
        }
        : createMemoryResourceStore(fixtureRows, log);

    const handler = createMcpHandler({
        bundle,
        allowProviders,
        readOnly: options.readOnly,
        maxCredits: options.maxCredits,
        scopeKey: options.scopeKey,
        resourceStore,
        log,
    });

    try {
        await serveStdio(handler);
    } finally {
        resourceStore.close?.();
    }
}
