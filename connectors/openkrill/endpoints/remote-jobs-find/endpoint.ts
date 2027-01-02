import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Remote Jobs by Country",
        summary: "Find remote jobs that hire from a given country.",
        description:
            "Searches remote job posts and marks each as open (the post " +
            "includes the country) or unclear (the post names no limit), " +
            "quoting the words that decided it, with a link to apply. The " +
            "index is rebuilt once a day. It returns job posts only, " +
            "never people.",
        docsUrl: "https://api.openkrill.app/openapi.json",
        categories: ["jobs"],
    },
    endpoint: "/jobs/remote",
    request: { method: "POST", path: "/remote-jobs/tools/find_remote_jobs" },
    input: { schema: { body: zBody } },
    lifecycle: {
        /** A country that names Vietnam is refused before the call. It is
         *  done here because a schema refusal can only quote a pattern.
         *  Accents, case, spacing and punctuation are dropped; then VN, VNM
         *  or any name holding "vietnam" (Socialist Republic of Viet Nam)
         *  is refused. */
        start: async ({ data, utils }) => {
            const country = data.input.body.country.normalize("NFKD")
                .toLowerCase().replace(/[^a-z]/g, "").replace(/^the(?=v)/, "");
            if (
                country === "vn" || country === "vnm" ||
                country.includes("vietnam")
            ) {
                return {
                    kind: "COMPLETED",
                    httpStatus: 400,
                    output: {
                        error: {
                            code: "region_not_served",
                            message: "Not offered to users in Vietnam.",
                        },
                    },
                };
            }
            const response = await utils.request();
            return {
                kind: "COMPLETED",
                httpStatus: response.status,
                output: response.body,
            };
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 0.00015 },
        },
    },
    output: {
        /** The text quoted around a keyword is cut from the employer's post
         *  and can carry a contact address, so it is not passed on. */
        fromResponse: ({ data, utils }) =>
            utils.json.omit(data.output, ["feedback_ask", "text"]),
    },
});
