import { z } from "zod";

/**
 * `POST /events` — Rewuu's published request body
 * (https://rewuu.com/docs/api#events, read 2026-12-12). The event says
 * something happened; the named form's rules decide whether a conversation
 * starts, and the answer carries the link to send.
 *
 * An Idempotency-Key is required by the API. The endpoint sends the run's
 * own id as that key (see `schema/idempotent-start.ts`), so a retry of the
 * same run replays its recorded result instead of recording a second event.
 */

/** Letters, digits and . _ : / -, starting with a letter or digit. */
export const zEventType = z.string().regex(
    /^[A-Za-z0-9][A-Za-z0-9._:/-]{0,199}$/,
    "event type: letters, digits and . _ : / -, starting with a letter or " +
        "digit, up to 200 characters",
);

/** The facts the conversation is about: text, or one JSON object. */
export const zEventDetails = z.union([
    z.string().max(4000).describe(
        "The facts as text, up to 4,000 characters.",
    ),
    z.record(z.string(), z.any()).describe(
        "The facts as one JSON object, up to 8 KB. Send only what the " +
            "conversation is about; never names, contact details, health data " +
            "or payment data.",
    ),
]);

/** What the customer chose to give; kept out of AI requests. */
export const zEventCustomer = z.strictObject({
    reference: z.string().min(1).max(320).optional().describe(
        "Your own id for the customer.",
    ),
    email: z.string().min(1).max(320).optional().describe(
        "The customer's email, when a sending account needs it.",
    ),
    phone: z.string().min(1).max(320).optional().describe(
        "The customer's phone, when a sending account needs it.",
    ),
});

/** Your own ids, returned with the conversation. */
export const zEventReferences = z.record(
    z.string().min(1).max(40),
    z.string().max(200),
).meta({ maxProperties: 20 }).describe(
    "Up to 20 keys of up to 40 characters, each with a text value up to " +
        "200 characters.",
);

/** The published `POST /events` body. */
export const zSendEventBody = z.strictObject({
    form_id: z.uuid().describe(
        "The id of one of the business's published forms.",
    ),
    type: zEventType.describe("Your event type, e.g. `order.delivered`."),
    occurred_at: z.iso.datetime({ offset: true }).optional().describe(
        "When it happened.",
    ),
    details: zEventDetails,
    customer: zEventCustomer.optional(),
    references: zEventReferences.optional(),
});
