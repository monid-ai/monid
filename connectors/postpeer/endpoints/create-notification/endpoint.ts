import { tool } from "../../schema/tool.ts";
import { z } from "zod";
export default tool(
    "create_notification",
    "Create a notification subscription. PostPeer delivers signed webhooks or emails when post lifecycle events fire (e.g. publish_succeeded, publish_failed). Set onlyScheduledPosts=true to filter out immediate publishes.",
    true,
    z.strictObject({
        channel: z.enum(["webhook", "email"]).describe(
            "Delivery channel for the notification",
        ),
        profileId: z.string().regex(/^(?!\.{1,2}$)[^\s\\\/?#%]+$/).describe(
            "Scope events to a single profile. Null = all profiles.",
        ).nullable().optional(),
        eventTypes: z.array(z.string()).min(1).describe(
            "Events to subscribe to, e.g. ['publish_succeeded', 'publish_failed']",
        ),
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
