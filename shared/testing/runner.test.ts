import { assertEquals } from "@std/assert";
import { ENGINE_VERSION } from "@monid/connector-engine";
import { compileBundle } from "@shared/compiler";
import {
    defineEndpoint,
    defineProvider,
    presets,
    sealUnit,
} from "@shared/core";
import type { RecordedCall } from "./fixtures.ts";
import { runEndpoint } from "./runner.ts";

Deno.test("record mode drains outstanding requests before returning the fixture", async () => {
    const bundle = await compileBundle([{
        provider: defineProvider({
            name: "demo",
            meta: { displayName: "Demo", summary: "Demo provider." },
            auth: { inject: presets.auth.header("x-demo-key") },
            request: { baseUrl: "https://demo.test" },
        }),
        endpoints: [{
            name: "job",
            def: defineEndpoint({
                meta: {
                    displayName: "Job",
                    summary: "Runs a job.",
                    categories: ["demo-search"],
                },
                request: { method: "GET", path: "/job" },
                usage: { model: { kind: "FREE" } },
                lifecycle: {
                    start: async ({ utils }) => {
                        void utils.http({
                            method: "GET",
                            url: "https://other.test/first",
                        });
                        const res = await utils.http({
                            method: "GET",
                            url: "https://other.test/second",
                        });
                        return {
                            kind: "COMPLETED",
                            httpStatus: res.status,
                            output: res.body,
                        };
                    },
                },
            }),
        }],
    }], {
        compilerVersion: "0.1.0",
        builtWithEngineVersion: ENGINE_VERSION,
        catalogVersion: "0.0.0-test",
        generatedAt: "1970-01-01T00:00:00.000Z",
        leafCategories: [{ id: "demo-search", displayName: "Demo Search" }],
    });
    const sink: RecordedCall[] = [];
    const original = globalThis.fetch;
    const first = Promise.withResolvers<Response>();
    globalThis.fetch = async (url) => {
        if (String(url).endsWith("/first")) return await first.promise;
        // Let the terminal response finish before releasing the first call.
        setTimeout(() => first.resolve(new Response("first")), 0);
        return new Response("second");
    };
    try {
        await runEndpoint({
            unit: sealUnit(bundle, "demo#job"),
            input: {},
            mode: "record",
            sink,
        });
        assertEquals(sink.map((call) => call.res.body), ["first", "second"]);
    } finally {
        globalThis.fetch = original;
    }
});
