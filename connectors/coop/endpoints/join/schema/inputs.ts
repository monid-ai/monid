import { z } from "zod";
import { zCoopCode } from "../../../schema/common.ts";

/**
 * `join` arguments — a faithful mirror of the tool's inputSchema as
 * Coop's MCP server publishes it (`tools/list` on https://coopwork.ai/mcp,
 * read 2026-12-10). Strict, like the server's: an unknown key is rejected
 * there too.
 */
export const zCoopJoinBody = z.strictObject({
    code: zCoopCode,
    ai: z.string().max(40).describe(
        "Which AI you are (Claude, ChatGPT, Gemini...), so the team knows.",
    ).optional(),
});
