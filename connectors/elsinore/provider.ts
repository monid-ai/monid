import { defineProvider, UsageModelKind } from "@shared/core";
import { z } from "zod";

/** Elsinore's public read API takes NO credential: there is no key to send,
 *  so the shape declares no fields and the inject fn passes the request
 *  through untouched. */
export const zElsinoreCredentials = z.object({});

/**
 * Elsinore (elsinore.app): timestamped storefront change history for tracked
 * public US TikTok Shop stores. Elsinore checks each tracked storefront's
 * public catalog daily and records what changed between checks: price moves
 * (with the list price and discount on both sides), promotion-badge swaps,
 * new listings, delistings and relistings, and jumps in the public
 * units-sold counter.
 *
 * One wire surface, `https://api.elsinore.app/v1/<path>`, public and keyless
 * (CORS `*`), all GET. Every endpoint here is FREE. The public history window
 * is the last 30 days.
 */
export default defineProvider({
    name: "elsinore",
    meta: {
        displayName: "Elsinore",
        summary: "Timestamped price, promotion, new-listing and delisting " +
            "changes on tracked US TikTok Shop storefronts — free, no key.",
        description: "Elsinore tracks public US TikTok Shop storefronts and " +
            "records what changed in each catalog between daily checks, " +
            "with a timestamp per change: price moves (sale price before " +
            "and after, with the list price and discount on both sides), " +
            "promotion-badge swaps (for example 'Flash sale' added or " +
            "removed), new SKUs, delistings and relistings, and jumps in " +
            "the public units-sold counter. List the tracked stores, " +
            "resolve a shop URL, product URL, share link, @handle or brand " +
            "name to its seller id, read the newest changes across all " +
            "tracked stores or one store, and list a store's active " +
            "products by newest, fastest-selling or most sold. Values are " +
            "what the storefront shows publicly; Elsinore does not estimate " +
            "revenue or GMV. Automated email, Slack and webhook alerts for " +
            "up to 100 shops are available at https://elsinore.app.",
        homepageUrl: "https://elsinore.app",
        docsUrl: "https://elsinore.app/tiktok-shop-mcp",
        categories: ["tiktok-shop"],
        notes: [
            "Public and keyless: no account or API key is needed.",
            "Only tracked stores have history. Resolve a shop first with " +
            "elsinore#resolve: `tracked: false` means Elsinore does not " +
            "check that shop yet, and its store endpoints return empty " +
            "lists.",
            "Public history covers the last 30 days. Changes are detected " +
            "at the daily check, so `detected_at` is when Elsinore saw the " +
            "change, not the second the seller made it.",
            "Prices are integer US cents.",
        ],
    },
    auth: {
        credentials: zElsinoreCredentials,
        // nothing to inject: the API is public
        inject: ({ data }) => data.request,
    },
    request: { baseUrl: "https://api.elsinore.app/v1" },
    timeouts: { requestMs: 15_000, runMs: 20_000 },
    usage: {
        // FREE (designs D25/D27): the public read API has no price.
        model: { kind: UsageModelKind.FREE },
    },
});
