import { z } from "zod";
import { conversationFields } from "../../../schema/common.ts";

// Mirror of web_search tools/list (2026-12-28), no authored defaults.
export const zSearchBody = z.strictObject({
    objective: z.string().describe(
        "Focused natural-language search objective.",
    ),
    search_queries: z.array(z.string()).describe(
        "Concise keyword queries, 3–6 words each; at least one, preferably " +
            "2–3. site: takes a bare domain (site:example.com), never a URL " +
            "path. No quoted phrases.",
    ),
    ...conversationFields,
});
