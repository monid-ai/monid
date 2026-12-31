import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zPersonProfileBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Person Profile",
        summary:
            "Professional profile of a person from a LinkedIn URL, work email or phone.",
        description:
            "Person research. Look up one person by LinkedIn profile URL, email, phone or person id and get their professional profile: name, title, employer and background. Returns no email addresses or phone numbers. Returns an error, unbilled, when nothing is found.",
        docsUrl: "https://pullinsights.dev/docs/insights/",
        categories: ["people-enrichment"],
        notes: [
            "Provide exactly one of linkedin_url, email, person_id or phone.",
        ],
    },
    endpoint: "/person/profile",
    request: { method: "POST", path: "/v1/jobs" },
    input: {
        schema: { body: zPersonProfileBody },
        // 1 vendor credit(s) at $0.10; `max_credits` refuses a
        // silent price rise
        toRequest: ({ data }) => ({
            body: {
                type: "person_profile",
                params: data.input.body ?? {},
                max_credits: 1,
            },
        }),
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 0.1 },
        },
    },
});
