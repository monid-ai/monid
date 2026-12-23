import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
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

const ID = "tilion#extract";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));

Deno.test(`${ID} happy (captured 2026-12-07): status ok, free, marks the session for reconcile`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    const result = await runEndpoint({
        unit,
        input: {
            body: {
                url: "https://example.com",
                session_id: SESSION_ID,
                formats: ["markdown"],
            },
        },
        mode: "replay",
        fixture,
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, ZERO_USAGE);
    assertEquals(result.output, fixture.calls[0].res.body);
    assertEquals(result.resources, {
        reconciles: [{
            resource: "tilion/browser-session",
            externalId: SESSION_ID,
        }],
    });
});

Deno.test(`${ID} a challenged read (synthetic) is a 200 with status challenged, free`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-challenged.json`,
    );
    const result = await runEndpoint({
        unit,
        input: {
            body: {
                url: "https://example.com/protected",
                session_id: SESSION_ID,
            },
        },
        mode: "replay",
        fixture,
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, ZERO_USAGE);
    assertEquals(result.output, fixture.calls[0].res.body);
    assertEquals(
        (result.output as Record<string, unknown>).status,
        "challenged",
    );
});

Deno.test(`${ID} foreign session: the ownership gate answers 404 as data, zero usage, no upstream call`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: {
            body: {
                url: "https://example.com",
                session_id: FOREIGN_SESSION_ID,
            },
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
        { body: { url: "https://example.com" } },
        {
            body: {
                url: "https://example.com",
                session_id: SESSION_ID,
                formats: [],
            },
        },
        {
            body: {
                url: "https://example.com",
                session_id: SESSION_ID,
                async_mode: true,
            },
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

Deno.test({
    name: `${ID} live (gated on TILION_API_KEY)`,
    ignore: liveSkip("tilion"),
    fn: () =>
        withLiveSession(async (owned, sessionId) => {
            const result = await runEndpoint({
                unit: await testSealedUnit(ID),
                input: {
                    body: {
                        session_id: sessionId,
                        url: "https://example.com/",
                    },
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
            assertEquals(typeof out.markdown, "string");
        }),
});

Deno.test(`${ID} premium_required describes Monid's plan: it becomes a plain notice, the rest is relayed`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-premium-required.json`,
    );
    const result = await runEndpoint({
        unit,
        input: {
            body: {
                url: "https://example.com/protected",
                session_id: SESSION_ID,
            },
        },
        mode: "replay",
        fixture,
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, ZERO_USAGE);
    assertEquals(result.output, {
        ...(fixture.calls[0].res.body as Record<string, Json>),
        premium_required: "residential unlock unavailable",
    });
});
