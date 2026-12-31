import type { AuthInjectFn, Json } from "@shared/core";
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
    },
});
