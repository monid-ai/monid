import { assertEquals, assertRejects } from "@std/assert";
import { directTransport, Engine } from "@monid/connector-engine";
import type { Json } from "@shared/core";
import { testBundle, testSealedUnit } from "@shared/testing";

/**
 * The rules every GetProspect endpoint shares: how the key travels, which
 * answers bill nothing and what of Monid's account is kept from the caller.
 * Answers are written here, not in fixtures: each is one status or one field
 * away from the next.
 */

const FREE = { credits: {}, evidence: {} };

async function answered(id: string, body: Json, status: number, answer: Json) {
    const sent: { url: string; key: string | null }[] = [];
    const engine = new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: (input, init) => {
                sent.push({
                    url: String(input),
                    key: new Headers(init?.headers).get("x-api-key"),
                });
                return Promise.resolve(
                    new Response(JSON.stringify(answer), { status }),
                );
            },
        }),
    });
    const endpoint = await engine.load(await testSealedUnit(id));
    const result = await endpoint.run({ body });
    return { result, sent };
}

const FIND: Json = {
    data: { full_name: "Emily Carter", domain: "intercom.com" },
};
const PERSON: Json = { data: { email: "emily.carter.sample@intercom.com" } };
const failure = (name: string, message: string): Json => ({
    success: false,
    data: null,
    metadata: { timestamp: "2026-12-31T10:49:33.550Z" },
    errors: [{ name, message }],
});

Deno.test("getprospect: the key travels as x-api-key", async () => {
    const { sent } = await answered(
        "getprospect#email/find",
        FIND,
        404,
        failure("NOT_FOUND", "Can't find email"),
    );
    assertEquals(sent, [{
        url: "https://api.getprospect.com/v2/email/find",
        key: "test-key",
    }]);
});

Deno.test("getprospect: a refusal of Monid's account answers a neutral 503", async () => {
    for (const status of [401, 402, 403]) {
        const { result } = await answered(
            "getprospect#email/find",
            FIND,
            status,
            failure("PAYMENT_REQUIRED", "Top up your wallet"),
        );
        assertEquals(result.httpStatus, 503);
        assertEquals(result.providerHttpStatus, status);
        assertEquals(result.usage, FREE);
        assertEquals(JSON.stringify(result.output).includes("Top up"), false);
    }
});

Deno.test("getprospect: a miss, a bad request, a running search and a rate limit are relayed free", async () => {
    for (
        const [status, name] of [
            [400, "VALIDATION_ERROR"],
            [404, "NOT_FOUND"],
            [408, "TIMEOUT"],
            [429, "RATE_LIMIT"],
        ] as const
    ) {
        const body = failure(name, "why");
        const { data: _, ...rest } = body as Record<string, Json>;
        const { result } = await answered(
            "getprospect#email/find",
            FIND,
            status,
            body,
        );
        assertEquals(result.httpStatus, status);
        assertEquals(result.isProviderError, true);
        assertEquals(result.usage, FREE);
        assertEquals(result.output, {
            message: "why",
            error_code: name,
            raw: rest,
        });
    }
});

Deno.test("getprospect: an error that is not the envelope still has a message", async () => {
    const { result } = await answered(
        "getprospect#email/find",
        FIND,
        502,
        "<html>bad gateway</html>",
    );
    assertEquals(result.output, {
        message: "GetProspect API error",
        raw: "<html>bad gateway</html>",
    });
});

Deno.test("getprospect#people/enrich: a person whose email search still runs is free", async () => {
    const person = (status: string): Json => ({
        success: true,
        data: {
            id: "64f1a2b3c4d5e6f7a8b9c0d1",
            full_name: "Emily Carter",
            email: { status },
        },
        metadata: { timestamp: "2026-12-31T10:49:33.550Z" },
    });
    for (
        const [status, billed] of [
            ["searching", 0],
            ["not_found", 1],
            ["valid", 1],
        ] as const
    ) {
        const { result } = await answered(
            "getprospect#people/enrich",
            PERSON,
            200,
            person(status),
        );
        assertEquals(result.usage.evidence, { RESULT: billed });
        // a free answer has no profile
        assertEquals((result.output as { data: Json }).data, {
            id: "64f1a2b3c4d5e6f7a8b9c0d1",
            ...(billed === 1 ? { full_name: "Emily Carter" } : {}),
            email: { status },
        });
    }
});

