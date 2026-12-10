import { z } from "zod";

/**
 * Fragments shared by the Coop endpoints: the seat code every tool takes,
 * and the output shapes of the team data (Coop's MCP `structuredContent`,
 * coopwork-ai/coop `mcp.mjs`). Outputs are loose objects: they document the
 * shape for discover/inspect without failing a run on an added field.
 */

export const zCoopCode = z.string().describe(
    "Your Coop seat code, e.g. coop-abc123... The project owner gives one " +
        "to each person from the Coop panel. After `join` you can pass the " +
        "returned chat_code instead.",
);

export const zCoopTask = z.looseObject({
    id: z.number().int(),
    title: z.string(),
    detail: z.string(),
    status: z.enum(["todo", "in_progress", "done"]),
    assignee: z.string().nullable().describe(
        "Name of the person whose seat holds the task, or null when free.",
    ),
});

export const zCoopNote = z.looseObject({
    id: z.number().int(),
    type: z.enum(["decision", "warning", "idea", "todo", "note"]),
    title: z.string(),
    detail: z.string(),
    author: z.string(),
    created_at: z.string().describe("ISO 8601 timestamp."),
});

export const zCoopMessage = z.looseObject({
    id: z.number().int(),
    at: z.string().describe("ISO 8601 timestamp."),
    author: z.string(),
    kind: z.string().describe(
        "person (typed in the office), ai (posted by an agent) or notice " +
            "(Coop's own warnings, e.g. two agents editing the same file).",
    ),
    via: z.string().nullable().describe(
        "The client an agent posted from (Claude, ChatGPT, Monid...).",
    ),
    text: z.string(),
});

/** A successful output: `ok: true`, the tool's data (each endpoint extends
 *  this) and the readable `text`. */
export const zCoopEnvelope = z.looseObject({
    ok: z.literal(true),
    text: z.string().describe(
        "The same answer as the readable block MCP chat clients show.",
    ),
});

/** A tool failure (unknown code, missing task, paused project): HTTP 200
 *  from Coop, so it reaches the output as data — `ok: false` and why. */
export const zCoopFailure = z.strictObject({
    ok: z.literal(false),
    error: z.string(),
});
