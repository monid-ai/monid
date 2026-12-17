import { z } from "zod";
import { defineEndpoint } from "@shared/core";
import { zNoQuery } from "../../schema/common.ts";
import { zSendEventBody } from "../../schema/events.ts";
import { startWithIdempotencyKey } from "../../schema/idempotent-start.ts";

/** POST /events — tell Rewuu something happened; form rules decide. */
export default defineEndpoint({
    meta: {
        displayName: "Send Event",
        summary: "Send an event that can start a conversation and " +
            "return its link.",
        description: "Tell Rewuu that something happened, such as " +
            "`order.delivered` or `visit.completed`. The named form's rules " +
            "decide whether a conversation starts. When one does, the " +
            "answer carries the link to send the customer and when it " +
            "expires; when none starts it answers `started: false`, with " +
            "`repeat: true` when repeat protection held it. Needs a " +
            "full-access key (`events:write`).",
        docsUrl: "https://rewuu.com/docs/api#events",
        categories: ["customer-feedback"],
        notes: [
            "A run sends a UUID derived from its own identity as " +
            "`Idempotency-Key`, as Rewuu " +
            "requires, so a retry of the same run replays its recorded " +
            "result instead of recording a second event.",
            "Send only what the conversation is about in `details`; put " +
            "contact details only in `customer`, where they stay out of AI " +
            "requests.",
            "The link expires after 14 days or on the form's end date, " +
            "whichever comes first; check `expires_at` before sending it.",
            "A paused, not-yet-open or ended form answers 409 " +
            "`form_closed`; an event check that needs AI counts toward the " +
            "plan's allowance.",
        ],
    },
    endpoint: "/events",
    request: { method: "POST", path: "/events" },
    input: {
        schema: {
            body: zSendEventBody,
            queryParams: zNoQuery,
        },
    },
    lifecycle: { start: startWithIdempotencyKey },
});