Deno.test("getprospect: an empty search page is free", async () => {
    for (const id of ["people/search", "companies/search"]) {
        const { result } = await answered(
            `getprospect#${id}`,
            { filters: { company: { domain: { include: ["a.com"] } } } },
            200,
            { success: true, data: [], metadata: {} },
        );
        assertEquals(result.usage, { credits: {}, evidence: { RESULT: 0 } });
    }
});

/** Every key anywhere in a value. */
function keysOf(value: Json): string[] {
    if (value === null || typeof value !== "object") return [];
    if (Array.isArray(value)) return value.flatMap(keysOf);
    return Object.entries(value).flatMap(([k, v]) => [k, ...keysOf(v)]);
}

/** A person as a workspace that already paid for them is shown one. */
const KNOWN: Json = {
    id: "64f1a2b3c4d5e6f7a8b9c0d1",
    full_name: "Emily Carter",
    email: { status: "valid", address: "e@a.com", revealed: true },
    mobile_phone: {
        status: "valid",
        number: "+1",
        numbers: [],
        revealed: true,
    },
    saved: { lists: [{ name: "Another caller's list" }] },
};
const relay = (data: Json, success = true): Json => ({
    success,
    data,
    metadata: { timestamp: "2026-12-31T10:49:33.550Z", credits: { email: 5 } },
});

Deno.test("getprospect#people/search: what another caller paid for is not shown", async () => {
    const { result } = await answered(
        "getprospect#people/search",
        { filters: { company: { domain: { include: ["a.com"] } } } },
        200,
        relay([KNOWN]),
    );
    assertEquals(result.output, {
        success: true,
        data: [{
            id: "64f1a2b3c4d5e6f7a8b9c0d1",
            full_name: "Emily Carter",
            email: { status: "valid" },
            mobile_phone: { status: "valid" },
        }],
        metadata: { timestamp: "2026-12-31T10:49:33.550Z" },
    });
});

Deno.test("getprospect#phone/find: a hit has no email, a miss has no profile", async () => {
    const hit = await answered(
        "getprospect#phone/find",
        PERSON,
        200,
        relay({ status: "valid", number: "+1", person: KNOWN }),
    );
    const { data } = hit.result.output as { data: Record<string, Json> };
    assertEquals(data.number, "+1");
    assertEquals(
        (data.person as Record<string, Json>).email,
        { status: "valid" },
    );
    const missed = relay({ status: "not_found", person: KNOWN }, false);
    const miss = await answered("getprospect#phone/find", PERSON, 200, missed);
    assertEquals(miss.result.output, {
        success: false,
        data: { status: "not_found" },
        metadata: { timestamp: "2026-12-31T10:49:33.550Z" },
    });
    // the same miss as a 404
    const gone = await answered("getprospect#phone/find", PERSON, 404, missed);
    assertEquals(JSON.stringify(gone.result.output).includes("Emily"), false);
});

Deno.test("getprospect#people/enrich: the email, and no number or workspace data", async () => {
    const { result } = await answered(
        "getprospect#people/enrich",
        PERSON,
        200,
        relay(KNOWN),
    );
    const keys = keysOf(result.output as Json);
    for (const key of ["saved", "revealed", "credits", "number", "numbers"]) {
        assertEquals(keys.includes(key), false, key);
    }
    // the address this caller pays for is there
    assertEquals(keys.includes("address"), true);
});

