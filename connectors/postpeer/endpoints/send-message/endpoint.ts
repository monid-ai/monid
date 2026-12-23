import { tool } from "../../schema/tool.ts";
import { z } from "zod";
export default tool(
    "send_message",
    "Send a direct message on Instagram or Twitter/X. Instagram only allows sending within 24 hours of the user's last message (instagram_business_manage_messages permission); Twitter requires the dm.write scope and sends to the recipient's user id. Costs 1 credit.",
    true,
    z.strictObject({
        platform: z.enum(["instagram", "twitter"]).describe(
            "Platform to operate on. Messaging supports Instagram and Twitter/X.",
        ),
        accountId: z.string().describe(
            "Integration ID of the connected account (from list_integrations).",
        ),
        recipientId: z.string().describe(
            "Platform ID of the recipient (the other participant in the conversation).",
        ),
        text: z.string().min(1).describe("Message text to send."),
    }),
);
