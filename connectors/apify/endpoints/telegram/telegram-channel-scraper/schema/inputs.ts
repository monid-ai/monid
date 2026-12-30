import { z } from "zod";

/**
 * khadinakbar/telegram-channel-scraper — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/khadinakbar~telegram-channel-scraper/builds/default →
 * actorDefinition.input) on 2026-12-30 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zTelegramChannelScraperBody = z.object({
    channels: z.array(z.string()).describe(
        "Public channel names, @handles or t.me links, for example durov or https://t.me/durov. Add many at once; 8 are read at the same time.",
    ).optional(),
    postUrls: z.array(z.string()).describe(
        "Optional. Exact public post links such as https://t.me/durov/123. Each saved post is charged like a message.",
    ).optional(),
    maxMessagesPerChannel: z.number().int().min(1).max(10000).describe(
        "Most messages to save per channel, newest first. Each saved message is charged. Use 50–200 for monitoring, up to 10,000 for archives.",
    ).optional(),
    includeChannelInfo: z.boolean().describe(
        "When enabled, adds a channel_info record to the dataset with the channel title, description, subscriber count, verification status, and avatar URL. Highly recommended — leave this on unless you only need raw message data.",
    ).optional(),
    includeMedia: z.boolean().describe(
        "Adds media_type, media_url and a media list (photo, video, audio, file, sticker). Turn off if you only need text.",
    ).optional(),
    includeReactions: z.boolean().describe(
        "Adds the emoji reaction list and total reaction_count for each message. Some channels switch reactions off, then the list is empty.",
    ).optional(),
    keywords: z.array(z.string()).describe(
        "Optional. A message is kept if its text contains any of these words or phrases (not case sensitive).",
    ).optional(),
    excludeKeywords: z.array(z.string()).describe(
        "Optional. Messages containing any of these words are left out and not charged.",
    ).optional(),
    mediaTypes: z.array(z.string()).describe(
        "Optional. Keep posts that have at least one of: photo, video, audio, file, sticker, poll, link_preview, text_only.",
    ).optional(),
    oldestMessageDate: z.string().describe(
        "Return messages with observed dates at or after this cutoff. Enter YYYY-MM-DD or a timezone-qualified ISO timestamp. For a relative period, calculate its cutoff date first. Unknown timestamps are skipped and reported as incomplete coverage.",
    ).optional(),
    newestMessageDate: z.string().describe(
        "Optional. Skip messages newer than this date (YYYY-MM-DD or a full timestamp).",
    ).optional(),
    lastNDays: z.number().int().min(1).max(3650).describe(
        "Optional. Keep messages from the last N days (1–3650). If you also set an oldest date, the later of the two is used.",
    ).optional(),
    afterMessageIds: z.record(z.string(), z.any()).describe(
        'Optional. Skip messages at or below a number for chosen channels, for example {"durov": 560}. Good for picking up where you stopped.',
    ).optional(),
    sinceLastRun: z.boolean().describe(
        "Establish a recent baseline on the first run, then collect messages newer than the saved checkpoint. Incomplete runs retain the old checkpoint and may replay saved messages. Increase maxMessagesPerChannel to cover the backlog and run scheduled collections sequentially.",
    ).optional(),
    discoverRelated: z.boolean().describe(
        "Use this field when the user says 'find related channels', 'discover more channels like this', or 'expand my channel list'. When enabled, the actor extracts channel handles from forwarded messages and adds them as discovered_channel records in the output. Useful for building channel networks for ...",
    ).optional(),
    includeChannelStats: z.boolean().describe(
        "Adds average and median views, reactions, posts per day and share of posts with media to each channel summary row. Free.",
    ).optional(),
    includeContactsSummary: z.boolean().describe(
        "Adds one row at the end listing the emails, Telegram links, @names and link websites found, with how many messages mention each. Free.",
    ).optional(),
    outputFormat: z.enum(["json", "markdown"]).describe(
        "Use 'markdown' when the user wants to paste results into ChatGPT/Claude, use this for AI analysis, or says 'format for LLM'. The markdown format adds a markdown_preview field to every message record — a compact single-line summary ideal for LLM context windows. Use 'json' (default) for all other ...",
    ).optional(),
    proxyConfiguration: z.record(z.string(), z.any()).describe(
        "Optional. Leave empty: Telegram's public pages are read directly. Only add your own proxy if your account is refused.",
    ).optional(),
});
