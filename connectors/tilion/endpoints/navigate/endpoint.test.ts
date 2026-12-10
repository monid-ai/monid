import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { RunInput } from "@shared/core";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import {
    FOREIGN_SESSION_ID,
    OWNED,
    SESSION_ID,
    withLiveSession,
    ZERO_USAGE,
} from "../../test-support.ts";

const ID = "tilion#session/{session_id}/navigate";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));

Deno.test(`${ID} happy (captured 2026-12-07): status ok, free`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    const result = await runEndpoint({
        unit,
        input: {
            pathParams: { session_id: SESSION_ID },
            body: { url: "https://en.wikipedia.org/wiki/Main_Page" },
        },
        mode: "replay",
        fixture,
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, ZERO_USAGE);
    assertEquals(result.output, fixture.calls[0].res.body);
    assertEquals((result.output as Record<string, unknown>).status, "ok");
});

Deno.test(`${ID} an off-target landing is a 200 with status redirected_off_target (data, not an error)`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}off-target.json`);
    const result = await runEndpoint({
        unit,
        input: {
            pathParams: { session_id: SESSION_ID },
            body: { url: "https://httpbin.org/cookies/set?bench=1" },
        },
        mode: "replay",
        fixture,
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, ZERO_USAGE);
    const out = result.output as Record<string, unknown>;
    assertEquals(out.status, "redirected_off_target");
    assertEquals(out.error, "collapsed_to_entry");
});

Deno.test(`${ID} foreign session: the ownership gate answers 404 as data, zero usage, no upstream call`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: {
            pathParams: { session_id: FOREIGN_SESSION_ID },
            body: { url: "https://example.com/" },
        },
        mode: "replay",
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 404);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, ZERO_USAGE);
    assertEquals(result.resources, undefined);
    assertEquals((result.output as Record<string, unknown>).error, "not_found");
});

Deno.test(`${ID}: the schema gate refuses malformed input before the wire`, async () => {
    const unit = await testSealedUnit(ID);
    const bads: RunInput[] = [
        { pathParams: { session_id: SESSION_ID }, body: {} },
        {
            pathParams: { session_id: SESSION_ID },
            body: { url: "https://example.com/", wait_ms: 1000 },
        },
        {
            pathParams: { session_id: SESSION_ID },
            body: { url: "https://example.com/", tab_id: 7 },
        },
        // other schemes are refused; the next test passes with HTTPS
        {
            pathParams: { session_id: SESSION_ID },
            body: { url: "ftp://example.com/" },
        },
        {
            pathParams: { session_id: SESSION_ID },
            body: { url: "javascript:alert(1)" },
        },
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

Deno.test(`${ID} an upper-case scheme passes the schema gate, as production accepts it (checked 2026-12-10)`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    const result = await runEndpoint({
        unit,
        input: {
            pathParams: { session_id: SESSION_ID },
            body: { url: "HTTPS://en.wikipedia.org/wiki/Main_Page" },
        },
        mode: "replay",
        fixture,
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
});

Deno.test(`${ID} a private address is refused upstream with 400 (captured 2026-12-08): digested, zero usage`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}unsafe-url.json`);
    const result = await runEndpoint({
        unit,
        input: {
            pathParams: { session_id: SESSION_ID },
            body: { url: "http://169.254.169.254/" },
        },
        mode: "replay",
        fixture,
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 400);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, ZERO_USAGE);
    const out = result.output as Record<string, unknown>;
    assertEquals(out.error, "request_refused");
    assertEquals(
        out.message,
        "unsafe url: host '169.254.169.254' resolves to non-public address 169.254.169.254",
    );
});

Deno.test({
    name: `${ID} live (gated on TILION_API_KEY)`,
    ignore: liveSkip("tilion"),
    fn: () =>
        withLiveSession(async (owned, sessionId) => {
            const result = await runEndpoint({
                unit: await testSealedUnit(ID),
                input: {
                    pathParams: { session_id: sessionId },
                    body: { url: "https://example.org/" },
                },
                mode: "live",
                resources: owned,
            });
            assertEquals(
                result.isProviderError,
                false,
                JSON.stringify(result.output),
            );
            const out = result.output as Record<string, unknown>;
            assertEquals(typeof out.status, "string");
            assertEquals(typeof out.final_url, "string");
        }),
});
