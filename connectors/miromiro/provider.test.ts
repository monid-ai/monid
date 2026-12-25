import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";

const HERE = fromFileUrl(new URL("./", import.meta.url));

/**
 * MiroMiro's PUBLISHED draw per endpoint — https://miromiro.app/api/pricing
 * (checked 2026-12-11) — as each recorded happy chain settles it (the
 * vendor's `usage.creditsSpent` on an uncached call). Written as LITERALS
 * on purpose: deriving them from each doc would make this a tautology. A
 * new endpoint must state its row here.
 */
const URL_ = "https://resend.com";
const RATE: Record<string, { input: RunInput; credits: number }> = {
    "miromiro#code": {
        input: {
            queryParams: {
                url: URL_,
                section: "hero",
                fields: "code,selector,sections,tokens",
            },
        },
        credits: 10,
    },
    "miromiro#brand": { input: { queryParams: { url: URL_ } }, credits: 10 },
    "miromiro#extract": {
        input: {
            queryParams: { url: URL_, fields: "colors,spacing,colorRoles" },
        },
        credits: 10,
    },
    "miromiro#design-md": {
        input: { queryParams: { url: URL_ } },
        credits: 20,
    },
    "miromiro#images": { input: { queryParams: { url: URL_ } }, credits: 1 },
    "miromiro#svg": {
        input: { queryParams: { url: URL_, fields: "count" } },
        credits: 1,
    },
    "miromiro#fonts": { input: { queryParams: { url: URL_ } }, credits: 5 },
    "miromiro#videos": { input: { queryParams: { url: URL_ } }, credits: 1 },
    "miromiro#audio": { input: { queryParams: { url: URL_ } }, credits: 1 },
    "miromiro#lottie": { input: { queryParams: { url: URL_ } }, credits: 3 },
    "miromiro#site/pages": {
        input: { queryParams: { url: URL_ } },
        credits: 0,
    },
    "miromiro#site/page": {
        input: { queryParams: { url: "https://resend.com/pricing" } },
        credits: 30,
    },
};

/** Fixture dir: `endpoints/<wire path, slashes as dashes>/fixtures/`. */
const fixtureOf = (id: string, scenario = "happy") =>
    loadFixture(
        `${HERE}endpoints/${
            id.split("#")[1].replaceAll("/", "-")
        }/fixtures/${scenario}.json`,
    );

const miromiroIds = async (): Promise<string[]> => {
    const bundle = await testBundle();
    return Object.keys(bundle.endpoints)
        .filter((id) => id.startsWith("miromiro#"))
        .sort();
};

const bodyOf = (fixture: { calls: { res: { body: Json } }[] }) =>
    fixture.calls[0].res.body as Record<string, Json>;

Deno.test("miromiro: the literal rate table covers exactly the compiled endpoints", async () => {
    const ids = await miromiroIds();
    assertEquals(ids.length, 12);
    assertEquals(ids, Object.keys(RATE).sort());
});

Deno.test("miromiro: every happy run settles the vendor's count and drops the usage envelope", async () => {
    for (const [id, { input, credits }] of Object.entries(RATE)) {
        const unit = await testSealedUnit(id);
        const fixture = await fixtureOf(id);
        const result = await runEndpoint({
            unit,
            input,
            mode: "replay",
            fixture,
        });
        assertEquals(result.httpStatus, 200, id);
        assertEquals(result.isProviderError, false, id);
        assertEquals(result.usage.evidence, { CREDIT: credits }, id);
        assertEquals(
            result.usage.credits,
            credits > 0 ? { default: credits } : {},
            id,
        );
        // the account envelope never reaches the caller; everything else
        // is the vendor body untouched
        const { usage: _account, ...rest } = bodyOf(fixture);
        assertEquals(result.output, rest, id);
    }
});

Deno.test("miromiro: the balance, the warning and the signed top-up link are stripped", async () => {
    const id = "miromiro#brand";
    const fixture = await fixtureOf(id);
    bodyOf(fixture).usage = {
        creditsThisMonth: 4100,
        monthlyLimit: 5000,
        remaining: 900,
        creditsSpent: 10,
        cached: false,
        packCredits: 0,
        warning: "4,100 of 5,000 credits used this month.",
        topUpUrl: "https://miromiro.app/api/topup?t=signed-token",
    };
    const result = await runEndpoint({
        unit: await testSealedUnit(id),
        input: RATE[id].input,
        mode: "replay",
        fixture,
    });
    assertEquals(result.usage.credits, { default: 10 });
    assertEquals("usage" in (result.output as Record<string, Json>), false);
    const out = JSON.stringify(result.output);
    for (const leak of ["remaining", "topUpUrl", "signed-token", "4,100"]) {
        assert(!out.includes(leak), leak);
    }
});

Deno.test("miromiro: a cache hit settles at zero, because the vendor charged zero", async () => {
    const id = "miromiro#code";
    const fixture = await fixtureOf(id);
    const usage = bodyOf(fixture).usage as Record<string, Json>;
    usage.creditsSpent = 0;
    usage.cached = true;
    const result = await runEndpoint({
        unit: await testSealedUnit(id),
        input: RATE[id].input,
        mode: "replay",
        fixture,
    });
    assertEquals(result.usage, { credits: {}, evidence: { CREDIT: 0 } });
});

