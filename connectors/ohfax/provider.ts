import { defineProvider, presets } from "@shared/core";

/**
 * Oh Fax (ohfax.com): faxes a PDF to a US or Canadian number.
 *
 * Rate card (https://ohfax.com/pricing, read 2026-12-24): $2.00 per
 * delivered fax of up to 100 pages. The pool is US dollars. A fax that is
 * not delivered is refunded to the account, so it settles as an error.
 */
export default defineProvider({
    name: "ohfax",
    meta: {
        displayName: "Oh Fax",
        summary: "Send a PDF to any fax number in the US or Canada.",
        description: "Faxes a PDF of up to 100 pages to a US or Canadian " +
            "number for a flat $2.00, charged only if the fax is " +
            "delivered. Receiving faxes is not offered.",
        homepageUrl: "https://ohfax.com",
        docsUrl: "https://ohfax.com/docs/api",
        categories: ["fax"],
        notes: [
            "The document must be a PDF of up to 100 pages and 25 MB.",
            "Oh Fax deletes the PDF about 24 hours after the fax finishes.",
            "Unsolicited advertising and bulk faxing are not allowed.",
        ],
    },
    auth: { inject: presets.auth.bearer() },
    request: { baseUrl: "https://app.ohfax.com" },
    timeouts: { requestMs: 60_000, runMs: 60_000 },
    usage: { credits: { default: { label: "US dollars" } } },
    output: {
        /** Oh Fax answers `{error: {code, message}}`. A 401 or 402 is about
         *  the shared account (a 402 carries its balance), so the caller
         *  gets a neutral error instead. */
        fromError: ({ data, utils }) => {
            const code = utils.json.optionalGet(data.output, "$.error.code");
            const message = utils.json.optionalGet(
                data.output,
                "$.error.message",
            );
            if (code === "unauthorized" || code === "insufficient_credit") {
                return {
                    code: "provider_unavailable",
                    message: "Oh Fax is unavailable. Try again later.",
                };
            }
            return {
                code: typeof code === "string" ? code : "provider_error",
                message: typeof message === "string"
                    ? message
                    : "Oh Fax returned an error.",
            };
        },
    },
});
