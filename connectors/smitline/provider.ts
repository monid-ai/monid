import { defineProvider, presets } from "@shared/core";

/**
 * Smitline (smitline.com) - an AI assistant that joins a video meeting for
 * someone, listens, speaks when it is asked, and reports back.
 *
 * Bearer-key REST on `https://app.smitline.com/v1`. The key names ONE
 * Smitline account, pooled for every Monid workspace (saperly's posture), so
 * this connector keeps workspaces apart:
 *   - only the run's own call is ever read, by the id its start returned. No
 *     endpoint exposes the account's call list, contacts or profile;
 *   - each brief carries a `task.id` made from the run id. Smitline answers a
 *     repeated identical brief with the call already under way, which is what
 *     a retried start needs; the run id keeps two workspaces' briefs from ever
 *     being identical;
 *   - outputs are an ALLOWLIST (`fromResponse`): the account's balance, its
 *     charge, dashboard links and call ids stay inside.
 *
 * RATE CARD (Smitline's price on Monid, 2027-01-01): $0.15 per minute while Smitline is
 * in the meeting, charged by the second ($0.0025). Waiting to be let in is
 * free, and so is a meeting it never gets into.
 */
export default defineProvider({
    name: "smitline",
    meta: {
        displayName: "Smitline",
        summary: "An AI assistant that joins Zoom, Microsoft Teams and " +
            "Google Meet meetings, speaks for you, and reports back.",
        description: "Smitline gives an agent a seat in a meeting. Send it " +
            "to a Zoom, Microsoft Teams or Google Meet link with a short " +
            "brief: who it is there for, what to achieve, what to ask, and " +
            "what it may not share. It talks with the people there in a " +
            "natural voice, and returns the outcome, decisions, action " +
            "items and the full transcript.",
        homepageUrl: "https://smitline.com",
        docsUrl: "https://smitline.com/docs/meetings",
        categories: ["meetings"],
        notes: [
            "Smitline joins as a visible participant named Smitline AI and " +
            "says it is an AI assistant. Send it only to meetings the person " +
            "was invited to and may bring an assistant to, and tell the host.",
            "Meeting audio is not recorded. Smitline transcribes the meeting " +
            "to report back.",
            "A problem with the provider's own Smitline account, or no free " +
            "seat, answers 503 `provider_unavailable`: retry in a few " +
            "minutes. Nothing is billed.",
        ],
    },
    auth: { inject: presets.auth.bearer() },
    request: { baseUrl: "https://app.smitline.com/v1" },
    usage: { credits: { default: { label: "US dollars" } } },
    output: {
        /** Smitline's error envelope `{error: {code, message}}` ->
         *  `{message, error_code}`. Nothing else in it is relayed: its details
         *  name the account's balance, its links or another run's call. */
        fromError: ({ data, utils }) => {
            const message = utils.json.optionalStr(
                data.output,
                "$.error.message",
            );
            const code = utils.json.optionalStr(data.output, "$.error.code");
            return {
                message: message !== undefined && message !== ""
                    ? message
                    : "Smitline API error",
                ...(code !== undefined ? { error_code: code } : {}),
            };
        },
    },
});
