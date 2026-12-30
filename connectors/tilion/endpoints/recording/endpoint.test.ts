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

const ID = "tilion#session/{session_id}/recording/{action}";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));

Deno.test(`${ID} start (captured 2026-12-07): the recording state, free`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}start.json`);
    const result = await runEndpoint({
        unit,
        input: {
            pathParams: { session_id: SESSION_ID, action: "start" },
            body: {},
        },
        mode: "replay",
        fixture,
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, ZERO_USAGE);
    assertEquals(result.output, fixture.calls[0].res.body);
    assertEquals((result.output as Record<string, unknown>).state, "recording");
});

Deno.test(`${ID} stop (captured 2026-12-07): state stopped with the download URLs`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}stop.json`);
    const result = await runEndpoint({
        unit,
        input: {
            pathParams: { session_id: SESSION_ID, action: "stop" },
            body: {},
        },
        mode: "replay",
        fixture,
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, ZERO_USAGE);
    assertEquals((result.output as Record<string, unknown>).state, "stopped");
});

Deno.test(`${ID} foreign session: the ownership gate answers 404 as data, zero usage, no upstream call`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: {
            pathParams: { session_id: FOREIGN_SESSION_ID, action: "start" },
            body: {},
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
        { pathParams: { session_id: SESSION_ID, action: "status" }, body: {} },
        { pathParams: { session_id: SESSION_ID, action: "begin" }, body: {} },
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
                    pathParams: { session_id: sessionId, action: "start" },
                    body: {},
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
            assertEquals(typeof out.state, "string");
            assertEquals(typeof out.paused, "boolean");
        }),
});
