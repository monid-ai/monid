import { tool } from "../../schema/tool.ts";
import { z } from "zod";
export default tool(
    "list_conversations",
    "List direct message conversations for a connected Instagram Business account or Twitter/X account. Each conversation includes its participants and the most recent message. Instagram requires the instagram_business_manage_messages permission; Twitter requires the dm.read scope. Paginate with the after cursor.",
    false,
    z.strictObject({
        platform: z.enum(["instagram", "twitter"]).describe(
            "Platform to operate on. Messaging supports Instagram and Twitter/X.",
        ),
        accountId: z.string().describe(
            "Integration ID of the connected account (from list_integrations).",
        ),
        limit: z.number().int().min(1).max(100).describe(
            "Max conversations to return (default 20).",
        ).optional(),
        after: z.string().describe(
            "Pagination cursor from a previous response.",
        ).optional(),
    }),
);
