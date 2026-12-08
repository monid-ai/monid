import { z } from "zod";
import {
    zCountryCode,
    zHttpUrl,
    zSourceBiases,
} from "../../../schema/common.ts";

// Vendor mirror: https://docs.valyu.ai/api-reference/endpoint/deepresearch-create
// OpenAPI v2.3.0 (verified 2026-12-08). Defaults are left to Valyu.
const zDeepResearchMode = z.enum([
    "instant",
    "fast",
    "standard",
    "heavy",
    "max",
]).describe(
    "Research mode controlling depth and base price: instant ($0.05), fast ($0.15625), standard ($0.625, default), heavy ($3.125), max ($15.625).",
);

const zDeepResearchToolConfig = z.union([
    z.boolean(),
    z.strictObject({
        enabled: z.boolean().describe("Enable or disable the tool.").optional(),
        max_calls: z.number().int().min(1)
            .describe("Max invocations per task (capped at system default).")
            .optional(),
    }),
]);

const zDeepResearchSearchConfig = z.strictObject({
    search_type: z.enum(["all", "web", "proprietary"])
        .describe("Controls which data sources are searched.")
        .optional(),
    included_sources: z.array(z.string()).max(20)
        .describe(
            "Sources to include (datasets, domains, presets, or collection:NAME). Max 20.",
        )
        .optional(),
    excluded_sources: z.array(z.string()).max(20)
        .describe("Sources to exclude. Max 20.")
        .optional(),
    source_biases: zSourceBiases.optional(),
    country_code: zCountryCode.optional(),
    start_date: z.iso.date()
        .describe("Filter results from this YYYY-MM-DD date.")
        .optional(),
    end_date: z.iso.date()
        .describe("Filter results until this YYYY-MM-DD date.")
        .optional(),
    historical_cache: z.boolean()
        .describe(
            "With end_date, pins the run to that date for backtests (dates before 2026 return 400).",
        )
        .optional(),
    historical_cache_strict: z.enum(["off", "prefer", "only"])
        .describe(
            "Snapshot policy for backtest runs: prefer (default), only, or off.",
        )
        .optional(),
    reference_date: z.union([
        z.iso.date(),
        z.iso.datetime({ offset: true }),
    ]).describe(
        "Pins the run to this date for backtests (YYYY-MM-DD or ISO-8601 datetime; takes precedence over end_date).",
    ).optional(),
}).describe("Search configuration applied across every search in the task.");

const zFileAttachment = z.strictObject({
    data: z.string().min(1)
        .describe("File content as a data:<mediaType>;base64,... URL."),
    filename: z.string().min(1).describe("Original filename."),
    mediaType: z.string().min(1).describe("MIME type of the file."),
    context: z.string().max(50_000)
        .describe(
            "Optional guidance about the file (max 50,000 chars per file, 100,000 combined).",
        )
        .optional(),
});

const zMcpServerConfig = z.strictObject({
    url: zHttpUrl.describe("HTTP/HTTPS URL of the MCP server."),
    name: z.string().min(1).describe("Display name for the MCP server.")
        .optional(),
    tool_prefix: z.string().min(1)
        .describe("Prefix for tool names; defaults to server hostname.")
        .optional(),
    auth: z.strictObject({
        type: z.enum(["bearer", "header", "none"])
            .describe("Authentication type.")
            .optional(),
        token: z.string().min(1)
            .describe("Bearer token when type is bearer.")
            .optional(),
        headers: z.record(z.string(), z.string())
            .describe("Custom headers when type is header.")
            .optional(),
    }).describe("Authentication configuration.").optional(),
    allowed_tools: z.array(z.string().min(1))
        .describe("Whitelist of tool names to expose.")
        .optional(),
});

const zDeliverableItem = z.union([
    z.string().min(1).max(500)
        .describe("Natural-language description or format shorthand."),
    z.strictObject({
        type: z.enum(["csv", "xlsx", "pptx", "docx", "pdf", "json", "html"])
            .describe("Deliverable file format."),
        description: z.string().min(1).max(500)
            .describe("Description of what the deliverable should contain."),
        columns: z.array(z.string().min(1))
            .describe("Suggested column names for tabular deliverables.")
            .optional(),
        schema: z.record(z.string(), z.json())
            .describe(
                "JSON Schema for json deliverables (max 20,000 chars, internal $ref only, RE2 patterns).",
            )
            .optional(),
    }),
]);

const zCoverArt = z.strictObject({
    kind: z.enum(["image", "pattern"])
        .describe("image (photo/illustration) or pattern (brand graphic).")
        .optional(),
    data: z.string().min(1).max(6_000_000)
        .describe("PNG or JPEG as data URL or plain base64 (max 2 MB decoded).")
        .optional(),
    url: z.intersection(zHttpUrl, z.string().max(2048))
        .describe("Public HTTPS URL of a PNG or JPEG image.")
        .optional(),
    filename: z.string().max(255).describe("Optional file name.").optional(),
    mediaType: z.string().max(100)
        .describe("Optional MIME type (image/png or image/jpeg).")
        .optional(),
}).describe(
    "Cover art for PDF report, PDF deliverable, and PPTX title slide; send exactly one of data or url.",
);

