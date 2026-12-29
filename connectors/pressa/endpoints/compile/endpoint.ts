import { defineEndpoint, type Json, UsageModelKind } from "@shared/core";
import { zPressaCompileBody } from "./schema/inputs.ts";

/**
 * `POST /compile`: LaTeX source to PDF.
 *
 * Pressa stops one engine run at 60 seconds. A request may also wait for a
 * worker, or run a second engine when the source needs xelatex, so it is
 * given longer: cutting it off would drop a PDF that Pressa finished.
 */
export default defineEndpoint({
    meta: {
        displayName: "Compile LaTeX to PDF",
        summary: "Turn LaTeX source into a publication-quality PDF.",
        description: "Compile a LaTeX document and get a link to the PDF. " +
            "Generates any document you can describe: reports, papers, " +
            "contracts, letters, math, tables, TikZ diagrams and " +
            "charts, with images sent along in the request. When the source " +
            "does not compile, the answer has the TeX log and, for most " +
            "errors, the cause and the fix (for example the missing " +
            "\\usepackage), so correct it and call again; failed attempts " +
            "are free. Takes LaTeX only: " +
            "convert HTML, Markdown or plain text to LaTeX first. For an " +
            "invoice, resume, cover letter, receipt, certificate or " +
            "purchase order, render a public template instead: it needs " +
            "only JSON data and no LaTeX.",
        docsUrl: "https://pressa.dev/docs/api",
        categories: ["document-generation"],
        notes: [
            "A document over 100 pages comes back as its first 100, with " +
            "`truncated` and `total_pages` set, and is billed as one " +
            "document.",
            "Read `missing_characters` when it is there: the PDF was made, " +
            "but its fonts lack those letters. `warning` says how to fix it.",
        ],
    },
    request: { method: "POST", path: "/compile" },
    input: { schema: { body: zPressaCompileBody } },
    timeouts: { requestMs: 90_000, runMs: 90_000 },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 1 },
            label: "PDF",
        },
    },
    output: {
        /** The allowlist of ../../provider.ts, for a finished PDF.
         *  `warning` is rebuilt, because Pressa's own mentions the plan. */
        fromResponse: ({ data, utils }) => {
            const $ = utils.json;
            const body = data.output;
            const kept: Record<string, Json> = {};
            for (
                const key of [
                    "job_id",
                    "pdf_url",
                    "expires_at",
                    "pages",
                    "total_pages",
                    "truncated",
                    "compilation_time_ms",
                    "assets_count",
                    "missing_characters",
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
            const cut = $.optionalGet(body, "$.truncated") === true
                ? [
                    `The document has ${$.num(body, "$.total_pages")} ` +
                    `pages; this PDF holds the first ${
                        $.num(body, "$.pages")
                    }.`,
                ]
                : [];
            const missing = $.optionalStr(body, "$.missing_characters.message");
            const warning = [...cut, ...(missing ? [missing] : [])].join(" ");
            return { ...kept, ...(warning ? { warning } : {}) };
        },
    },
});
