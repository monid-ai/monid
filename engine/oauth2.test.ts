import { assertEquals, assertRejects } from "@std/assert";
import { createTokenSource } from "./oauth2.ts";
import { EngineError, EngineErrorCode } from "./errors.ts";

const URL_ = "https://id.example.com/token";
const CLIENT = { clientId: "abc", clientSecret: "s e+c" };
const OPTS = { provider: "example", requestMs: 1000 };

function issuer(status: number, body: unknown) {
    const seen: { auth: string | null; body: string }[] = [];
    const fetchImpl = ((_input: unknown, init?: RequestInit) => {
        seen.push({
            auth: new Headers(init?.headers).get("authorization"),
            body: String(init?.body),
        });
        return Promise.resolve(
            new Response(JSON.stringify(body), { status }),
        );
    }) as typeof fetch;
    return { seen, fetchImpl };
}

Deno.test("client credentials: one exchange per lifetime, shared by concurrent calls", async () => {
    const { seen, fetchImpl } = issuer(200, {
        access_token: "t1",
        expires_in: 1800,
    });
    let clock = 0;
    const tokens = createTokenSource(fetchImpl, () => clock);
    const both = await Promise.all([
        tokens(URL_, CLIENT, OPTS),
        tokens(URL_, CLIENT, OPTS),
    ]);
    assertEquals(both, ["t1", "t1"]);
    await tokens(URL_, CLIENT, OPTS);
    assertEquals(seen.length, 1);
    assertEquals(seen[0].body, "grant_type=client_credentials");
    assertEquals(seen[0].auth, "Basic " + btoa("abc:s%20e%2Bc"));

    // within a minute of expiry it asks again
    clock = 1741_000;
    await tokens(URL_, CLIENT, OPTS);
    assertEquals(seen.length, 2);
});

Deno.test("client credentials: a refusal is a credential error, a server fault is retriable", async () => {
    for (
        const [status, code] of [
            [401, EngineErrorCode.MISSING_CREDENTIAL],
            [503, EngineErrorCode.EXECUTION_FAILED],
            [429, EngineErrorCode.EXECUTION_FAILED],
        ] as const
    ) {
        const { fetchImpl } = issuer(status, { error: "x" });
        const error = await assertRejects(
            () => createTokenSource(fetchImpl)(URL_, CLIENT, OPTS),
            EngineError,
        );
        assertEquals(error.code, code, String(status));
    }
});
