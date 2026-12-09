import { z } from "zod";

/**
 * AdmiralCapy/pdf-tables — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/AdmiralCapy~pdf-tables/builds/default →
 * actorDefinition.input) on 2026-12-05 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zPdfTablesBody = z.object({
    "pdfUrls": z.array(z.string()).describe(
        "Direct links to PDF files, one per line. A link must open the PDF itself, not a viewer page. Up to 200 links.",
    ).optional(),
    "pdfFile": z.string().describe(
        "Upload one PDF instead of pasting links. It is read together with the links and the other uploads.",
    ).optional(),
    "pdfFiles": z.array(z.string()).describe(
        "Upload one or several PDF files. They are read together with the links and the single file. Up to 50 files.",
    ).optional(),
    "pageRanges": z.string().describe(
        "Read only these pages, such as `1-3,5`. Empty reads from page 1 up to Pages per PDF. A page past the end is ignored and reported.",
    ).optional(),
    "pdfPassword": z.string().describe(
        "The password of a protected PDF. It is used to open the file and is never stored. One password covers every file in the run.",
    ).optional(),
    "numbersAsNumbers": z.boolean().describe(
        "Return table values and document values as numbers when they are plain numbers, so `1,240.00` becomes `1240`. A code such as `007` stays text.",
    ).optional(),
    "fields": z.array(z.object({
        "name": z.string().describe(
            "The key this value gets under document, such as invoiceNumber.",
        ).optional(),
        "labels": z.array(z.string()).describe(
            "The words printed before the value, such as Invoice No. Any one of them matches.",
        ).optional(),
        "pattern": z.string().describe(
            "An optional regular expression whose first group is the value. Used instead of the labels when set.",
        ).optional(),
    })).describe(
        'Values to pull from the document, as [{ "name": "invoiceNumber", "labels": ["Invoice No", "Invoice number"], "pattern": "" }]. The label is the text printed before the value; pattern is an optional regular expression whose first group is the value.',
    ).optional(),
    "columns": z.array(z.object({
        "name": z.string().describe(
            "The key this column gets in every row, such as unitPrice.",
        ).optional(),
        "headers": z.array(z.string()).describe(
            "The header texts this column may be printed under, such as Unit price or Price.",
        ).optional(),
    })).describe(
        'The table columns to return and the names to give them, as [{ "name": "unitPrice", "headers": ["Unit price", "Price"] }]. Leave empty to keep every detected column.',
    ).optional(),
    "maxPages": z.number().int().min(1).max(1000).describe(
        "Pages read from each PDF. A longer file is read up to this page and reported.",
    ).optional(),
    "maxRowsPerTable": z.number().int().min(1).max(10000).describe(
        "Rows kept per table. A longer table is cut at this row and reported.",
    ).optional(),
    "maxFileSizeMb": z.number().int().min(1).max(100).describe(
        "A larger file is reported as too large and not charged.",
    ).optional(),
});
