import { assert, assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    type Fixture,
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";

const HERE = fromFileUrl(new URL("./", import.meta.url));

/**
 * Fiber's draw per endpoint on a recorded happy chain (Monid, 2026-12-18,
 * Monid's Fiber key): live profile / company lookup 2 per lookup, reverse
 * email lookup 2 per hit, lite reveal 1 per email type + 2 per phone,
 * company match 2 per search, person match 2 per person (+2 per live
 * fetch). On every chain the vendor's `chargeInfo.creditsCharged` claim
 * equals the fold, so no `mismatch` key appears (zUsage is strict; deep
 * equality proves it). Written as LITERALS on purpose (clay D7a):
 * deriving them from each doc's own model would make this test a
 * tautology. A new endpoint must state its row here.
 */
const RATE: Record<
    string,
    {
        dir: string;
        fixture: string;
        input: RunInput;
        usage: Json;
        zero: Record<string, number>;
    }
> = {
    "fiber#person/live-profile": {
        dir: "linkedin-live-fetch-profile",
        fixture: "happy",
        input: { body: { identifier: "williamhgates" } },
        usage: { credits: { default: 2 }, evidence: { RESULT: 1 } },
        zero: { RESULT: 0 },
    },
    "fiber#company/live-profile": {
        dir: "linkedin-live-fetch-company",
        fixture: "happy",
        input: { body: { type: "slug", value: "microsoft" } },
        usage: { credits: { default: 2 }, evidence: { RESULT: 1 } },
        zero: { RESULT: 0 },
    },
    "fiber#person/by-email": {
        dir: "email-to-person",
        fixture: "happy",
        input: { body: { email: "billg@microsoft.com" } },
        usage: { credits: { default: 2 }, evidence: { RESULT: 1 } },
        zero: { RESULT: 0 },
    },
    "fiber#person/contact-lite": {
        dir: "contact-details-lite",
        fixture: "all-found",
        input: {
            body: {
                input: {
                    mode: "linkedin",
                    linkedinIdentifier: "williamhgates",
                },
                enrichmentType: {
                    getWorkEmails: true,
                    getPersonalEmails: true,
                    getPhoneNumbers: true,
                },
            },
        },
        usage: { credits: { default: 4 }, evidence: { email: 2, phone: 1 } },
        zero: { email: 0, phone: 0 },
    },
    "fiber#company/match": {
        dir: "kitchen-sink-company",
        fixture: "happy",
        input: { body: { companyName: { value: "Stripe" }, numCompanies: 3 } },
        usage: { credits: { default: 2 }, evidence: { RESULT: 1 } },
        zero: { RESULT: 0 },
    },
    "fiber#person/match": {
        dir: "kitchen-sink-person",
        fixture: "live-fetch",
        input: {
            body: {
                profileIdentifier: {
                    identifier: "linkedinSlug",
                    value: "williamhgates",
                },
                liveFetch: true,
            },
        },
        usage: {
            credits: { default: 4 },
            evidence: { lookup: 1, live_fetch: 1 },
        },
        zero: { lookup: 0, live_fetch: 0 },
    },
};

const load = (row: { dir: string; fixture: string }) =>
    loadFixture(`${HERE}endpoints/${row.dir}/fixtures/${row.fixture}.json`);

/** The recorded chain with its one response replaced. */
const withResponse = (
    fixture: Fixture,
    res: { status: number; body: Json },
): Fixture => ({
    ...fixture,
    calls: [{ ...fixture.calls[0], res }],
});

/** The recorded chain with its receipt replaced. */
const withReceipt = (fixture: Fixture, chargeInfo: Json): Fixture => {
    const body = fixture.calls[0].res.body as Record<string, Json>;
    return withResponse(fixture, {
        status: fixture.calls[0].res.status,
        body: { ...body, chargeInfo },
    });
};

Deno.test("fiber: the rate table covers exactly the compiled endpoints", async () => {
    const bundle = await testBundle();
    const ids = Object.keys(bundle.endpoints)
        .filter((id) => id.startsWith("fiber#")).sort();
    assertEquals(ids, Object.keys(RATE).sort());
});

for (const [id, row] of Object.entries(RATE)) {
    Deno.test(`${id}: happy run settles its rate-table row; receipt, advice and custom_data removed`, async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(id),
            input: row.input,
            mode: "replay",
            fixture: await load(row),
        });
        assertEquals(result.httpStatus, 200);
        assertEquals(result.isProviderError, false);
        assertEquals(result.usage, row.usage);
        // chargeInfo is a receipt, advice names Fiber's routes, custom_data
        // is Fiber organization data: none reaches the caller
        const output = result.output as Record<string, unknown>;
        assert("output" in output);
        assert(!("chargeInfo" in output));
        assert(!("advice" in output));
        assert(!JSON.stringify(output).includes("custom_data"));
    });

    Deno.test(`${id}: a receipt that says Fiber charged nothing bills nothing`, async () => {
        const fixture = await load(row);
        for (
            const receipt of [
                { method: "free", creditsCharged: 0 },
                { method: "credits-refunded", creditsCharged: 0 },
                { method: "charged-now", creditsCharged: 0 },
            ]
        ) {
            const result = await runEndpoint({
                unit: await testSealedUnit(id),
                input: row.input,
                mode: "replay",
                fixture: withReceipt(fixture, receipt),
            });
            assertEquals(result.isProviderError, false);
            assertEquals(
                result.usage,
                { credits: {}, evidence: row.zero },
                JSON.stringify(receipt),
            );
        }
    });
}

