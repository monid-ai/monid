import { assertEquals, assertRejects } from "@std/assert";
import type { RunInput } from "@shared/core";
import { runEndpoint, testSealedUnit } from "@shared/testing";
import { OWNED, SESSION_ID, ZERO_USAGE } from "../../test-support.ts";

const ID = "tilion#sessions";

Deno.test(`${ID} served from the ownership window: the one owned row, no upstream call`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: {},
        mode: "replay",
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, ZERO_USAGE);
    assertEquals(result.output, {
        count: 1,
        sessions: [{
            session_id: SESSION_ID,
            region: "us",
            exit_tier: "datacenter",
            persona: "tenant-314e5055eb398f3f9fd71446",
            created_at: 1796626755.4034765,
            expires_at: 1796627055.413898,
            synced_at: "2026-12-07T06:59:15.000Z",
        }],
    });
});

Deno.test(`${ID}: the schema gate refuses malformed input before the wire`, async () => {
    const unit = await testSealedUnit(ID);
    const bads: RunInput[] = [
        { queryParams: { owner: "everyone" } },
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

Deno.test(`${ID} with nothing owned: an empty list, never the pooled vendor list`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: {},
        mode: "replay",
        resources: [],
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.output, { sessions: [], count: 0 });
});
