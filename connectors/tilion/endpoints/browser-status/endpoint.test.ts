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

const ID = "tilion#session/{session_id}/status";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));

/** The vendor body minus `owner` (Monid's Tilion account), which the
 *  provider's fromResponse drops from every success body. */
const withoutOwner = (body: unknown): Record<string, Json> => {
    const { owner: _owner, ...rest } = body as Record<string, Json>;
    return rest;
};

Deno.test(`${ID} live record (captured 2026-12-07): free read, body relayed without owner`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}live.json`);
    const result = await runEndpoint({
        unit,
        input: { pathParams: { session_id: SESSION_ID } },
        mode: "replay",
        fixture,
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, ZERO_USAGE);
    assertEquals(
        "owner" in (fixture.calls[0].res.body as Record<string, unknown>),
        true,
    );
    assertEquals(result.output, withoutOwner(fixture.calls[0].res.body));
});

Deno.test(`${ID} terminal record (captured 2026-12-07): an ended session still answers 200 here`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}ended.json`);
    const result = await runEndpoint({
        unit,
        input: { pathParams: { session_id: SESSION_ID } },
        mode: "replay",
        fixture,
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, ZERO_USAGE);
    assertEquals(result.output, withoutOwner(fixture.calls[0].res.body));
    assertEquals((result.output as Record<string, unknown>).state, "closed");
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

Deno.test(`${ID}: the schema gate refuses malformed input before the wire`, async () => {
    const unit = await testSealedUnit(ID);
    const bads: RunInput[] = [
        {},
        { pathParams: { id: SESSION_ID } },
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
            assertEquals(typeof out.state, "string");
            assertEquals(typeof out.created_at, "number");
        }),
});
