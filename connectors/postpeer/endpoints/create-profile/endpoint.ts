import { tool } from "../../schema/tool.ts";
import { z } from "zod";
export default tool(
    "create_profile",
    "Create a profile \u2014 a logical grouping of social integrations for one of your end-users. Pass the returned profile.id as `profileId` when starting a connect flow to bind the resulting integration to this profile.",
    true,
    z.strictObject({
        name: z.string().describe("Display name (e.g. the end-user's name)"),
        externalId: z.string().describe(
            "Optional ID from your own system to correlate this profile back to a user record.",
        ).optional(),
        metadata: z.record(z.string(), z.unknown()).describe(
            "Optional arbitrary metadata (key/value).",
        ).optional(),
    }),
);
