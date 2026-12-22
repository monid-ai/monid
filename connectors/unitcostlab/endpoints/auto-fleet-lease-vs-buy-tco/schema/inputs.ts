import { z } from "zod";

export const body = z.strictObject({
    "vin": z.string().regex(new RegExp("^[A-HJ-NPR-Z0-9]{17}$", "u")).describe(
        '17-character US vehicle VIN for CARFAX payment/value and Edmunds pricing lookup (e.g. "5YJ3E1EA5PF512345").',
    ),
    "state_code": z.string().regex(new RegExp("^[A-Z]{2}$", "u")).describe(
        'Two-letter US state code for AAA live gasoline & EV public charging rates (e.g. "CA", "TX", "NY").',
    ),
    "zip": z.string().regex(new RegExp("^\\d{5}$", "u")).describe(
        '5-digit US ZIP code for Cars.com dealership comparable listings (e.g. "94107").',
    ),
    "make": z.string().min(2).max(40).describe(
        'Optional vehicle make slug for Cars.com comps (e.g. "tesla", "toyota", "ford").',
    ).optional(),
    "model": z.string().min(1).max(60).describe(
        'Optional vehicle model slug for Cars.com comps (e.g. "model-3", "camry", "f-150").',
    ).optional(),
    "powertrain": z.enum(["gas", "hybrid", "ev"]).optional().describe(
        'Vehicle powertrain type to select AAA state gas vs public EV kWh energy pricing (default "gas").',
    ),
    "annual_miles": z.number().int().min(3000).max(40000).optional().describe(
        "Expected annual mileage for 36-month fuel/charging cost projection (default 12000).",
    ),
    "monthly_lease_quote_usd": z.number().min(100).max(5000).describe(
        "Optional dealer monthly lease quote in USD (excluding down payment) to benchmark against buy-and-resell TCO.",
    ).optional(),
    "lease_due_at_signing_usd": z.number().min(0).max(30000).optional()
        .describe("Upfront cash due at lease signing in USD (default 3000)."),
});
