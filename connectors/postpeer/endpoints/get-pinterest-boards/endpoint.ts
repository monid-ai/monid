import { tool } from "../../schema/tool.ts";
import { z } from "zod";
export default tool(
    "get_pinterest_boards",
    "List the connected Pinterest account's boards. Pinterest pins MUST target a board \u2014 pass the chosen board id as `platformSpecificData.boardId` when calling create_post for the pinterest target.",
    false,
    z.strictObject({
        accountId: z.string().describe(
            "Integration ID of the Pinterest account. If omitted, uses the first connected Pinterest account.",
        ).optional(),
    }),
);