Deno.test("miromiro: a render surcharge settles from the vendor's count", async () => {
    const id = "miromiro#images";
    const fixture = await fixtureOf(id);
    (bodyOf(fixture).usage as Record<string, Json>).creditsSpent = 6;
    const result = await runEndpoint({
        unit: await testSealedUnit(id),
        input: RATE[id].input,
        mode: "replay",
        fixture,
    });
    assertEquals(result.usage, {
        credits: { default: 6 },
        evidence: { CREDIT: 6 },
    });
});

Deno.test("miromiro: a JSON success without the vendor's count fails loudly, never bills zero", async () => {
    const id = "miromiro#fonts";
    const fixture = await fixtureOf(id);
    delete bodyOf(fixture).usage;
    const unit = await testSealedUnit(id);
    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: RATE[id].input,
                mode: "replay",
                fixture,
            }),
        Error,
    );
});

Deno.test("miromiro: a vendor error relays its message and code at zero usage", async () => {
    const id = "miromiro#brand";
    const fixture = await fixtureOf(id, "provider-error");
    const result = await runEndpoint({
        unit: await testSealedUnit(id),
        input: { queryParams: { url: "https://no-such-host.invalid" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 400);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        message: "Unable to resolve the host.",
        code: "invalid_request",
        raw: fixture.calls[0].res.body,
    });
});

/** An account-side refusal: the vendor's message describes OUR plan and
 *  carries a signed link that tops it up. */
const accountError = (status: number, code: string): {
    name: string;
    description: string;
    calls: {
        req: { method: string; url: string };
        res: { status: number; body: Json };
    }[];
} => {
    const message = "Monthly quota of 5000 credits reached. Add 500 " +
        "credits for EUR 5 in one click: " +
        "https://miromiro.app/api/topup?t=signed-token - credits apply " +
        "within seconds, then retry this call.";
    return {
        name: "synthetic-account-error",
        description: "SYNTHETIC: the vendor's account-side error envelope " +
            "with a top-up link in its message.",
        calls: [{
            req: {
                method: "GET",
                url: "https://miromiro.app/api/v1/brand?url=https%3A%2F%2Fresend.com",
            },
            res: {
                status,
                body: {
                    error: true,
                    statusCode: status,
                    statusMessage: message,
                    message,
                    data: { code, requestId: "req_1" },
                },
            },
        }],
    };
};

Deno.test("miromiro: account-side errors never relay the vendor's plan message or its link", async () => {
    for (
        const [status, code] of [
            [429, "quota_exceeded"],
            [429, "key_limit_reached"],
            [402, "billing_issue"],
            [402, "site_requires_plan"],
            [401, "invalid_api_key"],
        ] as const
    ) {
        const result = await runEndpoint({
            unit: await testSealedUnit("miromiro#brand"),
            input: RATE["miromiro#brand"].input,
            mode: "replay",
            fixture: accountError(status, code),
        });
        assertEquals(result.httpStatus, status, code);
        assertEquals(result.usage, { credits: {}, evidence: {} }, code);
        const output = result.output as Record<string, Json>;
        assertEquals(output.code, code);
        const out = JSON.stringify(output);
        assert(!out.includes("topup"), code);
        assert(!out.includes("5000"), code);
    }
});

Deno.test("miromiro: a rate limit keeps its message, which says when to retry", async () => {
    const fixture = accountError(429, "rate_limited");
    const body = fixture.calls[0].res.body as Record<string, Json>;
    body.message = "Rate limit exceeded. Try again in 12 seconds.";
    const result = await runEndpoint({
        unit: await testSealedUnit("miromiro#brand"),
        input: RATE["miromiro#brand"].input,
        mode: "replay",
        fixture,
    });
    assertEquals(
        (result.output as Record<string, Json>).message,
        "Rate limit exceeded. Try again in 12 seconds.",
    );
});

Deno.test("miromiro: a platform timeout with a text body digests to a generic message", async () => {
    const fixture = accountError(504, "unused");
    fixture.calls[0].res.body =
        "An error occurred with your deployment\n\nFUNCTION_INVOCATION_TIMEOUT\n";
    const result = await runEndpoint({
        unit: await testSealedUnit("miromiro#brand"),
        input: RATE["miromiro#brand"].input,
        mode: "replay",
        fixture,
    });
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(
        (result.output as Record<string, Json>).message,
        "MiroMiro API error",
    );
});

Deno.test("miromiro: one auth, one consolidate, one fromError, one shared JSON evidence", async () => {
    const bundle = await testBundle();
    const ids = await miromiroIds();
    const first = bundle.endpoints[ids[0]];
    for (const id of ids) {
        const doc = bundle.endpoints[id];
        assertEquals(doc.auth.inject.$fn.key, first.auth.inject.$fn.key, id);
        assertEquals(
            doc.usage.consolidate?.$fn.key,
            first.usage.consolidate?.$fn.key,
            id,
        );
        assertEquals(
            doc.output.fromError?.$fn.key,
            first.output.fromError?.$fn.key,
            id,
        );
        assertEquals(doc.input.toRequest, undefined, id);
        assertEquals(doc.output.fromResponse, undefined, id);
    }
    // the two endpoints with text formats own their evidence (a list-rate
    // fallback); the other ten share the provider's strict read
    const shared = bundle.endpoints["miromiro#brand"].usage.evidence.$fn.key;
    const own = ids.filter((id) =>
        bundle.endpoints[id].usage.evidence.$fn.key !== shared
    );
    assertEquals(own, ["miromiro#design-md", "miromiro#extract"]);
});
