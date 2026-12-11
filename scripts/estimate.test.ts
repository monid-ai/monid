import { assertEquals } from "@std/assert";
import { z } from "zod";
import {
    defineEndpoint,
    defineProvider,
    defineResource,
    presets,
    UsageModelKind,
} from "@shared/core";
import { compileBundle } from "@shared/compiler";
import { ENGINE_VERSION } from "@monid/connector-engine";
import { estimateEndpoint } from "./estimate.ts";

const OPTS = {
    compilerVersion: "0.1.0",
    builtWithEngineVersion: ENGINE_VERSION,
    catalogVersion: "0.0.0-test",
    generatedAt: "1970-01-01T00:00:00.000Z",
    leafCategories: [{ id: "demo-cat", displayName: "Demo Category" }],
} as const;

async function makeBundle() {
    const provider = defineProvider({
        name: "estdemo",
        meta: { displayName: "Estimate Demo", summary: "Estimate demo." },
        auth: { inject: presets.auth.header("x-demo-key") },
        request: { baseUrl: "https://api.estdemo.test" },
        usage: {
            model: {
                kind: UsageModelKind.PER_CALL,
                consumes: { credit: "default", amount: 0.25 },
            },
            credits: { default: { label: "Demo credits" } },
        },
    });
    const resource = defineResource({
        slug: "widget",
        meta: { displayName: "Widget", summary: "A demo widget." },
        data: z.strictObject({ label: z.string() }),
        usage: {
            period: { unit: "MONTH", count: 1, anchor: "CREATION_TIME" },
            lines: { rent: { consumes: { credit: "default", amount: 1 } } },
        },
        lifecycle: {
            verify: async ({ utils }) => {
                const res = await utils.http({ method: "GET", path: "/w" });
                return { active: res.status === 200 };
            },
            release: async ({ utils }) => {
                await utils.http({ method: "DELETE", path: "/w" });
                return { released: true };
            },
            refresh: async ({ utils }) => {
                const res = await utils.http({ method: "GET", path: "/w" });
                return { active: res.status === 200 };
            },
        },
    });
    const plain = defineEndpoint({
        meta: {
            displayName: "Plain Call",
            summary: "No resource binding.",
            categories: ["demo-cat"],
        },
        request: { method: "POST", path: "/plain" },
        input: { schema: { body: z.object({ q: z.string() }).strict() } },
    });
    const bound = defineEndpoint({
        meta: {
            displayName: "Bound Call",
            summary: "Requires an owned widget.",
            categories: ["demo-cat"],
        },
        request: { method: "POST", path: "/bound" },
        input: {
            schema: { body: z.object({ widgetId: z.string() }).strict() },
        },
        resources: {
            uses: [{ id: "estdemo/widget", key: "$.body.widgetId" }],
        },
    });
    return await compileBundle(
        [{
            provider,
            resources: [{ name: "widget", def: resource }],
            endpoints: [
                { name: "plain", def: plain },
                { name: "bound", def: bound },
            ],
        }],
        OPTS,
    );
}

Deno.test("estimateEndpoint works for both plain and resource-bound endpoints without IO", async () => {
    const bundle = await makeBundle();

    const plainUsage = await estimateEndpoint(bundle, "estdemo#plain", {
        body: { q: "hello" },
    });
    assertEquals(plainUsage.credits, { default: 0.25 });

    const boundUsage = await estimateEndpoint(bundle, "estdemo#bound", {
        body: { widgetId: "w_123" },
    });
    assertEquals(boundUsage.credits, { default: 0.25 });
});
