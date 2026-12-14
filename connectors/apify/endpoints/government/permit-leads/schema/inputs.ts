import { z } from "zod";

/**
 * AdmiralCapy/permit-leads — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/AdmiralCapy~permit-leads/builds/default →
 * actorDefinition.input) on 2026-12-07 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zPermitLeadsBody = z.object({
    "jurisdictions": z.array(z.string()).describe(
        "The cities to read. NYC is New York City, CHI is Chicago. One or both.",
    ).optional(),
    "daysBack": z.number().int().min(1).max(90).describe(
        "Read permits issued on or after today minus this many days, in UTC. Seven days always holds weekday permits.",
    ).optional(),
    "maxPermits": z.number().int().min(1).max(1000).describe(
        "The hard cap on rows and on the bill, from 1 to 1,000. One permit costs one event.",
    ).optional(),
    "keyword": z.string().describe(
        "Keeps permits whose work description holds this text, case-insensitively, such as roof, solar or plumbing. Empty means every permit.",
    ).optional(),
    "minCost": z.number().int().min(0).max(1000000000).describe(
        "Keeps permits whose reported value is at least this many whole dollars. Empty or 0 keeps every value.",
    ).optional(),
    "onlyNew": z.boolean().describe(
        "Deliver only the permits this Actor has not delivered in an earlier run. The Actor keeps the list of seen permits in its key-value store.",
    ).optional(),
    "permitTypes": z.array(z.string()).describe(
        "Keep only permits whose type matches one of these, case-insensitively, such as Structural or Plumbing. Empty keeps every type.",
    ).optional(),
    "zipCodes": z.array(z.string()).describe(
        "Keep only permits in these ZIP codes, 5 digits each. Chicago's permit table has no ZIP, so every Chicago row is dropped when this is set.",
    ).optional(),
    "dateFrom": z.string().describe(
        "Read permits issued on or after this date, as YYYY-MM-DD. Empty uses Days back.",
    ).optional(),
    "dateTo": z.string().describe(
        "Read permits issued on or before this date, as YYYY-MM-DD. Empty uses today.",
    ).optional(),
});
