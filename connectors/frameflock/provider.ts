import { defineProvider, presets } from "@shared/core";
export default defineProvider({
    name: "frameflock",
    meta: {
        displayName: "Frameflock",
        summary: "Render Blender projects and Blender Python to MP4.",
        description:
            "Render a packed Cycles scene or build one from a Blender Python script, with a hard credit limit.",
        categories: ["video-generation"],
        homepageUrl: "https://frameflock.com",
        docsUrl: "https://frameflock.com/docs",
    },
    auth: { inject: presets.auth.bearer() },
    request: { baseUrl: "https://api.frameflock.com" },
    timeouts: { requestMs: 180000, runMs: 14400000, pollMs: 15000 },
    usage: { credits: { default: { label: "Frameflock credits" } } },
});
