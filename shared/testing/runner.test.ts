import { assert, assertRejects } from "@std/assert";
import { z } from "zod";
import type { ConnectorSource } from "@shared/core";
import {
    defineEndpoint,
    defineProvider,
    presets,
    sealUnit,
} from "@shared/core";
import { ENGINE_VERSION, validateInput } from "@monid/connector-engine";
import { compileBundle } from "@shared/compiler";
import type { Fixture } from "./fixtures.ts";
import { assertInputAccepted, runEndpoint } from "./runner.ts";

const COMPILE_OPTS = {
    compilerVersion: "0.1.0",
    builtWithEngineVersion: ENGINE_VERSION,
    catalogVersion: "0.0.0-test",
    generatedAt: "1970-01-01T00:00:00.000Z",
    leafCategories: [{ id: "demo-accepted", displayName: "Demo Accepted" }],
} as const;

/** Three endpoints: a clean success, a real schema rejection, and a URL with
 *  an unresolved placeholder whose gate accepts everything. */
function demoConnector(): ConnectorSource[] {
    const meta = (displayName: string, summary: string) => ({
        displayName,
        summary,
        categories: ["demo-accepted"],
    });
    return [{
        provider: defineProvider({
            name: "demo-accepted",
            meta: { displayName: "Demo", summary: "Demo provider." },
            auth: { inject: presets.auth.header("x-demo-key") },
            request: { baseUrl: "https://api.demo.test" },
        }),
        endpoints: [
            {
                name: "ok",
                def: defineEndpoint({
                    endpoint: "/ok",
                    meta: meta("Ok", "Succeeds."),
                    request: { method: "GET", path: "/ok" },
                    usage: { model: { kind: "FREE" } },
                }),
            },
            {
                name: "reject",
                def: defineEndpoint({
                    endpoint: "/reject",
                    meta: meta("Reject", "Requires a non-empty q."),
                    request: { method: "POST", path: "/reject" },
                    input: {
                        schema: {
                            body: z.strictObject({ q: z.string().min(1) }),
                        },
                    },
                    usage: { model: { kind: "FREE" } },
                }),
            },
            {
                name: "downstream",
                def: defineEndpoint({
                    endpoint: "/downstream",
                    meta: meta(
                        "Downstream",
                        "Needs a path param at execution.",
                    ),
                    request: { method: "GET", path: "/items/{id}" },
                    input: { schema: {} }, // the gate accepts everything
                    usage: { model: { kind: "FREE" } },
                }),
            },
        ],
    }];
}

let cachedBundle: ReturnType<typeof compileBundle> | undefined;
function bundle() {
    cachedBundle ??= compileBundle(demoConnector(), COMPILE_OPTS);
    return cachedBundle;
}
async function unit(id: string) {
    return sealUnit(await bundle(), id);
}

Deno.test("assertInputAccepted: a genuine schema rejection still fails", async () => {
    const u = await unit("demo-accepted#reject");
    const error = await assertRejects(() =>
        assertInputAccepted({
            unit: u,
            input: { body: { q: "" } },
            mode: "replay",
        })
    );
    assert(error instanceof Error, String(error));
    assert(
        error.message.includes(
            "the schema gate REJECTED an input that must pass",
        ),
        error.message,
    );
});

Deno.test("assertInputAccepted: a downstream INVALID_INPUT after an accepted gate passes", async () => {
    const u = await unit("demo-accepted#downstream");
    // The authoritative gate check accepts {} (empty compiled input schema).
    validateInput(u.doc, {});
    // substituteUrl throws INVALID_INPUT for the unresolved {id} — prove it,
    // then prove the helper does not mistake it for a schema rejection.
    const downstream = await assertRejects(() =>
        runEndpoint({ unit: u, input: {}, mode: "replay" })
    );
    assert(downstream instanceof Error, String(downstream));
    assert(downstream.message.includes("INVALID_INPUT"), downstream.message);

    await assertInputAccepted({ unit: u, input: {}, mode: "replay" });
});

Deno.test("assertInputAccepted: a clean successful run passes", async () => {
    const u = await unit("demo-accepted#ok");
    const fixture = (): Fixture => ({
        name: "ok",
        description: "one successful call",
        calls: [{
            req: { method: "GET", url: u.doc.request.url },
            res: { status: 200, body: { ok: true } },
        }],
    });
    // Prove the run itself succeeds before asking the helper about it.
    const completed = await runEndpoint({
        unit: u,
        input: {},
        mode: "replay",
        fixture: fixture(),
    });
    assert(completed.httpStatus === 200);
    await assertInputAccepted({
        unit: u,
        input: {},
        mode: "replay",
        fixture: fixture(),
    });
});
