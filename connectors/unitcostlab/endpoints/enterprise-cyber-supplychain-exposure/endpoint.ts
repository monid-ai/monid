import { defineEndpoint, UsageModelKind } from "@shared/core";
import { body } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Cyber & CVE Exposure",
        summary:
            "Tech stack × TLS/DNS security × OSV.dev enterprise cyber exposure audit — $0.55/call.",
        description:
            "Use when auditing third-party vendor external tech stacks, TLS certificate expiry, DNS SPF/DMARC and OSV.dev CVEs. Requires enterprise domain (optional up to 3 npm_packages). Fuses live tech-stack detection, TLS/DNS security checks and OSV.dev advisories into a 0-100 exposure score. $0.55/call ($0 on errors). Not for active penetration testing, port scanning, or private-repo SBOM audits.",
        docsUrl:
            "https://api.unitcostlab.com/openapi/recipes/enterprise-cyber-supplychain-exposure.json",
        categories: ["decision-models", "web-extraction"],
        notes: [
            "Requires enterprise domain (optional up to 3 npm_packages).",
            "A required feed outage returns HTTP 503 with zero usage.",
            "The provider checks cross-field requirements before billing.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/recipes/enterprise-cyber-supplychain-exposure",
    },
    input: { schema: { body } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "R48 report",
            consumes: { credit: "default", amount: 0.55 },
        },
    },
});
