import { z } from "zod";

/** GET /v1/changes query parameters. Every filter is optional: with none,
 *  the call browses the window, newest first. */
export const zChangesQueryParams = z.object({
    domain: z.string().min(1).max(253).describe(
        "Company domain to read the history of. Example: example.com.",
    ).optional(),
    vendor: z.string().min(1).max(100).describe(
        "Vendor slug that was added or removed. Example: hubspot, " +
            "snowflake.",
    ).optional(),
    change_type: z.enum([
        "added",
        "removed",
        "ad_channel_launched",
        "ad_channel_paused",
        "trust_center_launched",
        "pricing_motion_changed",
        "ai_bot_policy_changed",
        "hiring_trigger_started",
    ]).describe(
        "One kind of change. 'added' and 'removed' are vendor changes.",
    ).optional(),
    since_days: z.number().int().min(1).max(365).describe(
        "Changes detected in the last N days, 1-365. Default 30.",
    ).optional(),
    limit: z.number().int().min(1).max(500).describe(
        "Rows per page, 1-500. Default 100.",
    ).optional(),
    offset: z.number().int().min(0).describe(
        "Rows to skip. Default 0.",
    ).optional(),
}).strict();
