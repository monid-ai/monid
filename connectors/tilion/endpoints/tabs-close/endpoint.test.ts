import { assertEquals, assertRejects } from "@std/assert";
import type { RunInput } from "@shared/core";
import { liveSkip, runEndpoint, testSealedUnit } from "@shared/testing";
import { directTransport, Engine } from "@monid/connector-engine";
import {
    FOREIGN_SESSION_ID,
    OWNED,
    SESSION_ID,
    withLiveSession,
    ZERO_USAGE,
} from "../../test-support.ts";

const ID = "tilion#session/{session_id}/tabs/{tab_id}";
const TAB_ID = "ECF6AC58F29C6F89E7D3A686C9E0BB9B";

Deno.test(`${ID} happy (204 as production answered 2026-12-09): DELETE on the tab's path, no body, free`, async () => {
    // a replay fixture cannot hold a 204 (no body), so answer it here and
    // capture what the engine issued
    const issued: string[] = [];
    const engine = new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: (input, init) => {
                issued.push(`${init?.method} ${String(input)}`);
                return Promise.resolve(new Response(null, { status: 204 }));
            },
        }),
        resources: { owned: () => Promise.resolve(OWNED) },
    });
    const loaded = await engine.load(await testSealedUnit(ID));
    const result = await loaded.run({
        pathParams: { session_id: SESSION_ID, tab_id: TAB_ID },
    });
    assertEquals(issued, [
        `DELETE https://back.tilion.dev/v1/session/${SESSION_ID}/tabs/${TAB_ID}`,
    ]);
    assertEquals(result.httpStatus, 204);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, ZERO_USAGE);
    assertEquals(result.output, null);
});

Deno.test(`${ID} foreign session: the ownership gate answers 404 as data, zero usage, no upstream call`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: {
            pathParams: {
                session_id: FOREIGN_SESSION_ID,
                tab_id: "ECF6AC58F29C6F89E7D3A686C9E0BB9B",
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
        { pathParams: { session_id: SESSION_ID } },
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
            const opened = (await runEndpoint({
                unit: await testSealedUnit(
                    "tilion#session/{session_id}/tabs/open",
                ),
                input: {
                    pathParams: { session_id: sessionId },
                    body: { url: "https://example.org/" },
                },
                mode: "live",
                resources: owned,
            })).output as Record<string, unknown>;
            const result = await runEndpoint({
                unit: await testSealedUnit(ID),
                input: {
                    pathParams: {
                        session_id: sessionId,
                        tab_id: String(opened.tab_id),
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
            assertEquals(result.httpStatus, 204);
        }),
});
