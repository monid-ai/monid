import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import { directTransport, Engine } from "@monid/connector-engine";

const ID = "scrappey#screenshot";
const chains = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const chain = (name: string) => loadFixture(`${chains}${name}.json`);
const URL_ONLY = { url: "https://example.com" };
const ONE_CREDIT = {
    credits: { default: 1 },
    evidence: { additional_cost: 0, browser_request: 1 },
};

const estimate = async (body: Json) => {
    const engine = new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: () => Promise.reject(new Error("estimate must not IO")),
        }),
    });
    const loaded = await engine.load(await testSealedUnit(ID));
    return await loaded.estimate({ body } as RunInput);
};

const solutionOf = (fixture: { calls: { res: { body: Json } }[] }) =>
    (fixture.calls[0].res.body as Record<string, Json>).solution as Record<
        string,
        Json
    >;

Deno.test("scrappey#screenshot wire: pins the upload and keeps base64 as fallback", async () => {
    let sent: unknown;
    const engine = new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: (_input, init) => {
                sent = JSON.parse(String(init?.body));
                return Promise.resolve(
                    new Response(
                        JSON.stringify({
                            solution: { verified: true, type: "browser" },
                            data: "success",
                        }),
                        { status: 200 },
                    ),
                );
            },
        }),
    });
    const loaded = await engine.load(await testSealedUnit(ID));
    await loaded.run({ body: { ...URL_ONLY, screenshotWidth: 1920 } });
    assertEquals(sent, {
        url: "https://example.com",
        screenshotWidth: 1920,
        cmd: "request.get",
        screenshot: true,
        screenshotUpload: true,
        filter: ["screenshotUrl", "screenshot", "currentUrl", "statusCode"],
    });
});

Deno.test("scrappey#screenshot success: the link, without the base64 copy", async () => {
    const fixture = await chain("screenshot-ok");
    const solution = solutionOf(fixture);
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: URL_ONLY },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.output, {
        url: solution.currentUrl,
        screenshotUrl: solution.screenshotUrl,
    });
    assertEquals(result.usage, ONE_CREDIT);
});

Deno.test("scrappey#screenshot upload failed: base64 is the fallback", async () => {
    const fixture = await chain("synthetic-screenshot-no-upload");
    const solution = solutionOf(fixture);
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: URL_ONLY },
        mode: "replay",
        fixture,
    });
    assertEquals(result.output, {
        url: solution.currentUrl,
        statusCode: solution.statusCode,
        screenshotUrl: null,
        screenshot: solution.screenshot,
    });
    assertEquals(result.usage, ONE_CREDIT);
});

Deno.test("scrappey#screenshot estimate: one browser request", async () => {
    assertEquals(await estimate(URL_ONLY), ONE_CREDIT);
});

Deno.test("scrappey#screenshot error: a blocked page is free", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: URL_ONLY },
        mode: "replay",
        fixture: await chain("synthetic-blocked"),
    });
    assertEquals(result.httpStatus, 502);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("scrappey#screenshot gates: always a browser, pinned fields are not inputs", async () => {
    for (
        const body of [
            {},
            { ...URL_ONLY, requestType: "request" },
            { ...URL_ONLY, screenshotUpload: false },
            { ...URL_ONLY, screenshotWidth: 0 },
        ]
    ) {
        await assertRejects(
            () => estimate(body as Json),
            Error,
            "INVALID_INPUT",
        );
    }
});

Deno.test({
    name: "scrappey#screenshot live (gated on SCRAPPEY_API_KEY)",
    ignore: liveSkip("scrappey"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { body: URL_ONLY },
            mode: "live",
        });
        assertEquals(result.httpStatus, 200);
        assertEquals(result.isProviderError, false);
        const out = result.output as Record<string, unknown>;
        assertEquals(typeof out.url, "string");
        assertEquals(
            typeof out.screenshotUrl === "string" ||
                typeof out.screenshot === "string",
            true,
        );
        assertEquals(typeof result.usage.credits.default, "number");
        assertEquals(
            Object.keys(result.usage.evidence).sort(),
            ["additional_cost", "browser_request"],
        );
    },
});