Deno.test("fiber: one auth, consolidate, fromError and fromResponse fn across all six docs; one lifecycle.start on the two live lookups", async () => {
    const bundle = await testBundle();
    const docs = Object.entries(bundle.endpoints)
        .filter(([id]) => id.startsWith("fiber#"));
    const keys = (pick: (d: typeof docs[number][1]) => string | undefined) =>
        new Set(docs.map(([, d]) => pick(d)));
    assertEquals(keys((d) => d.auth.inject.$fn.key).size, 1);
    assertEquals(keys((d) => d.usage.consolidate?.$fn.key).size, 1);
    assertEquals(keys((d) => d.output.fromError?.$fn.key).size, 1);
    assertEquals(keys((d) => d.output.fromResponse?.$fn.key).size, 1);
    assert(!keys((d) => d.output.fromResponse?.$fn.key).has(undefined));
    const starts = docs
        .filter(([, d]) => d.lifecycle?.start !== undefined)
        .map(([id, d]) => [id, d.lifecycle?.start?.$fn.key]);
    assertEquals(starts.map(([id]) => id).sort(), [
        "fiber#company/live-profile",
        "fiber#person/live-profile",
    ]);
    assertEquals(new Set(starts.map(([, key]) => key)).size, 1);
    for (const [, doc] of docs) {
        assert(doc.request.url.startsWith("https://api.fiber.ai/v1/"));
        assertEquals(doc.request.method, "POST");
    }
});

Deno.test("fiber: every input body is strict, so a caller's apiKey is refused before the wire", async () => {
    const bundle = await testBundle();
    for (
        const [id, doc] of Object.entries(bundle.endpoints)
            .filter(([id]) => id.startsWith("fiber#"))
    ) {
        const body = (doc.input.schema as Record<string, Json>).body as
            | Record<string, Json>
            | undefined;
        assertEquals(body?.additionalProperties, false, id);
    }
    for (const [id, row] of Object.entries(RATE)) {
        let refused = "";
        try {
            // no fixture: replay throws on any upstream call
            await runEndpoint({
                unit: await testSealedUnit(id),
                input: {
                    body: {
                        ...(row.input.body as Record<string, Json>),
                        apiKey: "caller-key",
                    },
                },
                mode: "replay",
            });
        } catch (error) {
            refused = String(error);
        }
        assert(refused.includes("INVALID_INPUT"), `${id}: ${refused}`);
    }
});

const NEUTRAL = {
    code: "provider_unavailable",
    message: "Service temporarily unavailable. Retry later.",
};

Deno.test("fiber: errors about Monid's Fiber account are neutral, zero-billed", async () => {
    const row = RATE["fiber#person/contact-lite"];
    const fixture = await load(row);
    const errors: { status: number; body: Json }[] = [
        // the balance alert alone is enough
        {
            status: 402,
            body: {
                message: "Payment required",
                outOfCreditsAlert: {
                    availableCredits: 0,
                    topUpUrl: "https://fiber.ai/app/billing",
                },
            },
        },
        {
            status: 402,
            body: {
                message:
                    "Insufficient credits. Top up at https://fiber.ai/app/billing",
            },
        },
        { status: 403, body: { message: "Invalid API key provided!" } },
    ];
    for (const res of errors) {
        const result = await runEndpoint({
            unit: await testSealedUnit("fiber#person/contact-lite"),
            input: row.input,
            mode: "replay",
            fixture: withResponse(fixture, res),
        });
        assertEquals(result.httpStatus, res.status);
        assertEquals(result.isProviderError, true);
        assertEquals(result.usage, { credits: {}, evidence: {} });
        assertEquals(result.output, NEUTRAL);
    }
});

Deno.test("fiber: Fiber's routing 404 names no route", async () => {
    const row = RATE["fiber#company/match"];
    const result = await runEndpoint({
        unit: await testSealedUnit("fiber#company/match"),
        input: row.input,
        mode: "replay",
        fixture: withResponse(await load(row), {
            status: 404,
            body: {
                message: "Route POST:/v1/kitchen-sink/company not found",
                error: "Not Found",
                statusCode: 404,
            },
        }),
    });
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        message: "Upstream route not found",
        error: "Not Found",
    });
});

Deno.test("fiber: any other error keeps Fiber's message and nothing else", async () => {
    const row = RATE["fiber#company/match"];
    const result = await runEndpoint({
        unit: await testSealedUnit("fiber#company/match"),
        input: row.input,
        mode: "replay",
        fixture: withResponse(await load(row), {
            status: 429,
            body: {
                statusCode: 429,
                error: "Too Many Requests",
                message: "Rate limit exceeded, retry in 1 minute",
                advice: ["Slow down and retry."],
            },
        }),
    });
    assertEquals(result.isProviderError, true);
    assertEquals(result.output, {
        message: "Rate limit exceeded, retry in 1 minute",
        error: "Too Many Requests",
    });
});
