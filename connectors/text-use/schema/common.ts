import { z } from "zod";

/** The approved access to one person's WhatsApp (from /connect-status). */
export const zLinkId = z.string().regex(/^tu_link_[A-Za-z0-9_-]{32}$/)
    .describe(
        "The link_id from /connect-status: one person's approved WhatsApp " +
            "access. Only the workspace that connected it can use it.",
    );
export const zChatId = z.string().min(1).max(64).describe(
    "A chat id (chat_…) from /chats, /updates or /contacts.",
);
export const zMessageId = z.string().min(1).max(64).describe(
    "A message id (msg_…) from /messages, /search or /updates.",
);
export const zCursor = z.string().min(1).max(200).describe(
    "The cursor from a previous page of results.",
);
export const zLimit = z.number().int().min(1).max(100).describe(
    "How many results to return (1-100).",
);
export const zIsoTime = z.string().max(40).regex(
    /^\d{4}-\d\d-\d\d(T[\d:.]+(Z|[+-]\d\d:\d\d))?$/,
).describe("An ISO 8601 date or time, e.g. 2026-12-01T00:00:00Z.");