Deno.test("getprospect: the plan's monthly limit is Monid's, a rate limit the caller's", async () => {
    const limited = (payload: Json): Json => ({
        success: false,
        data: null,
        metadata: { timestamp: "2026-12-31T10:49:33.550Z" },
        errors: [{ name: "RATE_LIMIT", message: "Free plan, 300", payload }],
    });
    for (
        const payload of [
            { code: "monthly_limit_reached", window: "month", plan: "Free" },
            { code: "job_exceeds_plan_limit", upgrade_url: "https://a.com" },
        ] as Json[]
    ) {
        const { result } = await answered(
            "getprospect#people/enrich",
            PERSON,
            429,
            limited(payload),
        );
        assertEquals(result.httpStatus, 503);
        assertEquals(result.providerHttpStatus, 429);
        assertEquals(result.usage, FREE);
        assertEquals(JSON.stringify(result.output).includes("plan"), false);
    }
    const { result } = await answered(
        "getprospect#people/enrich",
        PERSON,
        429,
        limited({ window: "minute" }),
    );
    assertEquals(result.httpStatus, 429);
});

Deno.test("getprospect#email/verify: a string that is no address is free", async () => {
    for (
        const [email, billed] of [
            ["gone@acme.com", 1],
            ["not-an-email", 0],
            ["a@b", 0],
            ["a b@acme.com", 0],
            [`${"a".repeat(65)}@acme.com`, 0],
            [`a@${"b".repeat(64)}.com`, 0],
        ] as const
    ) {
        const { result } = await answered(
            "getprospect#email/verify",
            { data: { email } },
            200,
            relay({ email, status: "invalid", domain_status: "invalid" }),
        );
        assertEquals(result.usage.evidence, { RESULT: billed }, email);
        // GetProspect's verdict is relayed either way
        assertEquals(
            (result.output as { data: { status: string } }).data.status,
            "invalid",
        );
    }
});

Deno.test("getprospect: the list limits of company.id and company.domain", async () => {
    const search = (id: string, key: string, count: number) =>
        answered(
            `getprospect#${id}/search`,
            {
                filters: {
                    company: { [key]: { include: Array(count).fill("a.com") } },
                },
            },
            200,
            relay([]),
        );
    await search("people", "id", 20_000);
    await search("companies", "id", 20_000);
    await search("people", "domain", 100);
    await search("companies", "domain", 500);
    await assertRejects(() => search("people", "domain", 101));
    await assertRejects(() => search("companies", "domain", 501));
});

Deno.test("getprospect: provenance, every endpoint runs the provider's fns", async () => {
    const { endpoints } = await testBundle();
    const ids = Object.keys(endpoints).filter((id) =>
        id.startsWith("getprospect#")
    );
    const base = endpoints["getprospect#email/find"];
    const own = [
        "getprospect#people/enrich",
        "getprospect#people/search",
        "getprospect#phone/find",
    ];
    for (const id of ids) {
        const doc = endpoints[id];
        assertEquals(doc.auth.inject.$fn.key, base.auth.inject.$fn.key, id);
        assertEquals(
            doc.lifecycle?.start?.$fn.key,
            base.lifecycle?.start?.$fn.key,
            id,
        );
        assertEquals(
            doc.output?.fromError?.$fn.key,
            base.output?.fromError?.$fn.key,
            id,
        );
        // these three also take out contact values
        assertEquals(
            doc.output?.fromResponse?.$fn.key ===
                base.output?.fromResponse?.$fn.key,
            !own.includes(id),
            id,
        );
    }
});

Deno.test("getprospect: exactly nine endpoints", async () => {
    const bundle = await testBundle();
    assertEquals(
        Object.keys(bundle.endpoints).filter((id) =>
            id.startsWith("getprospect#")
        ).sort(),
        [
            "getprospect#companies/enrich",
            "getprospect#companies/search",
            "getprospect#email/find",
            "getprospect#email/verify",
            "getprospect#people/count",
            "getprospect#people/enrich",
            "getprospect#people/search",
            "getprospect#phone/find",
            "getprospect#search/suggest",
        ],
    );
});
