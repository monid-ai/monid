import { tool } from "../../schema/tool.ts";
import { z } from "zod";
export default tool(
    "update_notification",
    "Update a notification subscription (channel is immutable \u2014 delete and recreate to switch channel).",
    true,
    z.strictObject({
        notificationId: z.string().regex(/^(?!\.{1,2}$)[^\s\\\/?#%]+$/),
        profileId: z.string().regex(/^(?!\.{1,2}$)[^\s\\\/?#%]+$/).nullable()
            .optional(),
        eventTypes: z.array(z.string()).min(1).optional(),
        onlyScheduledPosts: z.boolean().optional(),
        enabled: z.boolean().optional(),
        webhook: z.strictObject({
            url: z.string().url().describe(
                "HTTPS endpoint that receives signed JSON payloads",
            ),
        }).optional(),
        email: z.strictObject({
            recipients: z.array(z.string().email()).min(1).max(10),
        }).optional(),
    }),
);
