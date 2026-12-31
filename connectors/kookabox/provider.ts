import {
    defineProvider,
    type Json,
    presets,
    UsageModelKind,
} from "@shared/core";

/**
 * KookaBox (https://kookabox.dev): Linux boxes for agents, over REST with a
 * Bearer API key.
 *
 * TENANCY. One KookaBox account serves every Monid workspace, so a box is a
 * `kookabox/box` resource and the ownership gate keeps a workspace to its own.
 * Whatever KookaBox keeps per account (the list of boxes, snapshots, domains,
 * the balance) is not offered here.
 *
 * BILLING. Calls are free. A box bills by the second while it runs, through
 * the resource's rate card. One credit is one Australian dollar, KookaBox's
 * own currency.
 *
 * ERRORS. The account's balance and limits are Monid's, not the caller's, so
 * `fromError` answers those refusals without the account's facts.
 */
export default defineProvider({
    name: "kookabox",
    meta: {
        displayName: "KookaBox",
        summary:
            "Linux boxes where an agent runs code, keeps files and shares a link to what it built.",
        description:
            "KookaBox gives an agent its own isolated Linux box. Install " +
            "packages, run commands and background programs, read and write " +
            "files, and open a web server in the box through an https link. " +
            "A box sleeps when nobody uses it, keeps its files, and wakes on " +
            "the next command. Billed by the second while it is awake.",
        homepageUrl: "https://kookabox.dev",
        docsUrl: "https://docs.kookabox.dev",
        categories: ["code-sandboxes"],
        notes: [
            "Boxes are OWNED RESOURCES: a box_id works only in the workspace " +
            "that created the box. A foreign or unknown id is a uniform 404.",
            "Delete a box when the job is done. A sleeping box keeps its " +
            "files until then.",
        ],
    },
    auth: { inject: presets.auth.bearer() },
    request: { baseUrl: "https://api.kookabox.dev" },
    timeouts: { requestMs: 60_000, runMs: 70_000 },
    usage: { model: { kind: UsageModelKind.FREE } },
    output: {
        fromError: ({ data, utils }) => {
            const $ = utils.json;
            const code = $.optionalStr(data.output, "$.error.code");
            const message = $.optionalStr(data.output, "$.error.message");
            // our refusals about the one account behind every workspace
            if (
                code === "unauthorized" || code === "top_up_required" ||
                code === "card_required"
            ) {
                return {
                    error: "provider_unavailable",
                    message: "KookaBox is temporarily unavailable. Try again " +
                        "later.",
                    retryable: true,
                } as Json;
            }
            if (code === "account_limit" || code === "machine_full") {
                return {
                    error: "at_capacity",
                    message:
                        "No room for another running box right now. Wait " +
                        "a minute and retry, and delete boxes you no longer " +
                        "need.",
                    retryable: true,
                } as Json;
            }
            if (code === "rate_limited") {
                return {
                    error: "rate_limited",
                    message: "Too many requests right now. Wait and retry.",
                    retryable: true,
                } as Json;
            }
            return {
                error: code ?? "provider_error",
                message: message ?? "KookaBox answered with an error.",
                raw: data.output,
            } as Json;
        },
    },
});
