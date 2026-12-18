import { defineEndpoint } from "@shared/core";
import { zSincePackagePathParams } from "./schema/inputs.ts";

/**
 * `GET /v1/packages/{ecosystem}/{name}` — one package's breaking changes,
 * version by version. Free and without a key.
 */
export default defineEndpoint({
    meta: {
        displayName: "Since.dev Package Breaking Changes",
        summary: "Every version of a package with breaking changes, what " +
            "each removed or changed, with sources, free.",
        description: "One package's breaking changes: every version that " +
            "has any (up to 120), the first changes of each with removals " +
            "and renames first, each with its source, the totals, the " +
            "newest release, and the runtimes its releases say it needs. " +
            "Use before upgrading a dependency across a major version. " +
            "Covers packages with at least three recorded breaking API " +
            "changes; others answer 404 not_listed.",
        docsUrl: "https://since.dev/docs",
        categories: ["software-changes"],
    },
    endpoint: "/packages/{ecosystem}/{name}",
    request: { method: "GET", path: "/packages/{ecosystem}/{name}" },
    input: { schema: { pathParams: zSincePackagePathParams } },
});
