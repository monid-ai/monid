import { defineResource, resourceUsage } from "@shared/core";
import { z } from "zod";

// A host-owned routing record. Releasing the binding never deletes customer data.
export default defineResource({
    slug: "workspace",
    meta: {
        displayName: "Frameflock workspace",
        summary: "Private workspace used for render orders.",
        description:
            "Isolates render orders and results for this workspace under a shared enterprise account.",
        docsUrl: "https://frameflock.com/docs/render",
    },
    data: z.strictObject({}),
    usage: resourceUsage.free(),
    lifecycle: {
        verify: async () => ({ active: true }),
        release: async () => ({ released: true }),
    },
});
