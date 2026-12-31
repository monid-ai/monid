import { defineEndpoint, type Json, UsageModelKind } from "@shared/core";
import { zTemplateSlugPathParams } from "../../schema/common.ts";
import { zPressaRenderBody } from "./schema/inputs.ts";

/**
 * `POST /public_templates/{slug}/render`: JSON data to a finished document.
 *
 * Pressa fills the template and then runs exactly the compile call, so the
 * timeouts, the billing and the output hook are `#compile`'s; the hook is
 * the same source and interns to one fnTable entry (asserted in
 * ../../provider.test.ts). Data that does not fit the schema is a 422 before
 * anything is compiled.
 */
export default defineEndpoint({
    meta: {
        displayName: "Fill a Document Template",
        summary: "Make an invoice, resume, letter, report or certificate " +
            "PDF from JSON data.",
        description: "Fill a ready-made, professionally designed template " +
            "with JSON data and get a link to the finished PDF. No LaTeX " +
            "and no layout work. Documents: invoice, resume, academic CV, " +
            "cover letter, monthly report, certificate, cash receipt, " +
            "purchase order, packing slip and delivery note, each in " +
            "several designs and colours. Totals and tax on invoices are " +
            "calculated from the line items. Read the template first " +
            "(free) for its schema and a complete example; every design of " +
            "one document takes the same data. For any other document, or " +
            "a layout of your own, compile LaTeX instead.",
        docsUrl: "https://pressa.dev/templates",
        categories: ["document-generation"],
        notes: [
            "Every field in the schema's `required` list must be sent. For " +
            "one that does not apply send an empty string or list, and never " +
            "invent a value. A missing or mistyped field is named in " +
            "`missing_fields` or `type_errors`, free of charge.",
        ],
    },
    request: { method: "POST", path: "/public_templates/{slug}/render" },
    input: {
        schema: {
            pathParams: zTemplateSlugPathParams,
            body: zPressaRenderBody,
        },
    },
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
