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

const ID = "tilion#session/{session_id}/act";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));

Deno.test(`${ID} foreign session: the ownership gate answers 404 as data, zero usage, no upstream call`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: {
            pathParams: { session_id: FOREIGN_SESSION_ID },
            body: { action: "press", key: "Enter" },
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
        {
            pathParams: { session_id: SESSION_ID },
            body: { action: "double_click", selector: "a" },
        },
        {
            pathParams: { session_id: SESSION_ID },
            body: { action: "scroll", dy: 300000 },
        },
        {
            pathParams: { session_id: SESSION_ID },
            body: { action: "click", selector: "a", tab_id: "x" },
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

/** Every action Tilion accepts, each on its own captured chain
 *  (2026-12-07): all free, all relayed whole. */
const ACTIONS: [string, Record<string, unknown>][] = [
    ["fill", {
        "action": "fill",
        "selector": "#searchInput",
        "text": "Cloud browser",
    }],
    ["type", { "action": "type", "selector": "#searchInput", "text": "x" }],
    ["press", { "action": "press", "key": "Enter" }],
    ["scroll", { "action": "scroll", "dy": 300 }],
    ["hover", {
        "action": "hover",
        "selector": "html>body:nth-child(2)>a:nth-child(2)",
    }],
    ["right-click", {
        "action": "right_click",
        "selector": "html>body:nth-child(2)>a:nth-child(2)",
    }],
    ["drag", {
        "action": "drag",
        "selector": "html>body:nth-child(2)>a:nth-child(2)",
        "target_selector": "#searchInput",
    }],
    ["set-range", {
        "action": "set_range",
        "selector":
            "#content>div:nth-child(1)>div:nth-child(3)>input:nth-child(1)",
        "text": "3.5",
    }],
    ["set-clipboard", { "action": "set_clipboard", "text": "paste me" }],
    ["wait-for", { "action": "wait_for", "selector": "#searchInput" }],
];

Deno.test(`${ID} every action (captured 2026-12-07): ok true, free`, async () => {
    const unit = await testSealedUnit(ID);
    for (const [name, body] of ACTIONS) {
        const fixture = await loadFixture(`${fixturesDir}${name}.json`);
        const result = await runEndpoint({
            unit,
            input: {
                pathParams: { session_id: SESSION_ID },
                body: body as Record<string, string | number>,
            },
            mode: "replay",
            fixture,
            resources: OWNED,
        });
        assertEquals(result.httpStatus, 200, name);
        assertEquals(result.usage, ZERO_USAGE, name);
        assertEquals(result.output, fixture.calls[0].res.body, name);
        assertEquals((result.output as Record<string, unknown>).ok, true, name);
    }
});

Deno.test(`${ID} a 404 from the vendor is data: digested slug, zero usage`, async () => {
    const unit = await testSealedUnit(ID);
    for (
        const [name, body, slug] of [
            [
                "click-no-match",
                { action: "click", by_text: "Medium" },
                "no_clickable_element_matching_text",
            ],
            ["set-range-not-found", {
                action: "set_range",
                selector: "input[type=range]",
                text: "3",
            }, "element_not_found"],
        ] as const
    ) {
        const fixture = await loadFixture(`${fixturesDir}${name}.json`);
        const result = await runEndpoint({
            unit,
            input: { pathParams: { session_id: SESSION_ID }, body },
            mode: "replay",
            fixture,
            resources: OWNED,
        });
        assertEquals(result.httpStatus, 404, name);
        assertEquals(result.isProviderError, true, name);
        assertEquals(result.usage, ZERO_USAGE, name);
        const out = result.output as Record<string, unknown>;
        assertEquals(out.error, slug, name);
        assertEquals(out.raw, fixture.calls[0].res.body, name);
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
                    pathParams: { session_id: sessionId },
                    body: { action: "scroll", dy: 200 },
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
            assertEquals(out.ok, true);
        }),
});
