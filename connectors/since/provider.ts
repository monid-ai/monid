import { defineProvider, presets, UsageModelKind } from "@shared/core";

/**
 * Since.dev (since.dev) — what changed after a model's training in the
 * packages, AI models, APIs and runtimes code depends on: breaking changes,
 * deprecations, model retirements on each platform that serves a model, and
 * runtime end-of-life dates, each with its source.
 *
 * The three endpoints here are Since.dev's public, free reads
 * (https://since.dev/docs: "Free and without a key"), so usage is a
 * provider-level FREE model: nothing bills on any plan, and there is no
 * vendor meter to consolidate. A key is accepted and ignored on these
 * routes; `presets.auth.bearer()` is declared because every Since.dev route
 * that is metered (`GET /v1/changes`, `POST /v1/check`) reads the same
 * `Authorization: Bearer <key>`, so a later paid endpoint adds no new auth.
 *
 * Errors are `{error, message}` envelopes (`invalid_input`, `not_listed`,
 * `calendar_unavailable`, ...), which `output.fromError` normalizes.
 */
export default defineProvider({
    name: "since",
    meta: {
        displayName: "Since.dev",
        summary: "What changed after a model's training: retirements, " +
            "end-of-life dates and breaking changes, free.",
        description: "Since.dev is the changelog of the internet: every " +
            "package in 18 registries, every AI model's retirement on each " +
            "platform that serves it, API changes and runtime end-of-life " +
            "dates, each with its source. These endpoints are free: the " +
            "retirement and end-of-life calendar, what has changed since a " +
            "model's training data ends, and a package's breaking changes " +
            "version by version.",
        homepageUrl: "https://since.dev",
        docsUrl: "https://since.dev/docs",
        categories: ["software-changes"],
    },
    auth: { inject: presets.auth.bearer() },
    request: { baseUrl: "https://api.since.dev/v1" },
    timeouts: { requestMs: 20_000, runMs: 30_000 },
    usage: {
        // FREE (designs D25/D27): Since.dev's calendar, since and package
        // reads are free and need no key. The model alone suffices: the
        // quantities fns are compiler-synthesized and there is no meter.
        model: { kind: UsageModelKind.FREE },
    },
    output: {
        /** Since.dev error envelopes: `{error: "<code>", message}`. */
        fromError: ({ data, utils }) => {
            const message = utils.json.optionalGet(data.output, "$.message");
            const code = utils.json.optionalGet(data.output, "$.error");
            const text = [message, code].find((v) =>
                typeof v === "string" && v !== ""
            );
            return {
                message: typeof text === "string" ? text : "Since.dev error",
                raw: data.output,
            };
        },
    },
});
