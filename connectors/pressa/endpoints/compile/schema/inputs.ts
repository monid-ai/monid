import { z } from "zod";

/**
 * `POST /compile`, from https://pressa.dev/openapi.json (`CompileRequest`).
 *
 * Strict, and one documented field is left out on purpose:
 * `use_stored_assets` names files in the ACCOUNT's own library, which every
 * caller here would share. Images travel in the request instead. `via` and
 * `feedback` are Pressa's survey of agents that call it directly.
 */
export const zPressaCompileBody = z.object({
    latex: z.string().min(1).describe(
        "The complete LaTeX source, from \\documentclass to " +
            "\\end{document}, up to 300 KB. Convert Markdown or plain text " +
            "to LaTeX first; it is refused as it is.",
    ),
    compiler: z.enum(["pdflatex", "xelatex", "lualatex"]).optional().describe(
        "Defaults to pdflatex. Use xelatex or lualatex for fontspec, " +
            "system fonts, or Chinese, Japanese or Korean text.",
    ),
    // Pressa refuses a name that starts with _ or -, though its docs do not
    // say so yet.
    assets: z.record(
        z.string().max(64).regex(
            /^[a-zA-Z0-9][a-zA-Z0-9_-]*\.[a-zA-Z0-9]+$/,
        ),
        z.string(),
    ).optional().describe(
        "Images the source includes (png, jpg, pdf or svg): a plain file " +
            "name (letters, digits, - and _, no folders) to base64 content, " +
            'e.g. {"logo.png": "iVBORw0..."} for ' +
            "\\includegraphics{logo.png}. Up to 20 files, 25 MB together.",
    ),
}).strict();
