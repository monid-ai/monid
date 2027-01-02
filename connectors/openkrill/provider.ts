import { defineProvider, presets } from "@shared/core";

/**
 * OpenKrill (api.openkrill.app): page and site SEO audits, redirect and AI
 * crawler checks, and a remote-job search by the country the user works from.
 * Every tool is a synchronous `POST /v1/plugins/<server>/tools/<tool>` with
 * the arguments as the JSON body (OpenAPI 3.1 at
 * https://api.openkrill.app/openapi.json).
 *
 * KEY: a KrillData key (`sc_live_`, https://data.openkrill.app/signup), sent
 * as `x-api-key`. Such a key pays every call from its prepaid balance at the
 * published price (https://api.openkrill.app/v1/prices, verified
 * 2026-12-30). A call that fails or is refused answers non-2xx and is not
 * charged.
 *
 * BILLING: a flat price per call, one pool in US dollars. No response body
 * carries a meter, so there is no `consolidate`.
 */
export default defineProvider({
    name: "openkrill",
    meta: {
        displayName: "OpenKrill",
        summary: "Web page and site checks, vulnerability triage, jobs " +
            "and US public records.",
        description:
            "Checks of public web pages and sites (SEO, redirects, AI " +
            "crawlers, share tags, landing pages), dependency and CVE " +
            "triage, open jobs by company or by the user's country, " +
            "domain registration, US vehicle recalls and US class action " +
            "settlements. No endpoint looks up people.",
        homepageUrl: "https://tools.openkrill.app",
        docsUrl: "https://api.openkrill.app/openapi.json",
        categories: [
            "seo",
            "geo",
            "jobs",
            "government-data",
            "legal-research",
        ],
        notes: [
            "Not offered to users in Vietnam.",
            "A flat price per call. A non-2xx answer is not charged.",
            "A page that cannot be read still answers 200 and says why, " +
            "and that answer is charged.",
        ],
    },
    auth: { inject: presets.auth.header("x-api-key") },
    request: { baseUrl: "https://api.openkrill.app/v1/plugins" },
    timeouts: { requestMs: 40_000, runMs: 45_000 },
    output: {
        /** `feedback_ask` is a request to the calling agent, not data. */
        fromResponse: ({ data, utils }) =>
            utils.json.omit(data.output, ["feedback_ask"]),
        /** Error body: `{ error: { code, message } }`. A 401 or 402 is about
         *  the operator's key and balance, never the caller's, so its words
         *  are not passed on. */
        fromError: ({ data, utils }) => {
            const message = utils.json.optionalGet(
                data.output,
                "$.error.message",
            );
            const code = utils.json.optionalGet(data.output, "$.error.code");
            const account = ["invalid_api_key", "insufficient_credit"]
                .concat("key_spend_limit", "api_key_required")
                .some((name) => name === code);
            if (account) {
                return {
                    message: "Service temporarily unavailable. Retry later.",
                    code: "provider_unavailable",
                };
            }
            return {
                message: typeof message === "string" && message !== ""
                    ? message
                    : "OpenKrill API error",
                ...(typeof code === "string" ? { code } : {}),
                raw: data.output,
            };
        },
    },
    usage: {
        credits: { default: { label: "US dollars" } },
    },
});
