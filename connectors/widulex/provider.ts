import type { AuthInjectFn, Json, LifecycleStartFn } from "@shared/core";
import { defineProvider, UsageModelKind } from "@shared/core";
import { z } from "zod";

/**
 * Widulex — read-only onchain analytics published as an MCP server at
 * https://mcp.widulex.xyz/mcp (stateless Streamable HTTP, no key).
 *
 * The connector speaks the MCP tools/call envelope over POST and unwraps the
 * tool result's JSON text, so callers get the dashboard payload itself. Every
 * tool reads the JSON the widulex.xyz dashboards already publish: the data can
 * never be staler than the sites.
 *
 * Pricing: one flat $0.02 per call (the provider model). Failed calls are
 * billed at zero by the engine.
 */

/** No credentials: the MCP server is public. Identity keeps it anonymous. */
const inject: AuthInjectFn = ({ data }) => data.request;

/**
 * The MCP server answers HTTP 200 even when the tool failed: either a
 * JSON-RPC `error` object or `result.isError: true`. Both are classified as
 * provider errors (502, providerHttpStatus kept) before settlement, so an
 * error is data with zero usage — never a $0.02 charge. The server is
 * stateless, so the whole call is one POST and no session handshake.
 */
const start: LifecycleStartFn = async ({ data, utils }) => {
    const headers: Record<string, string> = {
        "Accept": "application/json, text/event-stream",
        "User-Agent": "monid/widulex-mcp (https://github.com/monid-ai/monid)",
    };
    // OURS 502 (the tool failed); providerHttpStatus keeps the 200 Widulex
    // answered with. A transport-level non-2xx is relayed unchanged.
    const failed = (providerHttpStatus: number, output: Json) => ({
        kind: "COMPLETED" as const,
        httpStatus: 502,
        providerHttpStatus,
        output,
    });
    const res = await utils.http({
        method: "POST",
        url: data.request.url,
        headers,
        body: data.input.body,
    });
    if (res.status < 200 || res.status >= 300) {
        return {
            kind: "COMPLETED" as const,
            httpStatus: res.status,
            output: res.body,
        };
    }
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
            utils.json.optionalGet(message, "$.id") === 2
        );
    } catch {
        return failed(res.status, { message: "Malformed MCP response" });
    }
    if (reply === undefined) {
        return failed(res.status, { message: "Missing matching MCP reply" });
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
    if (utils.json.optionalGet(result, "$.isError") === true) {
        return failed(res.status, result);
    }
    return { kind: "COMPLETED" as const, httpStatus: 200, output: reply };
};

export default defineProvider({
    name: "widulex",
    meta: {
        displayName: "Widulex",
        summary:
            "sAERO voter, Metric OMM LP and PerpCity perps onchain analytics.",
        description:
            "Read-only onchain analytics for three niche DeFi datasets, " +
            "computed from indexed chain events rather than raw RPC: " +
            "(1) the Aerodrome sAERO Allocator Leaderboard on Base — " +
            "realised APR, fee and incentive earnings, size, votes and " +
            "allocation moves for every sAERO NFT position and owner; " +
            "(2) the Metric OMM LP leaderboard on Base — earned, PnL, APR, " +
            "value, deposits/withdrawals and in-range time per LP and pool; " +
            "(3) PerpCity perpetuals on Arbitrum One — taker volume by UTC " +
            "day, markets, fills, liquidations, open interest and fees. " +
            "Every response carries its source and data-through timestamp. " +
            "$0.02 per call. Use this when a question needs protocol-level " +
            "realised performance or position rankings that raw RPC, token " +
            "prices or generic SQL endpoints cannot answer. Will not: sign " +
            "transactions, read private wallets, or give investment advice. " +
            "Data updates daily (PerpCity also carries an intraday scan).",
        homepageUrl: "https://widulex.xyz",
        docsUrl: "https://mcp.widulex.xyz",
        categories: ["onchain-data", "defi", "yields", "derivatives"],
        notes: [
            "$0.02 per call. Read-only; no API key or account is needed.",
            "Data is published by the widulex.xyz dashboards and refreshed on " +
            "their schedule; responses state data_through.",
        ],
    },
    auth: {
        // Empty shape requests no secrets. Loose object tolerates the local
        // resolver's legacy apiKey fallback without forwarding anything.
        credentials: z.looseObject({}),
        inject,
    },
    request: {
        baseUrl: "https://mcp.widulex.xyz",
        headers: {
            "Accept": "application/json, text/event-stream",
            "User-Agent":
                "monid/widulex-mcp (https://github.com/monid-ai/monid)",
        },
    },
    timeouts: { requestMs: 30_000, runMs: 45_000 },
    usage: {
        credits: { default: { label: "US dollars" } },
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 0.02 },
        },
    },
    lifecycle: { start },
    output: {
        /** MCP result carries the dashboard JSON as text in content[0]. */
        fromResponse: ({ data, utils }) => {
            const text = utils.json.optionalGet(
                data.output,
                "$.result.content[0].text",
            );
            if (typeof text === "string") {
                try {
                    return JSON.parse(text) as Json;
                } catch {
                    return { raw: text };
                }
            }
            const error = utils.json.optionalGet(data.output, "$.error");
            if (error !== undefined) return { error };
            return data.output ?? {};
        },
        /** Tool-level failures: keep the MCP payload under `raw`. */
        fromError: ({ data, utils }) => {
            const text = utils.json.optionalGet(
                data.output,
                "$.content[0].text",
            );
            return {
                message: typeof text === "string" ? text : "MCP error",
                raw: data.output ?? {},
            };
        },
    },
});
