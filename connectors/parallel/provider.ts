import {
    defineProvider,
    type Json,
    type LifecycleStartFn,
    UsageModelKind,
} from "@shared/core";
import { z } from "zod";

// All IO uses the existing transport. The endpoint's toRequest builds the tool
// envelope; this hook owns the session. The engine does not check runMs while
// start runs, so the session requests carry their own short timeouts: 10s twice
// for setup and 5s for cleanup leave a 90s tool call within the 120s runMs.
const start: LifecycleStartFn = async ({ data, utils }) => {
    const headers: Record<string, string> = {
        "Accept": "application/json, text/event-stream",
        "User-Agent":
            "monid/parallel-search-mcp (https://github.com/monid-ai/monid)",
    };
    // A 502 of ours; providerHttpStatus keeps the status Parallel answered with.
    const failed = (providerHttpStatus: number, output: Json) => ({
        kind: "COMPLETED" as const,
        httpStatus: 502,
        providerHttpStatus,
        output,
    });
    let session;
    try {
        for (const stage of ["initialize", "tools/call"]) {
            const id = stage === "initialize" ? 1 : 2;
            const res = await utils.http({
                method: "POST",
                url: data.request.url,
                headers,
                body: stage === "initialize"
                    ? {
                        jsonrpc: "2.0",
                        id: 1,
                        method: "initialize",
                        params: {
                            protocolVersion: "2025-03-26",
                            capabilities: {},
                            clientInfo: { name: "monid", version: "1.0.0" },
                        },
                    }
                    : data.input.body,
                ...(stage === "initialize" ? { requestMs: 10_000 } : {}),
            });
            if (res.status < 200 || res.status >= 300) {
                return {
                    kind: "COMPLETED",
                    httpStatus: res.status,
                    output: res.body,
                };
            }
            if (stage === "initialize") {
                session = res.headers["mcp-session-id"];
                if (session) headers["Mcp-Session-Id"] = session;
                headers["MCP-Protocol-Version"] = "2025-03-26";
            }
            // The transport buffers the response. Parallel replies with a
            // finite SSE stream, which may carry progress notifications before
            // the matching response; plain JSON is accepted too. Join multiline
            // data per SSE rules. Either form may carry a JSON-RPC batch.
            let reply;
            try {
                const messages = typeof res.body === "string"
                    ? res.body.replace(/\r\n?/g, "\n").split("\n\n")
                        .map((event) =>
                            event.split("\n")
                                .filter((line) => line.startsWith("data:"))
                                .map((line) => line.slice(5).replace(/^ /, ""))
                                .join("\n")
                        )
                        .filter((payload) => payload !== "")
                        .map((payload) => JSON.parse(payload))
                    : [res.body];
                reply = messages.flatMap((message) =>
                    Array.isArray(message) ? message : [message]
                ).find((message) =>
                    utils.json.optionalGet(message, "$.jsonrpc") === "2.0" &&
                    utils.json.optionalGet(message, "$.id") === id
                );
            } catch {
                return failed(res.status, {
                    message: "Malformed MCP response",
                });
            }
            if (reply === undefined) {
                return failed(res.status, {
                    message: "Missing matching MCP reply",
                });
            }
            const error = utils.json.optionalGet(reply, "$.error");
            if (error !== undefined) return failed(res.status, error);
            const result = utils.json.optionalGet(reply, "$.result");
            if (
                result === null || typeof result !== "object" ||
                Array.isArray(result)
            ) {
                return failed(res.status, { message: "Missing MCP result" });
            }
            if (stage === "initialize") {
                if (
                    utils.json.optionalGet(result, "$.protocolVersion") !==
                        "2025-03-26"
                ) {
                    return failed(res.status, {
                        message: "Unsupported MCP protocol version",
                    });
                }
                const ready = await utils.http({
                    method: "POST",
                    url: data.request.url,
                    headers,
                    body: {
                        jsonrpc: "2.0",
                        method: "notifications/initialized",
                    },
                    requestMs: 10_000,
                });
                if (ready.status < 200 || ready.status >= 300) {
                    return {
                        kind: "COMPLETED",
                        httpStatus: ready.status,
                        output: ready.body,
                    };
                }
                // Streamable HTTP accepts a notification with 202 and no body.
                if (
                    ready.status !== 202 ||
                    (ready.body !== null && ready.body !== "")
                ) {
                    return failed(ready.status, {
                        message: "Malformed MCP acknowledgement",
                        raw: ready.body,
                    });
                }
            } else {
                if (utils.json.optionalGet(result, "$.isError") === true) {
                    return failed(res.status, result);
                }
                const structured = utils.json.optionalGet(
                    result,
                    "$.structuredContent",
                );
                if (
                    structured === null || typeof structured !== "object" ||
                    Array.isArray(structured)
                ) {
                    return failed(res.status, {
                        message: "Missing MCP structured content",
                        raw: result,
                    });
                }
                // The fields Parallel's tools/list output schemas require.
                // Empty lists are valid: no hits, or only per-URL errors.
                const isFetch = utils.json.optionalGet(
                    data.input.body ?? {},
                    "$.params.name",
                ) === "web_fetch";
                const texts = [
                    "$.session_id",
                    isFetch ? "$.extract_id" : "$.search_id",
                ];
                const lists = isFetch
                    ? ["$.results", "$.errors"]
                    : ["$.results"];
                if (
                    !texts.every((path) =>
                        typeof utils.json.optionalGet(structured, path) ===
                            "string"
                    ) ||
                    !lists.every((path) =>
                        Array.isArray(utils.json.optionalGet(structured, path))
                    )
                ) {
                    return failed(res.status, {
                        message: "Malformed MCP structured content",
                        raw: result,
                    });
                }
                return {
                    kind: "COMPLETED",
                    httpStatus: 200,
                    output: structured,
                };
            }
        }
        throw new Error("MCP tool call did not complete");
    } finally {
        if (session) {
            // MCP session termination is optional server-side. Cleanup errors
            // must not replace a useful result or the original failure.
            try {
                await utils.http({
                    method: "DELETE",
                    url: data.request.url,
                    headers,
                    requestMs: 5_000,
                });
            } catch { /* best-effort */ }
        }
    }
};

export default defineProvider({
    name: "parallel",
    meta: {
        displayName: "Parallel",
        summary:
            "Free web search and page extraction through the Parallel MCP server.",
        description:
            "Anonymous web search in Fast mode and focused page excerpts " +
            "through the Parallel MCP server. No Parallel account or API key required.",
        homepageUrl: "https://parallel.ai",
        docsUrl: "https://docs.parallel.ai/integrations/mcp/quickstart",
        categories: ["web-search"],
        notes: [
            "Calls run without a key on Parallel's free tier, which has lower rate limits than a Parallel account and suits personal, light use.",
            "Results include a session_id. Pass it unchanged to related search and fetch calls in the same conversation, and leave it out on the first call. It is separate from the per-run MCP transport session.",
        ],
    },
    // The contract requires an injector. An empty shape requests no secrets;
    // the identity injector keeps every owned request anonymous. The loose
    // shape tolerates the local resolver's legacy apiKey fallback, ignoring
    // any saved key instead of requiring or forwarding it.
    auth: {
        credentials: z.looseObject({}),
        inject: ({ data }) => data.request,
    },
    request: { baseUrl: "https://mcp.parallel.ai" },
    timeouts: { requestMs: 30_000, runMs: 120_000 },
    usage: { model: { kind: UsageModelKind.FREE } },
    lifecycle: { start },
});
