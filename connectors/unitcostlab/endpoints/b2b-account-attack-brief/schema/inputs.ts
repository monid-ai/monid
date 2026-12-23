import { z } from "zod";

export const zBody = z.strictObject({
    "domain": z.string().min(3).max(180).describe(
        'Target B2B enterprise account website domain (e.g. "datadoghq.com" or "cloudflare.com").',
    ),
    "company_name": z.string().min(2).max(120).describe(
        "Optional display or legal name of the target account (defaults to domain label).",
    ).optional(),
    "product_pitch_category": z.string().min(2).max(80).describe(
        'Optional solution category you are pitching (e.g. "observability", "CRM", "payments") to tailor displacement hooks.',
    ).optional(),
    "active_rfp_notice": z.string().min(5).max(200).describe(
        "Optional verified active RFP or public procurement notice for this account, which overrides low-priority momentum baselines.",
    ).optional(),
});
