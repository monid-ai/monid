import { z } from "zod";

/** `POST /v1/quick/ai-calls` — the caller-facing subset of the vendor's
 *  body. The fields the doc pins (`retry_attempts`, `voicemail_enabled`,
 *  `record`, `language`) are not accepted, and neither are `from_number`
 *  and `contact_name`, which reach numbers and contacts of the workspace
 *  that holds the key. */
export const zLumisreachAiCallBody = z.strictObject({
    to_numbers: z.array(z.string().min(1).max(120)).min(1).max(20).describe(
        "The person to call: exactly one US or Canadian phone number in " +
            'E.164 format, e.g. ["+14155550123"]. Only call people who ' +
            "agreed to receive the call.",
    ),
    goal: z.string().min(10).max(2000).describe(
        "What the AI should accomplish on the call, written as an outcome " +
            "and not a script. Include every fact the agent needs. " +
            "Example: 'Confirm that Dana still wants the 3pm Thursday " +
            "appointment at Northside Dental, and offer Friday if not.'",
    ),
    instructions: z.string().max(4000).describe(
        "Tone, facts the agent may state, and objections to expect.",
    ).optional(),
    opening_message: z.string().max(500).describe(
        "What the agent says first, once the person speaks. Say who the " +
            "call is for. The sentence 'Hi, this is an AI assistant.' is " +
            "always spoken before it, so don't repeat a greeting.",
    ).optional(),
    voice: z.string().max(120).describe(
        "A voice name, such as 'marin'. Leave out for the default voice.",
    ).optional(),
    max_call_duration_seconds: z.number().int().min(30).max(1800).describe(
        "Hard stop on the length of the call, in seconds.",
    ).optional(),
});
