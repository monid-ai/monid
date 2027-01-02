import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zPinterestSearchPinsQueryParams } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Pinterest Search Pins",
        summary: "Search Pinterest pins and images by keyword.",
        description:
            "Search Pinterest pins and images by keyword, with each pin's images, title, description, link, reactions, pinner and board.",
        notes: [
            "Up to 25 pins per page. Pass `cursor` back until it is `null`.",
        ],
        docsUrl: "https://tapline.sh/docs/pinterest",
        categories: ["pinterest"],
    },
    endpoint: "/pinterest/search",
    request: { method: "GET", path: "/v2/pinterest/search" },
    input: { schema: { queryParams: zPinterestSearchPinsQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "pages with results",
            description:
                "one call whose response carried a non-empty result list",
            consumes: { credit: "default", amount: 1 },
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        evidence: ({ data }) => {
            const groups = ["pins", "stories", "guides"];
            const body = data.output;
            let hit = 0;
            if (
                typeof body === "object" && body !== null &&
                !Array.isArray(body)
            ) {
                for (const key of groups) {
                    const value = (body as Record<string, unknown>)[key];
                    if (Array.isArray(value) && value.length > 0) hit = 1;
                }
            }
            return { counts: { RESULT: hit } };
        },
    },
});
