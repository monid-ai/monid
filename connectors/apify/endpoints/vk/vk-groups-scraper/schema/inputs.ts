import { z } from "zod";

/**
 * khadinakbar/vk-groups-scraper — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/khadinakbar~vk-groups-scraper/builds/default →
 * actorDefinition.input) on 2026-12-30 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zVkGroupsScraperBody = z.object({
    targets: z.array(z.string()).describe(
        "Use this when you already know the VK community URL, handle, or numeric group ID. Accepts 'vk', 'https://vk.com/vkvideo', 'vk.ru/vkmusic', 'club1', 'public1' or '-1'. Read from VK's official API: full row with member count, activity, links and contacts in seconds. Not for user profiles, member l...",
    ).optional(),
    searchQueries: z.array(z.string()).describe(
        "Use this when you want to discover VK communities by keyword, one phrase per line, for example 'gaming' or 'маркетинг'. Without a token, communities are found through public web search (often 20-40 per keyword), each is verified with VK, and only those mentioning the keyword are kept. With vkAcce...",
    ).optional(),
    maxGroups: z.number().int().min(1).max(1000).describe(
        "Use this to cap the total number of billable group records saved across targets and searches. Example: 50 returns at most 50 group rows. Defaults to 50 and is clamped to 1-1000 at runtime. Not a page count; each saved VK group is one billable event. Free Apify plan runs return up to 25 results pe...",
    ).optional(),
    maxGroupsPerSearch: z.number().int().min(1).max(250).describe(
        "Use this to limit how many communities each keyword can add before the Actor moves to the next search query. Example: 25 keeps broad terms from consuming the whole run. Defaults to 25 and is clamped to maxGroups and 250. Not used for direct targets. Without a VK token most keywords find 20-40 com...",
    ).optional(),
    groupType: z.enum(["any", "group", "page", "event"]).describe(
        "Use this to keep only one kind of VK community: 'group' (regular groups), 'page' (public pages, usually brands and media) or 'event'. Defaults to 'any'. Filtered-out communities are not saved and not billed.",
    ).optional(),
    sortBy: z.enum(["relevance", "members"]).describe(
        "Use 'members' to get the biggest communities first for each keyword, or 'relevance' (default) to keep the search order. Applied before maxGroupsPerSearch trims the list. Not used for direct targets.",
    ).optional(),
    includeAddresses: z.boolean().describe(
        "Use this when you need every physical address of a community, with coordinates and phone number, for example for shops or offices. Defaults to false. The main address is always included without this option. Adds a little run time for communities that list addresses, at no extra result fee.",
    ).optional(),
    vkAccessToken: z.string().describe(
        "Optional. Not needed for known communities. Paste your own VK user access token (from a VK app at dev.vk.com) only if you want keyword search through VK's own community search, which finds far more groups than the public index. The token is never written to the dataset, OUTPUT, RUN_SUMMARY or log...",
    ).optional(),
    includeRawData: z.boolean().describe(
        "Use this when you need the raw VK API group object for debugging or custom parsing. Defaults to false for smaller, cleaner exports. Not needed for spreadsheet exports or MCP clients.",
    ).optional(),
    proxyConfiguration: z.record(z.string(), z.any()).describe(
        "Optional backup network route. The Actor reaches VK's API through Apify's datacenter proxy first; if that fails it uses this proxy (default: Apify Residential in Russia). Leave as is unless you have a tested route.",
    ).optional(),
});
