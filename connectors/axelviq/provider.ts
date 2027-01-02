import { defineProvider, presets } from "@shared/core";

export default defineProvider({
    name: "axelviq",
    meta: {
        displayName: "AXELVIQ",
        summary: "Check DNS, mail configuration and TLS for a domain.",
        description:
            "Domain Intelligence returns DNS records, MX, SPF and DMARC lookup status and TLS certificate details in one report.",
        homepageUrl: "https://axelviq.com",
        docsUrl: "https://api.market/store/axelviq/domain-intelligence",
        notes: [
            "Requires API.market access to AXELVIQ Domain Intelligence. Limit requests to one per second. Reports may be cached for five minutes.",
        ],
    },
    auth: { inject: presets.auth.header("x-api-market-key") },
    request: {
        baseUrl: "https://prod.api.market/api/v1/axelviq/domain-intelligence",
    },
    usage: { credits: { default: { label: "AXELVIQ API calls" } } },
});
