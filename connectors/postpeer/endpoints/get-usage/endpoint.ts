import { tool } from "../../schema/tool.ts";
import { z } from "zod";
export default tool(
    "get_usage",
    "Get credit usage and current balance for the project. Without filters, returns project-level totals plus a `balance` object showing monthly credits (limit, used, remaining, cycle start/end) and purchased one-time credits (total, used, remaining). Pass `profileId` to scope to a specific profile, or `integrationId` to scope to a specific connected account.",
    false,
    z.strictObject({
        profileId: z.string().regex(/^(?!\.{1,2}$)[^\s\\\/?#%]+$/).describe(
            "Scope results to a specific profile. Mutually exclusive with integrationId.",
        ).optional(),
        integrationId: z.string().regex(/^(?!\.{1,2}$)[^\s\\\/?#%]+$/).describe(
            "Scope results to a specific integration (connected social account). Mutually exclusive with profileId.",
        ).optional(),
        from: z.string().describe(
            "Inclusive start month in YYYY-MM format (e.g. '2026-01').",
        ).optional(),
        to: z.string().describe(
            "Inclusive end month in YYYY-MM format (e.g. '2026-07').",
        ).optional(),
    }),
);
