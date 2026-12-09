import { z } from "zod";

export const queryParams = z.object({
    domain: z.string().optional(),
    vendor: z.string().optional(),
    change_type: z.enum([
        "added",
        "removed",
        "ad_channel_launched",
        "ad_channel_paused",
        "trust_center_launched",
        "pricing_motion_changed",
        "ai_bot_policy_changed",
        "hiring_trigger_started",
    ]).optional(),
    since_days: z.number().int().min(1).max(365).optional(),
    limit: z.number().int().min(1).max(500).optional(),
}).strict();
