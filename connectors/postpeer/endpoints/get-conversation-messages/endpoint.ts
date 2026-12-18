import { tool } from "../../schema/tool.ts";
import { z } from "zod";
export default tool(
    "get_conversation_messages",
    "Load the message history for one conversation, most recent first. Use the conversation id returned by list_conversations. Paginate with the after cursor.",
    false,
    z.strictObject({
        platform: z.enum(["instagram", "twitter"]).describe(
            "Platform to operate on. Messaging supports Instagram and Twitter/X.",
        ),
        accountId: z.string().describe(
            "Integration ID of the connected account (from list_integrations).",
        ),
        conversationId: z.string().regex(/^(?!\.{1,2}$)[^\s\\\/?#%]+$/)
            .describe("Platform conversation ID to fetch messages from."),
        limit: z.number().int().min(1).max(100).describe(
            "Max messages to return (default 25).",
        ).optional(),
        after: z.string().describe(
            "Pagination cursor from a previous response.",
        ).optional(),
    }),
);