export const zValyuDeepResearchCreateBody = z.strictObject({
    query: z.string().min(1).max(25_000)
        .describe(
            "Research query or brief (max 25,000 chars). Mutually exclusive with workflow_id.",
        )
        .optional(),
    input: z.string().min(1).max(25_000)
        .describe("Deprecated by Valyu; use query instead.")
        .optional(),
    workflow_id: z.string().min(1)
        .describe(
            "Beta: workflow slug to run instead of a freeform query. Mutually exclusive with query/research_strategy/report_format.",
        )
        .optional(),
    workflow_params: z.record(
        z.string(),
        z.union([z.string(), z.number(), z.boolean()]),
    ).describe(
        "Beta: template variable values keyed by variable key. Required when workflow_id is set.",
    ).optional(),
    workflow_version: z.number().int().min(1)
        .describe("Beta: pin the run to a specific immutable workflow version.")
        .optional(),
    mode: zDeepResearchMode.optional(),
    model: z.enum(["fast", "standard", "heavy", "max"])
        .describe("Deprecated by Valyu; use mode instead.")
        .optional(),
    strategy: z.string()
        .describe("Deprecated by Valyu; use research_strategy instead.")
        .optional(),
    research_strategy: z.string().max(15_000)
        .describe(
            "Natural-language strategy guiding search and methodology. Combined with report_format max 15,000 chars.",
        )
        .optional(),
    report_format: z.string().max(15_000)
        .describe(
            "Natural-language instructions for report structure, style, and length. Combined with research_strategy max 15,000 chars.",
        )
        .optional(),
    search: zDeepResearchSearchConfig.optional(),
    urls: z.array(zHttpUrl).max(50)
        .describe(
            "URLs to include in research context (max 50; first 10 free, then $0.05 / 8 credits each).",
        )
        .optional(),
    files: z.array(zFileAttachment).max(10)
        .describe(
            "Attached documents to analyze (max 10; scanned-page OCR bills $0.015 / 2.4 credits per page).",
        )
        .optional(),
    output_formats: z.array(
        z.union([
            z.enum(["markdown", "pdf", "toon"]),
            z.record(z.string(), z.json()),
        ]),
    ).describe(
        "Output formats: markdown (default), pdf, toon (requires JSON Schema), or a single JSON Schema object.",
    ).optional(),
    metadata: z.record(
        z.string(),
        z.union([z.string(), z.number(), z.boolean()]),
    ).describe("Arbitrary key-value metadata attached to the task.")
        .optional(),
    mcp_servers: z.array(zMcpServerConfig).max(5)
        .describe("MCP servers providing additional tools during research.")
        .optional(),
    code_execution: z.boolean()
        .describe("Deprecated by Valyu; use tools.code_execution instead.")
        .optional(),
    tools: z.strictObject({
        x_search: z.boolean()
            .describe(
                "X search ($0.20 / 32 credits per call returning posts for entitled orgs; send false to disable).",
            )
            .optional(),
        code_execution: zDeepResearchToolConfig
            .describe(
                "Sandboxed Python execution ($0.10 / 16 credits per run; default max_calls 10; required for xlsx/pptx/docx).",
            )
            .optional(),
        screenshots: zDeepResearchToolConfig
            .describe(
                "Web page screenshot capture ($0.05 / 8 credits per capture; default max_calls 15).",
            )
            .optional(),
        browser_use: zDeepResearchToolConfig
            .describe(
                "Autonomous browser sessions ($0.30 / 48 credits per session; default max_calls 5).",
            )
            .optional(),
        charts: zDeepResearchToolConfig
            .describe("Report chart generation (free, unlimited).")
            .optional(),
    }).describe("Optional tools the research agent may invoke.").optional(),
    previous_reports: z.array(z.string().min(1)).max(3)
        .describe("DeepResearch task IDs to include as prior context (max 3).")
        .optional(),
    webhook_url: z.url()
        .describe("HTTPS webhook URL notified on task completion or failure.")
        .optional(),
    alert_email: z.union([
        z.email(),
        z.strictObject({
            email: z.email()
                .describe("Organization member email to notify on completion."),
            custom_url: zHttpUrl
                .describe(
                    "Custom link template containing {id} replaced with the task ID.",
                )
                .optional(),
        }),
    ]).describe("Completion email notification.").optional(),
    brand_collection_id: z.string().min(1)
        .describe(
            "Brand kit ID for PDF and deliverables, or 'none' for no branding.",
        )
        .optional(),
    cover_art: zCoverArt.optional(),
    deliverables: z.array(zDeliverableItem).max(10)
        .describe(
            "Generated files (max 10; unavailable in instant mode): xlsx/pptx/docx $0.34375 each, html $0.625 each, first csv/json free then $0.09375 each, pdf free.",
        )
        .optional(),
    hitl: z.strictObject({
        planning_questions: z.boolean()
            .describe("Pause before research to ask clarifying questions.")
            .optional(),
        plan_review: z.boolean()
            .describe("Pause after planning to review the research plan.")
            .optional(),
        source_review: z.boolean()
            .describe("Pause after research to filter sources by domain.")
            .optional(),
        outline_review: z.boolean()
            .describe("Pause after source review to review the outline.")
            .optional(),
    }).describe("Human-in-the-loop checkpoints.").optional(),
    share_with: z.array(z.string().min(1)).max(100)
        .describe(
            "Email addresses or @company.com domains allowed to open the private report (max 100).",
        )
        .optional(),
    share_notify: z.boolean()
        .describe("Email each person in share_with a link to the report.")
        .optional(),
});
