import { z } from "zod";

/**
 * The filter set GET /v1/discover and GET /v1/discover/count share
 * (the API's own query parameters, 2026-12-15). The API refuses an
 * unknown parameter with a 422 rather than ignoring it, and `.strict()`
 * refuses it before the wire.
 *
 * Boolean filters are three-valued on the API side: true matches
 * companies where the signal was observed, false matches companies where
 * it was observed absent, and a company whose signal has not been read
 * matches neither. The endpoint notes say so once.
 */
const zSlug = z.string().min(1).max(100);
const zScore = z.number().int().min(0).max(100);

export const discoveryFilters = z.object({
    // Technology
    vendor: zSlug.describe(
        "Vendor slug the company uses. Example: hubspot, snowflake, " +
            "anthropic.",
    ).optional(),
    uses_ai: z.boolean().describe("Uses at least one AI vendor.").optional(),
    min_evidence: z.enum(["observed", "disclosed", "inferred", "mentioned"])
        .describe(
            "Weakest evidence that counts for the vendor and uses_ai " +
                "filters, strongest first: observed, disclosed, " +
                "inferred, mentioned. Default mentioned. Use inferred " +
                "or stronger to claim active use.",
        ).optional(),
    site_builder: zSlug.describe(
        "Website builder or CMS. Example: wordpress, wix, squarespace, " +
            "webflow, shopify. 'none' matches sites read with no " +
            "builder found.",
    ).optional(),
    has_marketing_automation: z.boolean().describe(
        "Uses a marketing automation or visitor identification tool.",
    ).optional(),
    has_gtm_container: z.boolean().describe(
        "Uses Google Tag Manager.",
    ).optional(),

    // Advertising
    has_paid_ads: z.boolean().describe(
        "Any advertising tag on the site.",
    ).optional(),
    has_meta_ads: z.boolean().describe("Meta advertising tag.").optional(),
    has_linkedin_ads: z.boolean().describe(
        "LinkedIn advertising tag.",
    ).optional(),
    has_google_ads: z.boolean().describe(
        "Google advertising tag.",
    ).optional(),

    // Local-business adoption
    has_online_booking: z.boolean().describe(
        "Has online appointment booking or scheduling.",
    ).optional(),
    has_live_chat: z.boolean().describe("Has a live chat widget.").optional(),
    has_ai_chatbot: z.boolean().describe(
        "Has an AI chat assistant.",
    ).optional(),

    // Hiring
    ats_platform: zSlug.describe(
        "Applicant tracking system behind the job board. Example: " +
            "greenhouse, ashby, lever. 'none' matches companies read " +
            "with no job board found.",
    ).optional(),
    ats_verification: z.enum([
        "ownership",
        "link",
        "dns",
        "postings_domain",
        "board_link",
        "postings_mention",
        "name_match",
    ]).describe(
        "How the job board was tied to the company. 'ownership' " +
            "matches any confirmed tie; 'name_match' matches boards " +
            "matched by company name only, which may belong to another " +
            "company.",
    ).optional(),
    min_open_roles: z.number().int().min(0).describe(
        "Minimum open roles on the job board.",
    ).optional(),
    hiring_ai_ml: z.boolean().describe(
        "Hiring AI or machine learning engineers.",
    ).optional(),
    hiring_gtm_engineering: z.boolean().describe(
        "Hiring GTM engineering or revenue operations.",
    ).optional(),
    hiring_sales_leadership: z.boolean().describe(
        "Hiring sales leadership (VP Sales, CRO, Head of Growth).",
    ).optional(),
    hiring_sales_reps: z.boolean().describe(
        "Hiring front-line sales reps (SDR, BDR, AE).",
    ).optional(),
    hiring_security_compliance: z.boolean().describe(
        "Hiring security or compliance roles.",
    ).optional(),

    // Pricing and trust
    sales_motion: z.enum([
        "plg",
        "hybrid_plg_enterprise",
        "sales_led",
        "unknown",
    ]).describe("Pricing motion read from the public pricing page.")
        .optional(),
    has_enterprise_tier: z.boolean().describe(
        "Pricing page has an enterprise tier.",
    ).optional(),
    gates_sso_on_enterprise: z.boolean().describe(
        "Pricing page puts SSO on the enterprise tier.",
    ).optional(),
    has_trust_center: z.boolean().describe(
        "Has a public trust center.",
    ).optional(),
    has_status_page: z.boolean().describe(
        "Has a public status page.",
    ).optional(),
    status_page_provider: zSlug.describe(
        "Status page provider. Example: Statuspage.io, BetterStack, " +
            "Instatus.",
    ).optional(),
    has_changelog: z.boolean().describe(
        "Has a public changelog or release notes.",
    ).optional(),
    shipping_velocity: z.enum(["active", "moderate", "stagnant", "unknown"])
        .describe("Observed product shipping cadence.").optional(),

    // AI-search readiness
    has_llms_txt: z.boolean().describe("Publishes /llms.txt.").optional(),
    blocks_ai_crawlers: z.boolean().describe(
        "Blocks at least one AI crawler.",
    ).optional(),
    blocks_ai_search_bots: z.boolean().describe(
        "Blocks AI search and citation bots, so AI answers cannot cite " +
            "the site.",
    ).optional(),
    cloudflare_ai_crawl_control: z.boolean().describe(
        "Blocks AI crawlers through a managed CDN control.",
    ).optional(),
    x_robots_tag_noai: z.boolean().describe(
        "Sends a no-AI directive in its response headers.",
    ).optional(),
    is_js_only_spa: z.boolean().describe(
        "Homepage has almost no text before scripts run.",
    ).optional(),
    agent_ready: z.boolean().describe(
        "Publishes an agent manifest or an MCP endpoint.",
    ).optional(),
    min_aeo_score: zScore.describe(
        "Minimum AI-search readiness score, 0-100.",
    ).optional(),
    max_aeo_score: zScore.describe(
        "Maximum AI-search readiness score, 0-100.",
    ).optional(),

    // Distribution
    min_distribution_gap: zScore.describe(
        "Minimum distribution-gap score, 0-100. Higher means a bigger " +
            "go-to-market gap.",
    ).optional(),
    has_comparison_pages: z.boolean().describe(
        "Has comparison, vs or alternatives pages.",
    ).optional(),
    max_sitemap_urls: z.number().int().min(0).describe(
        "Maximum pages in the sitemap. Example: 25 for a thin site.",
    ).optional(),
    pitch_angle: zSlug.describe(
        "Ready-made outreach angle slug. Example: " +
            "paid_ads_blocks_ai_search_bots.",
    ).optional(),

    // Cohort
    industry: zSlug.describe(
        "Industry keyword. Example: fintech, healthcare.",
    ).optional(),
    yc_batch: zSlug.describe(
        "Y Combinator batch. Example: Winter 2027.",
    ).optional(),
    source_corpus: zSlug.describe(
        "Where the company entered the index. Example: yc, cncf.",
    ).optional(),
    qualified_b2b_only: z.boolean().describe(
        "Only companies from curated B2B software directories or with " +
            "B2B pricing or trust signals.",
    ).optional(),
    min_b2b_saas_confidence: zScore.describe(
        "Minimum B2B software confidence score, 0-100.",
    ).optional(),
}).strict();
