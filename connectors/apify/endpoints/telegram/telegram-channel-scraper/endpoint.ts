import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zTelegramChannelScraperBody } from "./schema/inputs.ts";

/**
 * khadinakbar/telegram-channel-scraper — List Telegram Channel Messages.
 *
 * PURE DATA: the async machinery (lifecycle + fromError + the generic
 * usage.evidence) is inherited leaf-wise from the apify provider; the
 * actorId is baked into the start path (owner/name → owner~name, the
 * Apify composite-id form).
 */
export default defineEndpoint({
    meta: {
        displayName: "List Telegram Channel Messages",
        summary: "Scrape public Telegram channel messages with views, " +
            "reactions, media, links and channel metadata.",
        description:
            "Reads public Telegram channels by name, @handle or t.me link, " +
            "plus single post links, without login or API keys. Returns " +
            "each message's text, date, views, reactions, media URLs, " +
            "extracted links and emails, with keyword, media-type and date " +
            "filters and an incremental since-last-run mode. One row per " +
            "message, plus optional channel_info rows.",
        docsUrl: "https://apify.com/khadinakbar/telegram-channel-scraper",
        categories: ["telegram"],
        notes: [
            "includeChannelInfo adds one billed channel_info row per " +
            "channel; it is off here unless asked (the actor's own " +
            "default is on).",
            "Each saved single post from postUrls is billed like a message.",
        ],
    },
    endpoint: "/khadinakbar/telegram-channel-scraper",
    request: {
        method: "POST",
        path: "/v2/acts/khadinakbar~telegram-channel-scraper/runs",
    },
    input: {
        schema: {
            body: zTelegramChannelScraperBody.extend({
                // the limiting knob, PER CHANNEL ("Most messages to save
                // per channel"), floored and capped at the published range
                // 1..10000 so the estimate is deducible (D25); default =
                // the actor's published default 100
                maxMessagesPerChannel: zTelegramChannelScraperBody.shape
                    .maxMessagesPerChannel.unwrap().min(1).max(10000)
                    .default(100),
                // billed add-on (channel-info), off unless asked
                includeChannelInfo: zTelegramChannelScraperBody.shape
                    .includeChannelInfo.unwrap().default(false),
            }),
        },
    },
    usage: {
        /** The WHOLE published card (design D29): every charge event the
         *  actor publishes is a line, ids normalize from the event names
         *  (D28), amounts are the Business-tier rates. */
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                actor_start: {
                    kind: UsageModelKind.PER_CALL,
                    label: "actor start",
                    // vendor charge event: "apify-actor-start"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-14 GOLD tier
                    consumes: { credit: "default", amount: 0.003 },
                },
                message: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "messages",
                    // vendor charge event: "message"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-14 GOLD tier
                    consumes: { credit: "default", amount: 0.00022 },
                },
                channel_info: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "channel info rows",
                    description: "includeChannelInfo, one per channel",
                    // vendor charge event: "channel-info"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-14 GOLD tier
                    consumes: { credit: "default", amount: 0.001 },
                },
            },
        },
        /** maxMessagesPerChannel caps each channel; each single post link
         *  saves one message; channel_info is one row per channel when on. */
        estimate: ({ data }) => {
            const body = data.input.body;
            const channels = (body.channels ?? []).length;
            const posts = (body.postUrls ?? []).length;
            return {
                counts: {
                    message: body.maxMessagesPerChannel * channels + posts,
                    channel_info: body.includeChannelInfo ? channels : 0,
                },
            };
        },
        /** OVERRIDES the provider evidence: channel_info rows (at most one
         *  per requested channel, only when the switch is on) are split
         *  off; every other row is counted as a billed message. */
        evidence: ({ data }) => {
            const rows = Array.isArray(data.output) ? data.output : [];
            const body = data.input.body;
            const channels = (body.channels ?? []).length;
            const info = body.includeChannelInfo
                ? Math.min(channels, rows.length)
                : 0;
            return {
                counts: {
                    message: rows.length - info,
                    channel_info: info,
                },
            };
        },
    },
});
