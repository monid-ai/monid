import { tool } from "../../schema/tool.ts";
import { z } from "zod";
export default tool(
    "test_notification",
    "Send a test payload to a webhook URL or email recipients without saving a subscription. Use this before create_notification to validate the destination.",
    true,
    z.strictObject({
        channel: z.enum(["webhook", "email"]).describe(
            "Delivery channel for the notification",
        ),
        profileId: z.string().regex(/^(?!\.{1,2}$)[^\s\\\/?#%]+$/).nullable()
            .optional(),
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
