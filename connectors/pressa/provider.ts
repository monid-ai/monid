import { defineProvider, type Json, presets } from "@shared/core";

/**
 * Pressa: LaTeX and ready-made templates in, publication-quality PDF out.
 *
 * BILLING. One successful PDF is one document, whatever its length, and that
 * is the whole model: PER_CALL on the two endpoints that make a PDF, FREE on
 * the two that read the gallery. Pressa reports no receipt, so there is no
 * `consolidate`. A failed compile is a 422 and the engine settles it at
 * nothing, which is Pressa's own rule too (it takes no quota). The pool
 * counts DOCUMENTS, not money: the price of one is the broker card's job.
 *
 * MONID'S ACCOUNT STAYS PRIVATE. Every caller shares Monid's one Pressa
 * account, so what a response says about that account (plan, quota, upgrade
 * links, and `studio_url`, an editor session inside it) is not the buyer's.
 * Both output hooks therefore keep an ALLOWLIST of keys rather than
 * dropping known ones: a field Pressa adds later stays out until it is
 * listed here. Sentences are Pressa's own, except the known ones that speak
 * of a plan or a key, which are restated.
 */
export default defineProvider({
    name: "pressa",
    meta: {
        displayName: "Pressa",
        summary: "Generate PDFs from LaTeX or from ready-made templates.",
        description: "Document generation for agents. Compile LaTeX source " +
            "into a publication-quality PDF, or fill a ready-made template " +
            "(invoice, resume, cover letter, report, certificate, receipt, " +
            "purchase order and more) with JSON data and get the finished " +
            "document. A document that does not compile comes back with the " +
            "TeX log and, for most errors, the cause and the fix, so an " +
            "agent can correct the source and try again.",
        homepageUrl: "https://pressa.dev",
        docsUrl: "https://pressa.dev/docs/api",
        categories: ["document-generation"],
        notes: [
            "The PDF comes as `pdf_url`, a signed link that needs no " +
            "credentials and works for 24 hours. Download the file, or hand " +
            "the link over right away.",
            "Only a finished PDF is billed. A compile that fails, data that " +
            "does not match a template, and reading the gallery are free.",
        ],
    },
    auth: { inject: presets.auth.header("X-API-Key") },
    request: { baseUrl: "https://api.pressa.dev/api/v1" },
    timeouts: { requestMs: 30_000, runMs: 30_000 },
    usage: { credits: { default: { label: "Pressa documents" } } },
    output: {
        /**
         * The error digest: `{error, message}` plus the fields that help fix
         * the request. A limit is restated from its numbers, because
         * Pressa's own sentence names the plan of Monid's account. The two
         * refusals that are about that account and not the request (its key,
         * its monthly capacity) become neutral slugs.
         */
        fromError: ({ data, utils }): Json => {
            const $ = utils.json;
            const body = data.output;
            if (
                body === null || typeof body !== "object" ||
                Array.isArray(body)
            ) {
                return {
                    error: "provider_error",
                    message: "Pressa did not answer with JSON.",
                };
            }
            const slug = $.optionalStr(body, "$.error") ?? "provider_error";
            if (slug === "unauthorized") {
                return {
                    error: "provider_unavailable",
                    message: "Pressa is temporarily unavailable through " +
                        "this gateway. Try again later.",
                    retryable: true,
                };
            }
            if (slug === "rate_limit") {
                // One slug, two causes: the per-minute throttle carries
                // `retry_after`, the used-up monthly capacity does not.
                const wait = $.optionalNum(body, "$.retry_after");
                return wait === undefined
                    ? {
                        error: "capacity_exhausted",
                        message: "Pressa's capacity for this gateway is " +
                            "used up for now. Try again later.",
                        retryable: false,
                    }
                    : {
                        error: "rate_limit",
                        message: "Too many requests right now. Retry in " +
                            `${wait} seconds.`,
                        retryable: true,
                        retry_after: wait,
                    };
            }
            // Two of Pressa's fixes end in advice for callers without a key
            // or a plan; the key here has both.
            const forThisKey = (text: string): string =>
                text.replace(" (API key required)", "").replace(
                    / Without an API key, use xelatex: [^.]*\./,
                    "",
                );
            const kept: Record<string, Json> = {};
            for (
                const key of [
                    "line",
                    "retryable",
                    "retry_after_seconds",
                    "diagnosis",
                    "agent_hint",
                    "log",
                    "requirements",
                    "example_template",
                    "missing_fields",
                    "type_errors",
                    "colors",
                    "requested",
                    "allowed",
                    "filename",
                    "detail",
                    "size_bytes",
                    "total_bytes",
                    "count",
                    "pages",
                    "limit",
                    "timeout_seconds",
                    "font_substitutions",
                    "redefined_commands",
                    "leading_text",
                    "script_support",
                    "compiler_change",
                ]
            ) {
                const value = $.optionalGet(body, `$.${key}`);
                if (value !== undefined) kept[key] = value;
            }
            const fix = $.optionalStr(body, "$.diagnosis.suggested_fix");
            if (fix !== undefined) {
                kept.diagnosis = $.merge(kept.diagnosis, {
                    suggested_fix: forThisKey(fix),
                });
            }
            const hint = $.optionalStr(body, "$.agent_hint");
            if (hint !== undefined) kept.agent_hint = forThisKey(hint);
            const message = $.optionalStr(body, "$.message");
            // what Pressa adds when a font it lacks used up the time
            const fontHint = message?.split("for a longer timeout.")[1] ?? "";
            const limit = $.optionalNum(body, "$.limit");
            const upTo = limit === undefined ? "" : ` The limit is ${limit}`;
            const restated: Record<string, string> = {
                latex_too_large: "The LaTeX source is too large." +
                    (upTo && `${upTo} bytes.`),
                pdf_too_large: "The finished PDF is too large." +
                    (upTo && `${upTo} bytes.`),
                page_limit_exceeded: "The document has too many pages." +
                    (upTo && `${upTo}.`),
                assets_too_large: "The images are too large together." +
                    (upTo && `${upTo} bytes.`),
                too_many_assets: "The request has too many images." +
                    (upTo && `${upTo}.`),
                assets_not_allowed: "Images are not available right now. " +
                    "Remove `assets`, or draw with TikZ.",
                compiler_not_available: "This compiler is not available. " +
                    "Use one of `allowed`.",
                compilation_timeout: "The document took too long to " +
                    `compile. Simplify it, or split it in two.${fontHint}`,
                preview_in_progress: "Another large document is being " +
                    "compiled. Retry this one shortly.",
                preview_unavailable: "Large documents are not available " +
                    "right now. Retry in a minute.",
                not_found: "No public template has this slug. List the " +
                    "templates to find one.",
            };
            return {
                error: slug,
                message: restated[slug] ?? message ??
                    "Pressa could not process the request.",
                ...kept,
            };
        },
    },
});
