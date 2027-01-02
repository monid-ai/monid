import { z } from "zod";

/**
 * Fragments shared by two or more passportarchitect endpoints. The field
 * ids are the vendor's own (https://api.passportarchitect.com/v1/openapi.json);
 * the bounds are those of the marketplace key (see `provider.ts`). `fields` and
 * `countries` are comma-separated strings on the vendor's wire, so they stay
 * strings here and the pattern carries the list and the count.
 */

/** The 54 published data fields. The vendor's `/v1/matrix/schema` defines each. */
const FIELDS = [
    "income_tax_top_pct",
    "income_tax_bands",
    "tax_residence_basis",
    "tax_trigger_days",
    "special_tax_regime",
    "social_security_employee_pct",
    "capital_gains_tax_pct",
    "dividend_tax_pct",
    "crypto_gains_tax",
    "wealth_tax",
    "inheritance_tax",
    "exit_tax",
    "corporate_tax_pct",
    "vat_standard_pct",
    "vat_threshold_nonresident",
    "ip_box",
    "social_security_employer_pct",
    "minimum_wage_monthly",
    "statutory_annual_leave_days",
    "thirteenth_month_salary",
    "foreign_property_ownership",
    "property_transfer_tax_pct",
    "annual_property_tax",
    "golden_visa",
    "special_programmes",
    "digital_nomad_visa",
    "retirement_visa",
    "permanent_residence_years",
    "residency_in_country",
    "citizenship_years",
    "dual_citizenship",
    "citizenship_language_requirement",
    "citizenship_by_investment",
    "birthright_citizenship",
    "us_visa_free_days",
    "us_tax_treaty",
    "us_totalization_agreement",
    "fatca_iga",
    "crs_participation",
    "us_license_conversion",
    "pet_rabies_titre_required",
    "pet_quarantine_days",
    "capital_and_second_city",
    "bloc",
    "currency",
    "currency_peg",
    "official_languages",
    "time_zones",
    "calling_code",
    "driving_side",
    "emergency_number",
    "population_midyear",
    "land_area_km2",
    "same_sex_marriage",
] as const;

/** The fields that hold one number and are comparable between countries. */
export const RANKABLE = [
    "income_tax_top_pct",
    "tax_trigger_days",
    "social_security_employee_pct",
    "capital_gains_tax_pct",
    "dividend_tax_pct",
    "corporate_tax_pct",
    "vat_standard_pct",
    "social_security_employer_pct",
    "statutory_annual_leave_days",
    "property_transfer_tax_pct",
    "permanent_residence_years",
    "citizenship_years",
    "us_visa_free_days",
    "pet_quarantine_days",
    "population_midyear",
    "land_area_km2",
] as const;

const FIELD = `(?:${FIELDS.join("|")})`;

export const zFields = z.string()
    .regex(new RegExp(`^${FIELD}(?:,${FIELD}){0,4}$`))
    .describe(
        "One to five field ids, comma separated, each once. The common " +
            "ones: income_tax_top_pct, capital_gains_tax_pct, " +
            "dividend_tax_pct, corporate_tax_pct, vat_standard_pct, " +
            "tax_residence_basis (how foreign income is taxed), " +
            "tax_trigger_days, wealth_tax, inheritance_tax, " +
            "crypto_gains_tax, citizenship_years, dual_citizenship " +
            "(answered for a US citizen), permanent_residence_years, " +
            "golden_visa, digital_nomad_visa, retirement_visa, " +
            "us_visa_free_days (US passport holders), us_tax_treaty, " +
            "minimum_wage_monthly, currency, official_languages. All 54, " +
            "with definitions, are free at passportarchitect#v1/matrix/schema.",
    );

export const zCountry = z.string()
    .regex(/^[A-Za-z]{2}$/)
    .describe("ISO 3166-1 alpha-2 country code, such as PT.");

/** The vendor refuses any parameter on these routes; so does this. */
export const zNoQuery = z.object({}).strict();

export const zCountries = z.string()
    .regex(/^[A-Za-z]{2}(?:,[A-Za-z]{2}){1,9}$/)
    .describe(
        "Two to ten ISO 3166-1 alpha-2 codes, comma separated, such as PT,ES,AE.",
    );

export const zListLimit = z.number().int().min(1).max(66).default(20)
    .describe("Most countries to return and pay for. 66 is the whole dataset.");
