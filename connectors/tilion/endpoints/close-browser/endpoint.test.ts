import { assertEquals } from "@std/assert";
import { runEndpoint, testSealedUnit } from "@shared/testing";
import {
    FOREIGN_SESSION_ID,
    OWNED,
    SESSION_ID,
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
