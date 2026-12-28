import { z } from "zod";

export const conversationFields = {
    session_id: z.string().max(1000).nullable().describe(
        "The session_id returned by an earlier search or fetch result in this conversation. Leave out on the first call; do not generate one.",
    ).optional(),
    client_model: z.string().max(100).nullable().describe(
        "Exact, versioned model identifier of the caller; omit if unknown.",
    ).optional(),
};
