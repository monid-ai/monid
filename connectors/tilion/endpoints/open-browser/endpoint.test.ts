import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import { directTransport, Engine } from "@monid/connector-engine";
import {
    OWNED,
    SESSION_ID,
    withLiveSession,
    ZERO_USAGE,
} from "../../test-support.ts";

const ID = "tilion#session";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));

Deno.test(`${ID} happy (captured 2026-12-07, residential always): 201 provisions the browser-session seed, free call, owner dropped`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    const result = await runEndpoint({
        unit,
        // no residential field: toRequest adds residential true (the
        // fixture request body carries it)
        input: { body: { region: "us" } },
        mode: "replay",
        fixture,
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 201);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, ZERO_USAGE);
    // `owner` names Monid's Tilion account: the provider's fromResponse
    // drops it, everything else is relayed
    const { owner: _owner, ...relayed } = fixture.calls[0].res.body as Record<
        string,
        Json
    >;
    assertEquals(typeof _owner, "string");
    assertEquals(result.output, relayed);
    const seed = result.resources?.provisions?.[0];
    assertEquals(seed?.resource, "tilion/browser-session");
    assertEquals(seed?.externalId, SESSION_ID);
    assertEquals(seed?.identifier, SESSION_ID);
    assertEquals(seed?.data, {
        session_id: SESSION_ID,
        created_at: 1796626755.4034765,
        region: "us",
        exit_tier: "residential",
        persona: "tenant-314e5055eb398f3f9fd71446",
        expires_at: 1796627055.413898,
    });
});

Deno.test(`${ID} a 422 ttl_exceeds_plan is data: digested slug, zero usage, nothing provisioned`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-ttl-exceeds-plan.json`,
    );
    const result = await runEndpoint({
        unit,
        input: { body: { ttl: 50000 } },
        mode: "replay",
        fixture,
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 422);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, ZERO_USAGE);
    const out = result.output as Record<string, unknown>;
    assertEquals(out.error, "ttl_exceeds_plan");
    assertEquals(
        out.message,
        "ttl is above your plan's maximum of 1800 seconds",
    );
    assertEquals(result.resources, undefined);
});

Deno.test(`${ID} the residential switch on the wire: always true (the caller cannot send it)`, async () => {
    // replay matches method and URL only, so capture the issued body
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    const bodies: unknown[] = [];
    const engine = new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: (_input, init) => {
                bodies.push(JSON.parse(String(init?.body)));
                return Promise.resolve(
                    new Response(JSON.stringify(fixture.calls[0].res.body), {
                        status: 201,
                        headers: { "content-type": "application/json" },
                    }),
                );
            },
        }),
        resources: { owned: () => Promise.resolve([]) },
    });
    const loaded = await engine.load(await testSealedUnit(ID));
    await loaded.run({ body: { region: "us" } });
    await loaded.run({ body: { region: "us", proxy_type: "isp" } });
    assertEquals(bodies, [
        { residential: true, region: "us" },
        { residential: true, region: "us", proxy_type: "isp" },
    ]);
});

Deno.test(`${ID}: the schema gate refuses malformed input before the wire`, async () => {
    const unit = await testSealedUnit(ID);
    const bads: RunInput[] = [
        { body: { stealth: false } },
        { body: { region: "zz" } },
        { body: { proxy: { server: "http://proxy:8080" } } },
        { body: { ttl: 2 } },
        { body: { geo: { zip: "123" } } },
        // not offered: Monid's account ignores false (every session exits
        // residential), so the binding omits it
        { body: { residential: false } },
        { body: { residential: true } },
    ];
    for (const bad of bads) {
        await assertRejects(
            () =>
                runEndpoint({
                    unit,
                    input: bad,
                    mode: "replay",
                    resources: OWNED,
                }),
            Error,
            "INVALID_INPUT",
        );
    }
});

Deno.test({
    name: `${ID} live (gated on TILION_API_KEY)`,
    ignore: liveSkip("tilion"),
    // withLiveSession opens through this endpoint and releases the session
    fn: () =>
        withLiveSession((owned, sessionId) => {
            const data = owned[0].data as Record<string, unknown>;
            assertEquals(owned[0].resource, "tilion/browser-session");
            assertEquals(data.session_id, sessionId);
            assertEquals(data.exit_tier, "residential");
            assertEquals(typeof data.created_at, "number");
            return Promise.resolve();
        }),
});

Deno.test(`${ID} an account 402 (wallet, plan or premium traffic) answers a neutral provider_unavailable: no top-up text, no links, no raw body`, async () => {
    const unit = await testSealedUnit(ID);
    for (
        const name of [
            "synthetic-402-insufficient-credits",
            "synthetic-402-quota-exceeded",
            "synthetic-402-premium-egress-exhausted",
        ]
    ) {
        const fixture = await loadFixture(`${fixturesDir}${name}.json`);
        const result = await runEndpoint({
            unit,
            input: { body: { region: "us" } },
            mode: "replay",
            fixture,
            resources: OWNED,
        });
        assertEquals(result.isProviderError, true, name);
        assertEquals(result.usage, ZERO_USAGE, name);
        assertEquals(result.resources, undefined, name);
        assertEquals(result.output, {
            error: "provider_unavailable",
            message:
                "The browser provider is temporarily unavailable. Try again later.",
            retryable: true,
        }, name);
    }
});

Deno.test(`${ID} a 429 concurrency_limit is the shared account's cap: busy capacity, wait and retry, no limit or plan fields`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-429-concurrency-limit.json`,
    );
    const result = await runEndpoint({
        unit,
        input: { body: { region: "us" } },
        mode: "replay",
        fixture,
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 429);
    assertEquals(result.usage, ZERO_USAGE);
    assertEquals(result.output, {
        error: "concurrency_limit",
        message: "Browser capacity is busy right now. Wait a minute and " +
            "retry, and close sessions you no longer need.",
        retryable: true,
    });
});

