import { defineProvider, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { workflowDescription } from "./description.ts";

export default defineProvider({
    name: "omakase-box",
    meta: {
        displayName: "Omakase Box",
        categories: ["jobs"],
        summary:
            "Post and solve GitHub bounties, get human payment setup links, and use GitHub comments to authorize payment.",
        description: workflowDescription,
        homepageUrl: "https://omakasebox.dev",
        docsUrl: "https://omakasebox.dev/agents/",
    },
    request: { baseUrl: "https://omakasebox.dev" },
    auth: {
        credentials: z.object({}),
        inject: ({ data }) => data.request,
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
