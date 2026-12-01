import { directTransport, Engine } from "@monid/connector-engine";
import { type Json, RunKind } from "@shared/core";
import { loadFixture, runEndpoint, testSealedUnit } from "@shared/testing";
import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";

const endpointId = "geo-probe#regional-search";
const fixtureDirectory = fromFileUrl(
    new URL("../../fixtures/", import.meta.url),
);
const input = {
    body: {
        prompt:
            "Which official sources explain how to plan a public transit trip in Tokyo?",
        region: "JP",
    },
};

Deno.test("GEO Probe reuses the start key while the gateway completes an in-flight search", async () => {
    const unit = await testSealedUnit(endpointId);
    const fixture = await loadFixture(
        `${fixtureDirectory}synthetic-answer.json`,
    );
    const requestKeys: (string | null)[] = [];
    const engine = new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-credential" }),
            fetch: (url, init) => {
                const headers = new Headers(init?.headers);
                requestKeys.push(headers.get("idempotency-key"));
                assertEquals(
                    String(url),
                    "https://humanshot.dev/v1/marketplace/chat",
                );
                assertEquals(init?.method, "POST");
                assertEquals(
                    headers.get("x-api-key"),
                    "test-credential",
                );
                assertEquals(init?.body, JSON.stringify(input.body));
                if (requestKeys.length === 1) {
                    return Promise.resolve(Response.json(
                        { code: "search_in_progress", error: "Still running" },
                        { status: 409, headers: { "Retry-After": "2" } },
                    ));
                }
                return Promise.resolve(
                    Response.json(fixture.calls[0].res.body),
                );
            },
        }),
    });
    const endpoint = await engine.load(unit);

    const started = await endpoint.start(input, { runId: "geo-probe-test" });
    assert(started.kind === RunKind.RUNNING);
    assertEquals(requestKeys, []);
    const pending = await endpoint.poll(input, started.state);
    assert(pending.kind === RunKind.RUNNING);
    assertEquals(pending.pollAfterMs, 2_000);
    assertEquals(requestKeys, ["geo-probe-test:regional-search"]);
    const completed = await endpoint.poll(input, pending.state);
    assert(completed.kind === RunKind.COMPLETED);
    assertEquals(requestKeys, [
        "geo-probe-test:regional-search",
        "geo-probe-test:regional-search",
    ]);
    assertEquals(completed.httpStatus, 200);
    assertEquals(completed.output, fixture.calls[0].res.body);
    assertEquals(completed.usage, {
        credits: { default: 1 },
        evidence: { CALL: 1 },
    });
});

Deno.test("GEO Probe forwards unauthorized status without metering a request", async () => {
    const unit = await testSealedUnit(endpointId);
    const fixture = await loadFixture(
        `${fixtureDirectory}synthetic-unauthorized.json`,
    );
    const result = await runEndpoint({ unit, input, mode: "replay", fixture });

    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.output, fixture.calls[0].res.body);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("GEO Probe completes an idempotency conflict without retrying or metering it", async () => {
    const unit = await testSealedUnit(endpointId);
    const fixture = await loadFixture(
        `${fixtureDirectory}synthetic-unauthorized.json`,
    );
    const [call] = fixture.calls;
    const conflict = {
        code: "idempotency_conflict",
        error: "Key already used",
    };
    const result = await runEndpoint({
        unit,
        input,
        mode: "replay",
        fixture: {
            ...fixture,
            calls: [{
                ...call,
                res: { ...call.res, status: 409, body: conflict },
            }],
        },
    });

    assertEquals(result.httpStatus, 409);
    assertEquals(result.isProviderError, true);
    assertEquals(result.output, conflict);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("GEO Probe replays a recorded result and public source for Japan", async () => {
    const unit = await testSealedUnit(endpointId);
    const fixture = await loadFixture(fromFileUrl(
        new URL("./fixtures/recorded-regional-search.json", import.meta.url),
    ));
    const [call] = fixture.calls;
    const result = await runEndpoint({
        unit,
        input: { body: call.req.body },
        mode: "replay",
        fixture,
    });

    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.output, call.res.body);
    assertEquals(result.usage, {
        credits: { default: 1 },
        evidence: { CALL: 1 },
    });
});

Deno.test("GEO Probe rejects invalid regions, blank prompts, and session continuation", async () => {
    const unit = await testSealedUnit(endpointId);
    const invalidBodies: Json[] = [
        { prompt: input.body.prompt },
        { prompt: input.body.prompt, region: "DE" },
        { prompt: " \n ", region: "KR" },
        { ...input.body, sessionId: "previous-search" },
    ];
    for (const body of invalidBodies) {
        await assertRejects(
            () => runEndpoint({ unit, input: { body }, mode: "replay" }),
            Error,
            "INVALID_INPUT",
        );
    }
});
