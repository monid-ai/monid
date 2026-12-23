import { assertEquals, assertRejects } from "@std/assert";
import type { Json } from "@shared/core";
import { fromFileUrl } from "@std/path";
import { loadFixture, runEndpoint, testSealedUnit } from "@shared/testing";

const fixtures = fromFileUrl(new URL("./fixtures/", import.meta.url));
const examples: { id: string; body: Record<string, Json>; usd: number }[] = [{
    "id": "unitcostlab#v1/recipes/amazon-asin-profit-compliance",
    "body": {
        "asin": "B0F3PQHWTZ",
        "amazon_domain": "amazon.com",
        "origin_country": "CN",
        "quantity": 500,
        "target_margin_pct": 25,
        "include_reviews": false,
    },
    "usd": 0.2,
}, {
    "id": "unitcostlab#v1/recipes/company-live-due-diligence",
    "body": {
        "domain": "cloudflare.com",
        "company_name": "Cloudflare",
        "country": "US",
        "include_trade_signals": true,
    },
    "usd": 0.25,
}, {
    "id": "unitcostlab#v1/recipes/competitor-ad-and-landing-intel",
    "body": {
        "brand_or_domain": "ridge.com",
        "country": "US",
        "platforms": ["meta", "google"],
        "verify_landing_pages": true,
    },
    "usd": 0.2,
}, {
    "id": "unitcostlab#v1/recipes/geo-ai-search-visibility",
    "body": {
        "brand_domain": "linear.app",
        "queries": [
            "best issue tracker for software teams",
            "jira alternatives for startups",
        ],
        "brand_aliases": ["Linear"],
        "country": "US",
        "check_site_crawler_access": true,
    },
    "usd": 0.25,
}, {
    "id": "unitcostlab#v1/recipes/collectible-live-market-bid",
    "body": {
        "item_query": "1999 Pokemon Base Set Charizard Holo",
        "grade": "PSA 8",
        "asking_price_usd": 540,
        "platform_fee_pct": 13.25,
        "shipping_usd": 12,
        "safety_margin_pct": 15,
    },
    "usd": 0.15,
}, {
    "id": "unitcostlab#v1/recipes/app-release-review-triage",
    "body": {
        "app_id": "570060128",
        "country": "us",
        "google_play_id": "com.duolingo",
    },
    "usd": 0.15,
}, {
    "id": "unitcostlab#v1/recipes/saas-renewal-churn-intel",
    "body": { "domain": "slack.com" },
    "usd": 0.25,
}, {
    "id": "unitcostlab#v1/recipes/sec-insider-filings-audit",
    "body": { "ticker": "AAPL" },
    "usd": 0.25,
}, {
    "id": "unitcostlab#v1/recipes/retail-channel-arbitrage",
    "body": { "upc_or_model": "fx-991CW" },
    "usd": 0.2,
}, {
    "id": "unitcostlab#v1/recipes/local-storefront-reputation",
    "body": {
        "place_id": "ChIJaXQRs6lZwokRY6EFpJnhNNE",
        "business_name": "Empire State Building",
        "official_url": "https://www.esbnyc.com/visit",
        "target_date": "2027-01-01",
        "country_code": "US",
    },
    "usd": 0.15,
}, {
    "id": "unitcostlab#v1/recipes/patent-prior-art-landscape",
    "body": { "query": "wireless charging" },
    "usd": 0.2,
}, {
    "id": "unitcostlab#v1/recipes/hiring-funding-velocity",
    "body": { "domain": "cloudflare.com" },
    "usd": 0.2,
}, {
    "id": "unitcostlab#v1/recipes/us-str-vs-ltr-property-underwrite",
    "body": {
        "zpid": "29505949",
        "location": "Austin, TX",
        "down_payment_pct": 20,
        "bedrooms": 3,
    },
    "usd": 0.75,
}, {
    "id": "unitcostlab#v1/recipes/us-equity-altdata-divergence",
    "body": {
        "ticker": "DUOL",
        "company_domain": "duolingo.com",
        "company_name": "Duolingo",
        "exchange": "NASDAQ",
    },
    "usd": 0.99,
}, {
    "id": "unitcostlab#v1/recipes/prediction-market-alpha-audit",
    "body": { "category": "economics", "query": "Fed interest rate cut" },
    "usd": 0.5,
}, {
    "id": "unitcostlab#v1/recipes/cn-to-global-product-arbitrage",
    "body": {
        "cn_keyword": "磁吸手机支架",
        "en_keyword": "magnetic phone stand desk",
        "fx_cny_per_usd": 7.2,
        "amazon_domain": "amazon.com",
    },
    "usd": 0.5,
}, {
    "id": "unitcostlab#v1/recipes/creator-sponsorship-roi-audit",
    "body": {
        "handle": "mkbhd",
        "quoted_fee_usd": 8500,
        "country": "US",
        "benchmark_cpm_usd": 22,
    },
    "usd": 0.4,
}, {
    "id": "unitcostlab#v1/recipes/b2b-account-attack-brief",
    "body": {
        "domain": "cloudflare.com",
        "company_name": "Cloudflare",
        "product_pitch_category": "observability",
    },
    "usd": 0.6,
}, {
    "id": "unitcostlab#v1/recipes/domain-acquisition-risk-audit",
    "body": {
        "domain": "cloudflare.com",
        "asking_price_usd": 15000,
        "include_anchors": true,
    },
    "usd": 0.5,
}, {
    "id": "unitcostlab#v1/recipes/used-car-true-value-recall-audit",
    "body": {
        "vin": "5YJ3E1EA5PF512345",
        "asking_price_usd": 29900,
        "zip": "94107",
    },
    "usd": 0.4,
}, {
    "id": "unitcostlab#v1/recipes/cre-retail-site-selection-score",
    "body": {
        "city_state": "Austin, TX",
        "state_code": "TX",
        "retail_category": "specialty coffee",
        "annual_rent_usd": 96000,
        "sqft": 1800,
    },
    "usd": 0.85,
}, {
    "id": "unitcostlab#v1/recipes/employer-offer-truth-audit",
    "body": {
        "company_slug": "databricks",
        "company_name": "Databricks",
        "job_family_slug": "software-engineer",
        "offer_total_comp_usd": 265000,
        "offer_base_usd": 185000,
    },
    "usd": 0.45,
}, {
    "id": "unitcostlab#v1/recipes/llm-model-cost-quality-router",
    "body": {
        "workload": "coding",
        "max_blended_usd_per_1m": 5,
        "min_tokens_per_sec": 60,
        "monthly_tokens_millions": 250,
    },
    "usd": 0.4,
}, {
    "id": "unitcostlab#v1/recipes/hedge-fund-activist-13d-radar",
    "body": { "ticker": "NVDA", "chamber": "house" },
    "usd": 0.75,
}, {
    "id": "unitcostlab#v1/recipes/defi-protocol-real-yield-audit",
    "body": { "protocol": "aave", "token_symbol": "AAVE", "x_handle": "aave" },
    "usd": 0.45,
}, {
    "id": "unitcostlab#v1/recipes/agency-vendor-credibility-audit",
    "body": {
        "clutch_slug": "simform",
        "domain": "simform.com",
        "quoted_hourly_rate_usd": 85,
    },
    "usd": 0.5,
}, {
    "id": "unitcostlab#v1/recipes/multi-model-brand-share-of-voice",
    "body": {
        "prompt": "best cloud data warehouse for enterprise analytics",
        "brand": "Snowflake",
        "brand_domain": "snowflake.com",
        "competitors": ["Databricks", "BigQuery", "Redshift"],
        "country": "US",
    },
    "usd": 0.6,
}, {
    "id": "unitcostlab#v1/recipes/startup-breakout-vc-diligence",
    "body": {
        "domain": "supabase.com",
        "company_name": "Supabase",
        "yc_slug": "supabase",
    },
    "usd": 0.75,
}, {
    "id": "unitcostlab#v1/recipes/ipo-s1-market-readiness-brief",
    "body": {
        "company_name": "Klarna",
        "domain": "klarna.com",
        "ticker": "KLAR",
    },
    "usd": 0.85,
}, {
    "id": "unitcostlab#v1/recipes/us-neighborhood-relocation-cost-index",
    "body": {
        "city_state": "Raleigh, NC",
        "state_code": "NC",
        "household_income_usd": 135000,
        "property_type": "houses",
    },
    "usd": 0.5,
}, {
    "id": "unitcostlab#v1/recipes/douyin-live-trend-to-tiktok-shop",
    "body": {
        "cn_keyword": "磁吸充电宝",
        "en_keyword": "magnetic power bank",
        "target_us_retail_usd": 34.99,
        "target_country": "us",
    },
    "usd": 0.55,
}, {
    "id": "unitcostlab#v1/recipes/youtube-sponsored-ad-saturation",
    "body": {
        "category_query": "best standing desk review 2026",
        "brand_name": "FlexiSpot",
        "country": "US",
    },
    "usd": 0.45,
}, {
    "id": "unitcostlab#v1/recipes/brand-counterfeit-channel-leak",
    "body": {
        "brand_name": "Stanley",
        "product_query": "Stanley Quencher H2.0 40oz",
        "map_price_usd": 45,
        "cn_wholesale_query": "史丹利 保温杯 40oz",
    },
    "usd": 0.5,
}, {
    "id": "unitcostlab#v1/recipes/tiktok-viral-sound-product-velocity",
    "body": {
        "hashtag": "ledfacemask",
        "product_keyword": "led face mask",
        "country": "US",
        "time_window": "30d",
    },
    "usd": 0.4,
}, {
    "id": "unitcostlab#v1/recipes/xiaohongshu-seeding-roi-audit",
    "body": { "keyword": "物理防晒霜", "tmall_only": false },
    "usd": 0.45,
}, {
    "id": "unitcostlab#v1/recipes/shopify-dtc-brand-xray",
    "body": {
        "domain": "allbirds.com",
        "brand_name": "Allbirds",
        "country": "US",
    },
    "usd": 0.6,
}, {
    "id": "unitcostlab#v1/recipes/saas-category-switching-matrix",
    "body": { "product_name": "HubSpot CRM", "g2_slug": "hubspot-crm" },
    "usd": 0.55,
}, {
    "id": "unitcostlab#v1/recipes/china-factory-export-truth-deep",
    "body": {
        "supplier_name": "Shenzhen Anker Innovations Co., Ltd.",
        "product_keyword_cn": "氮化镓充电器",
        "uscc": "914403005879045692",
    },
    "usd": 0.85,
}, {
    "id": "unitcostlab#v1/recipes/travel-hotel-pricing-parity-audit",
    "body": {
        "destination_or_hotel": "Downtown Austin TX",
        "check_in": "2027-02-10",
        "check_out": "2027-02-13",
        "adults": 2,
    },
    "usd": 0.35,
}, {
    "id": "unitcostlab#v1/recipes/seo-content-moat-keyword-gap",
    "body": {
        "domain": "linear.app",
        "keywords": ["issue tracking software", "sprint planning tool"],
        "country": "us",
    },
    "usd": 0.55,
}, {
    "id": "unitcostlab#v1/recipes/b2b-decision-maker-verify-pack",
    "body": {
        "domain": "linear.app",
        "company_name": "Linear",
        "department": "executive",
    },
    "usd": 0.65,
}, {
    "id": "unitcostlab#v1/recipes/us-statute-industry-compliance-brief",
    "body": {
        "citations": ["16 C.F.R. 1213", "15 U.S.C. 2063"],
        "product_or_topic": "bunk bed guardrail consumer safety",
        "agency_focus": "cpsc",
    },
    "usd": 0.55,
}, {
    "id": "unitcostlab#v1/recipes/us-address-business-fraud-shield",
    "body": {
        "business_name": "Cloudflare Inc",
        "primary_line": "101 Townsend St",
        "city": "San Francisco",
        "state": "CA",
        "zip_code": "94107",
        "domain": "cloudflare.com",
    },
    "usd": 0.4,
}, {
    "id": "unitcostlab#v1/recipes/web3-talent-compensation-radar",
    "body": {
        "company_slug": "coinbase",
        "role_query": "Rust Engineer",
        "github_org": "coinbase",
    },
    "usd": 0.45,
}, {
    "id": "unitcostlab#v1/recipes/vc-fund-dry-powder-thesis-radar",
    "body": {
        "investor_name": "a16z",
        "stage": "seed",
        "industry": "ai_ml",
        "country": "United States",
    },
    "usd": 0.75,
}, {
    "id": "unitcostlab#v1/recipes/auto-fleet-lease-vs-buy-tco",
    "body": {
        "vin": "5YJ3E1EA5PF512345",
        "state_code": "CA",
        "zip": "94107",
        "make": "tesla",
        "model": "model-3",
        "powertrain": "ev",
        "monthly_lease_quote_usd": 449,
    },
    "usd": 0.4,
}, {
    "id": "unitcostlab#v1/recipes/crypto-narrative-mindshare-vs-tvl",
    "body": { "protocol": "aave", "x_handle": "aave", "category": "Lending" },
    "usd": 0.5,
}, {
    "id": "unitcostlab#v1/recipes/enterprise-cyber-supplychain-exposure",
    "body": { "domain": "cloudflare.com", "npm_packages": ["react@18.3.1"] },
    "usd": 0.55,
}, {
    "id": "unitcostlab#v1/recipes/podcast-newsletter-sponsor-fit",
    "body": {
        "creator_name": "Lenny Rachitsky",
        "handle": "lennyspodcast",
        "platform": "youtube",
        "newsletter_or_site_domain": "lennysnewsletter.com",
        "sponsor_category": "B2B SaaS",
    },
    "usd": 0.4,
}, {
    "id": "unitcostlab#v1/recipes/global-commodity-freight-weather-risk",
    "body": {
        "hub_city": "Savannah",
        "us_state_code": "GA",
        "hs_code": "8504.40",
        "commodity_keyword": "Savannah port freight delay",
    },
    "usd": 0.5,
}];

