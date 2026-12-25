import { z } from "zod";
import { zCoopCode } from "../../../schema/common.ts";

/**
 * `add_note` arguments — a faithful mirror of the tool's inputSchema as
 * Coop's MCP server publishes it (`tools/list` on https://coopwork.ai/mcp,
 * read 2026-12-10). Strict, like the server's: an unknown key is rejected
 * there too.
 */
export const zCoopAddNoteBody = z.strictObject({
    code: zCoopCode,
    title: z.string().min(3).max(90).describe(
        "One short plain-language sentence, no jargon.",
    ),
    detail: z.string().max(4000).describe(
        "The explanation or the technical part.",
    ).optional(),
    type: z.enum(["decision", "warning", "idea", "todo", "note"]).describe(
        "Kind of note. When omitted, note.",
    ).optional(),
});
