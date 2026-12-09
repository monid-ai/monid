import { assertEquals, assertRejects } from "@std/assert";
import { liveSkip, runEndpoint, testSealedUnit } from "@shared/testing";
import {
    FOREIGN_SESSION_ID,
    OWNED,
    SESSION_ID,
    withLiveSession,
    ZERO_USAGE,
} from "../../test-support.ts";

const ID = "tilion#session/{session_id}";

Deno.test(`${ID} local ack (202): no upstream call, the success settle marks the session released`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: { pathParams: { session_id: SESSION_ID } },
        mode: "replay",
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 202);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, ZERO_USAGE);
    assertEquals(
        (result.output as Record<string, unknown>).status,
        "close_requested",
    );
    assertEquals(result.resources, {
        releases: [{
            resource: "tilion/browser-session",
            externalId: SESSION_ID,
        }],
    });
});

Deno.test(`${ID} foreign session: the ownership gate answers 404 as data, zero usage, no upstream call`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: { pathParams: { session_id: FOREIGN_SESSION_ID } },
        mode: "replay",
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 404);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, ZERO_USAGE);
    assertEquals(result.resources, undefined);
    assertEquals((result.output as Record<string, unknown>).error, "not_found");
});

Deno.test(`${ID}: the schema gate refuses an empty session_id before the wire (the local ack above is its passing twin)`, async () => {
    const unit = await testSealedUnit(ID);
    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: { pathParams: { session_id: "" } },
                mode: "replay",
                resources: OWNED,
            }),
        Error,
        "INVALID_INPUT",
    );
});

Deno.test({
    name: `${ID} live (gated on TILION_API_KEY)`,
    ignore: liveSkip("tilion"),
    fn: () =>
        withLiveSession(async (owned, sessionId) => {
            const result = await runEndpoint({
                unit: await testSealedUnit(ID),
                input: { pathParams: { session_id: sessionId } },
                mode: "live",
                resources: owned,
            });
            assertEquals(
                result.isProviderError,
                false,
                JSON.stringify(result.output),
            );
            const out = result.output as Record<string, unknown>;
            assertEquals(result.httpStatus, 202);
            assertEquals(out.status, "close_requested");
            assertEquals(result.resources?.releases?.length, 1);
        }),
});