for (const { id, body, usd } of examples) {
    Deno.test(
        id + " replays the documented example and bills once on success only",
        async () => {
            const unit = await testSealedUnit(id);
            const ok = await loadFixture(
                fixtures + "synthetic-recipe-success.json",
            );
            const failed = await loadFixture(
                fixtures + "synthetic-recipe-unavailable.json",
            );
            const success = await runEndpoint({
                unit,
                input: { body },
                mode: "replay",
                fixture: ok,
            });
            assertEquals(success.httpStatus, 200);
            assertEquals(success.output, ok.calls[0].res.body);
            assertEquals(success.usage, {
                credits: { default: usd },
                evidence: { CALL: 1 },
            });
            const error = await runEndpoint({
                unit,
                input: { body },
                mode: "replay",
                fixture: failed,
            });
            assertEquals(error.httpStatus, 503);
            assertEquals(error.isProviderError, true);
            assertEquals(error.usage, { credits: {}, evidence: {} });
            assertEquals(error.output, {
                message: "A required source is unavailable.",
                error_code: "SOURCE_UNAVAILABLE",
                raw: failed.calls[0].res.body,
            });
            await assertRejects(
                () =>
                    runEndpoint({
                        unit,
                        input: { body: { ...body, unknown_field: true } },
                        mode: "replay",
                        fixture: ok,
                    }),
                Error,
                "INVALID_INPUT",
            );
        },
    );
}
