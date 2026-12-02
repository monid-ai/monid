import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";

const fixture = (service: string, name: string) =>
    loadFixture(
        fromFileUrl(
            new URL(
                `./endpoints/${service}/fixtures/${name}.json`,
                import.meta.url,
            ),
        ),
    );

/** Tolca's published list prices, dollars per call. */
const PRICES: Record<string, number> = {
    "tolca#v1/company-enrich": 0.02,
    "tolca#v1/payment-check": 0.01,
    "tolca#v1/sanctions-check": 0.005,
    "tolca#v1/verify-business": 0.05,
};

Deno.test("tolca: four flat PER_CALL docs on the partner route, one auth fn", async () => {
    const bundle = await testBundle();
    const ids = Object.keys(bundle.endpoints).filter((id) =>
        id.startsWith("tolca#")
    ).sort();
    assertEquals(ids, Object.keys(PRICES).sort());
    const first = bundle.endpoints[ids[0]];
    for (const id of ids) {
        const doc = bundle.endpoints[id];
        assertEquals(doc.usage.model.kind, "PER_CALL", id);
        // the public x402 path is the id; the partner twin is the wire path
        assertEquals(
            doc.request.url,
            "https://tolca.tonbot.ca/partner/" + id.slice("tolca#".length),
            id,
        );
        assertEquals(doc.request.method, "POST", id);
        // one header-injection fn for the whole provider
        assertEquals(doc.auth.inject.$fn.key, first.auth.inject.$fn.key, id);
        // flat models: the compiler-synthesized empty quantities, shared
        assertEquals(
            doc.usage.evidence.$fn.key,
            first.usage.evidence.$fn.key,
            id,
        );
    }
});

const happy: [string, string, string, Json][] = [
    ["tolca#v1/sanctions-check", "sanctions-check", "happy-block", {
        name: "Abu Nidal Organisation",
    }],
    ["tolca#v1/sanctions-check", "sanctions-check", "happy-clear", {
        name: "Shopify Inc.",
        country: "CA",
    }],
    ["tolca#v1/verify-business", "verify-business", "happy", {
        name: "Apple Inc.",
        country: "US",
    }],
    ["tolca#v1/company-enrich", "company-enrich", "happy", {
        domain: "stripe.com",
        lang: "en",
    }],
    ["tolca#v1/payment-check", "payment-check", "happy", {
        requirements: {
            scheme: "exact",
            network: "eip155:8453",
            amount: "5000",
            asset: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
            payTo: "0x35F0B86a7E33F561faf7cfa5654CAd9162C4A17d",
            resource: "https://tolca.tonbot.ca/partner/v1/sanctions-check",
        },
        seller_name: "Tolca",
    }],
];

for (const [id, service, name, body] of happy) {
    Deno.test(`${id} ${name} (recorded): flat list price, output untouched`, async () => {
        const unit = await testSealedUnit(id);
        const loaded = await fixture(service, name);
        const result = await runEndpoint({
            unit,
            input: { body },
            mode: "replay",
            fixture: loaded,
        });
        assertEquals(result.httpStatus, 200);
        assertEquals(result.isProviderError, false);
        // no vendor meter in the body: the derived fold settles at the
        // pinned list price, one CALL
        assertEquals(result.usage, {
            credits: { default: PRICES[id] },
            evidence: { CALL: 1 },
        });
        // the vendor body passes through untouched
        assertEquals(result.output, loaded.calls[0].res.body);
        // every verdict-bearing answer carries a signed receipt
        if (service !== "company-enrich") {
            const output = result.output as Record<string, unknown>;
            const receipt = output.receipt as Record<string, unknown>;
            assertEquals(receipt.alg, "Ed25519");
        }
    });
}

Deno.test("tolca#v1/sanctions-check verdicts: block on an exact listed name, allow when clear", async () => {
    const unit = await testSealedUnit("tolca#v1/sanctions-check");
    const block = await runEndpoint({
        unit,
        input: { body: { name: "Abu Nidal Organisation" } },
        mode: "replay",
        fixture: await fixture("sanctions-check", "happy-block"),
    });
    assertEquals((block.output as Record<string, unknown>).action, "block");
    const clear = await runEndpoint({
        unit,
        input: { body: { name: "Shopify Inc.", country: "CA" } },
        mode: "replay",
        fixture: await fixture("sanctions-check", "happy-clear"),
    });
    assertEquals((clear.output as Record<string, unknown>).action, "allow");
});

Deno.test("tolca#v1/sanctions-check provider error (recorded 401): zero usage", async () => {
    const unit = await testSealedUnit("tolca#v1/sanctions-check");
    const result = await runEndpoint({
        unit,
        input: { body: { name: "Shopify Inc." } },
        mode: "replay",
        fixture: await fixture("sanctions-check", "provider-error"),
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("tolca: invalid input is rejected before any call", async () => {
    const cases: [string, string, string, Json][] = [
        // name is required
        ["tolca#v1/sanctions-check", "sanctions-check", "happy-clear", {
            country: "CA",
        }],
        // country is ISO alpha-2
        ["tolca#v1/verify-business", "verify-business", "happy", {
            name: "Apple Inc.",
            country: "USA",
        }],
        // lang is en | fr
        ["tolca#v1/company-enrich", "company-enrich", "happy", {
            domain: "stripe.com",
            lang: "de",
        }],
        // company-enrich needs domain or name
        ["tolca#v1/company-enrich", "company-enrich", "happy", {
            lang: "en",
        }],
        // payment-check needs exactly one selector: none ...
        ["tolca#v1/payment-check", "payment-check", "happy", {
            seller_name: "Tolca",
        }],
        // ... or two
        ["tolca#v1/payment-check", "payment-check", "happy", {
            url: "https://tolca.tonbot.ca/v1/sanctions-check",
            requirements: {
                network: "eip155:8453",
                payTo: "0x35F0B86a7E33F561faf7cfa5654CAd9162C4A17d",
                asset: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
            },
        }],
        // an accepts entry needs its network
        ["tolca#v1/payment-check", "payment-check", "happy", {
            requirements: {
                payTo: "0x35F0B86a7E33F561faf7cfa5654CAd9162C4A17d",
                asset: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
            },
        }],
    ];
    for (const [id, service, name, body] of cases) {
        const unit = await testSealedUnit(id);
        const loaded = await fixture(service, name);
        await assertRejects(
            () =>
                runEndpoint({
                    unit,
                    input: { body },
                    mode: "replay",
                    fixture: loaded,
                }),
            Error,
            "INVALID_INPUT",
        );
    }
});

Deno.test({
    name: "tolca#v1/sanctions-check live (gated on TOLCA_API_KEY)",
    ignore: liveSkip("tolca"),
    fn: async () => {
        const unit = await testSealedUnit("tolca#v1/sanctions-check");
        const result = await runEndpoint({
            unit,
            input: { body: { name: "Shopify Inc.", country: "CA" } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(result.usage, {
            credits: { default: 0.005 },
            evidence: { CALL: 1 },
        });
    },
});