/** The 402 fixture's create call, answered with another status and body. */
const refusedWith = async (status: number, body: Json) => {
    const fixture = structuredClone(
        await loadFixture(
            `${fixturesDir}synthetic-402-insufficient-credits.json`,
        ),
    );
    fixture.calls[0].res = { status, body };
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: { region: "us" } },
        mode: "replay",
        fixture,
        resources: OWNED,
    });
    assertEquals(result.httpStatus, status);
    assertEquals(result.usage, ZERO_USAGE);
    return result.output;
};

Deno.test(`${ID} a suspended account and every refusal of Monid's key answer the same neutral body`, async () => {
    const cases: [number, Json][] = [
        [403, {
            error: "account_suspended",
            message: "The account was suspended; contact support.",
        }],
        [401, "Missing API key (Authorization: Bearer ph_...)"],
        [401, "Invalid API key"],
        [
            429,
            "invalid API key; too many failed attempts from this address, retry later",
        ],
        [403, "this API key lacks the 'sessions:write' scope"],
        // Tilion documents a plain string here but not its wording
        [402, "API key spend limit reached"],
        [402, "Spending limit reached"],
        [402, "This key has used its credit limit"],
    ];
    for (const [status, detail] of cases) {
        assertEquals(
            await refusedWith(status, { detail }),
            {
                error: "provider_unavailable",
                message:
                    "The browser provider is temporarily unavailable. Try again later.",
                retryable: true,
            },
            JSON.stringify(detail),
        );
    }
    // the buyer's own bad request keeps its message, whatever its URL says
    const detail = "unsafe url: http://10.0.0.1/credit-limit?api_key=1";
    assertEquals(await refusedWith(400, { detail }), {
        error: "request_refused",
        message: detail,
        raw: { detail },
    });
});

Deno.test(`${ID} a 429 rate_limited is Monid's shared key: wait and retry, no limit or scope`, async () => {
    assertEquals(
        await refusedWith(429, {
            detail: {
                error: "rate_limited",
                message: "Rate limit of 120 requests per minute reached",
                limit: 120,
                window_seconds: 60,
                scope: "api_key",
                retry_after_seconds: 12,
            },
        }),
        {
            error: "rate_limited",
            message: "Too many browser requests right now. Wait and retry.",
            retryable: true,
            retry_after_seconds: 12,
        },
    );
});

Deno.test(`${ID} plan and wallet fields are dropped from any error body; the caller's own facts (max_ttl) stay`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-ttl-exceeds-plan-with-plan-fields.json`,
    );
    const result = await runEndpoint({
        unit,
        input: { body: { ttl: 50000 } },
        mode: "replay",
        fixture,
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 422);
    assertEquals(result.output, {
        error: "ttl_exceeds_plan",
        message: "ttl is above your plan's maximum of 1800 seconds",
        raw: {
            detail: {
                error: "ttl_exceeds_plan",
                max_ttl: 1800,
                message: "ttl is above your plan's maximum of 1800 seconds",
            },
        },
    });
});
