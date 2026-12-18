import { defineProvider, presets } from "@shared/core";

/**
 * Postware (postware.ai) — the business database for AI agents. A gateway
 * holds ONE account key (it starts with `pwg_`), creates one private workspace
 * for each buyer, and sends that buyer's calls to the workspace's own path,
 * `/w/{workspace}/v1/...`. Every endpoint is one synchronous JSON call against
 * `https://api.postware.ai`, auth `Authorization: Bearer <key>`.
 *
 * Rates are the published gateway terms (https://postware.ai/docs/gateways,
 * read 2026-12-02): $0.001 for each successful call, nothing for a call that
 * fails (any 4xx or 5xx), and a workspace check is neither billed nor
 * counted. The first 500 calls a month in each workspace are free upstream;
 * the connector does not model that allowance, so it states the list price
 * of a call and never less. The pool is US dollars.
 */
export default defineProvider({
    name: "postware",
    meta: {
        displayName: "Postware",
        summary: "The business database for AI agents. Data models for " +
            "every use case (CRM, support, billing) and the skills to use " +
            "them.",
        description:
            "The business database for AI agents. Data models for every use case (CRM, support, billing) and the skills to use them. Replace legacy SaaS and let your agents run the company, without seat fees or daily caps.",
        homepageUrl: "https://postware.ai",
        categories: ["database"],
        docsUrl: "https://postware.ai/docs/gateways",
        notes: [
            "Each buyer gets a private workspace. Create it once with " +
            "postware#platform/agent/workspaces, store the returned " +
            "`slug` against the buyer, and pass it as the `workspace` path " +
            "parameter of every data call. Check Workspace is the one " +
            "exception: it takes the same value as `slug`.",
            "A workspace comes with every model: people, organizations, " +
            "deals, invoices, subscriptions, tickets and the rest. Read " +
            "the list with postware#w/{workspace}/v1/schema and one " +
            "model's fields with postware#w/{workspace}/v1/schema/{model} " +
            "before writing.",
            "A call that fails (any 4xx or 5xx) is free. A 429 carries a " +
            "Retry-After header: wait that long. A 403 with code " +
            "`plan_limit` means the account reached its monthly spend " +
            "cap, storage or egress.",
        ],
    },
    auth: { inject: presets.auth.bearer() },
    request: { baseUrl: "https://api.postware.ai" },
    timeouts: { requestMs: 30_000, runMs: 30_000 },
    usage: {
        credits: { default: { label: "US dollars" } },
    },
    output: {
        /** Postware's error envelope is `{error: {code, message, details}}`
         *  for every non-2xx; digest it to {message, error_code, raw}. */
        fromError: ({ data, utils }) => {
            const message = utils.json.optionalGet(
                data.output,
                "$.error.message",
            );
            const code = utils.json.optionalGet(data.output, "$.error.code");
            return {
                message: typeof message === "string" && message !== ""
                    ? message
                    : "Postware API error",
                ...(typeof code === "string" ? { error_code: code } : {}),
                raw: data.output,
            };
        },
    },
});
