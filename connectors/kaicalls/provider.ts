import { defineProvider, presets } from "@shared/core";

/**
 * KaiCalls (kaicalls.com) — phone calls as a tool. An agent gives Kai a
 * business's phone number and a question; Kai places the call from a
 * KaiCalls line, talks to whoever picks up, and returns what they said.
 * Reference: https://www.kaicalls.com/docs/api
 *
 * POOLED ACCOUNT: every run shares the operator's one KaiCalls workspace.
 * Only `/call-business` is exposed. The vendor's list and read routes would
 * show one caller's calls to another, so they are not in this connector,
 * and the output is an allowlist without workspace ids.
 *
 * RATE (https://www.kaicalls.com/docs/api, checked 2026-12-30): $0.22 a
 * minute, billed by the second. A call nobody answers is free.
 */
export default defineProvider({
    name: "kaicalls",
    meta: {
        displayName: "KaiCalls",
        summary:
            "Have Kai phone a business, ask your question, and bring back the answer.",
        description: "KaiCalls places real phone calls for agents. Give it a " +
            "US or Canadian business number and a question. Kai calls, talks " +
            "to whoever picks up, and returns what they said. There is no " +
            "phone number to buy and no voice agent to set up first.",
        homepageUrl: "https://www.kaicalls.com",
        docsUrl: "https://www.kaicalls.com/docs/api",
        categories: ["agentic-phone"],
    },
    auth: { inject: presets.auth.bearer() },
    request: { baseUrl: "https://www.kaicalls.com" },
    usage: { credits: { default: { label: "US dollars" } } },
});
