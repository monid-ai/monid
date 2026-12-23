import { defineEndpoint } from "@shared/core";
import { zSinceCalendarQueryParams } from "./schema/inputs.ts";

/**
 * `GET /v1/calendar` — the retirement and end-of-life calendar. Free and
 * without a key; usage falls back to the provider's FREE model.
 */
export default defineEndpoint({
    meta: {
        displayName: "Since.dev Retirement Calendar",
        summary: "AI model retirements and end-of-life dates, with the " +
            "replacement and source, free.",
        description: "The deprecation, retirement and end-of-life dates " +
            "providers published for AI models, APIs and runtimes, soonest " +
            "first. Each entry has the model id or release, the platform " +
            "it applies to (a model retires on different dates on its " +
            "maker's API, Azure, Bedrock and Vertex), the date and whether " +
            "it is firm, the days left, the replacement, and the source " +
            "with a quote. Filter with 'kind' (model, api, runtime), " +
            "'provider' (openai, anthropic, nodejs), 'within' (90d for the " +
            "next 90 days), or 'from'/'until'; page with 'cursor' (the " +
            "previous answer's nextCursor). Use before writing a model id " +
            "or a runtime version into code.",
        docsUrl: "https://since.dev/docs",
        categories: ["software-changes"],
    },
    request: { method: "GET", path: "/calendar" },
    input: { schema: { queryParams: zSinceCalendarQueryParams } },
});
