import { defineProvider } from "@shared/core";

export default defineProvider({
    name: "parallel",
    meta: {
        displayName: "Parallel",
        summary:
            "Free web search and page extraction through the Parallel MCP server.",
        description:
            "Anonymous web search in Fast mode and focused page excerpts " +
            "through the Parallel MCP server. No Parallel account or API key required.",
        homepageUrl: "https://parallel.ai",
        docsUrl: "https://docs.parallel.ai/integrations/mcp/quickstart",
        categories: ["web-search"],
    },
    timeouts: { requestMs: 30_000, runMs: 120_000 },
});
