import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import { directTransport, Engine } from "@monid/connector-engine";
import {
    assertInputAccepted,
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("../../fixtures/", import.meta.url));

const steps: Json = {
    url: "https://example.test/search",
    actions: [
        { type: "click", selector: "input[name=q]" },
        { type: "write", text: "standing desk" },
        { type: "press", key: "Enter" },
        { type: "wait", selector: ".results .item", timeout: 20000 },
    ],
};

Deno.test("string#interact happy: a step sequence settles at the browser-standard line", async () => {
    const unit = await testSealedUnit("string#interact");
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-interact-standard.json`,
    );
    const result = await runEndpoint({
        unit,
        input: { body: steps },
        mode: "replay",
        fixture,
    });

    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 0.0008 },
        evidence: { browser_standard: 1 },
    });
    const output = result.output as Record<string, unknown>;
    assertEquals(
        output.finalUrl,
        "https://example.test/search?q=standing+desk",
    );
    assertEquals(typeof output.data, "string");
});

Deno.test("string#interact happy: browser_premium settles at the browser-premium line, not the cheap-floor estimate", async () => {
    const unit = await testSealedUnit("string#interact");
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-interact-premium.json`,
    );
    const result = await runEndpoint({
        unit,
        input: { body: steps },
        mode: "replay",
        fixture,
    });
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 0.00325 },
        evidence: { browser_premium: 1 },
    });
});

Deno.test("string#interact happy: a failed step is still a billed 200 that names the step", async () => {
    const unit = await testSealedUnit("string#interact");
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-interact-step-failed.json`,
    );
    const result = await runEndpoint({
        unit,
        input: { body: steps },
        mode: "replay",
        fixture,
    });
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 0.0008 },
        evidence: { browser_standard: 1 },
    });
    const output = result.output as Record<string, unknown>;
    assertEquals(output.failedActionIndex, 3);
    assertEquals(typeof output.error, "string");
});

Deno.test("string#interact provider error (synthetic 502): zero usage", async () => {
    const unit = await testSealedUnit("string#interact");
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-fetch-error.json`,
    );
    const result = await runEndpoint({
        unit,
        input: { body: steps },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 502);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("string#interact: the estimate holds the browser-standard floor", async () => {
    const unit = await testSealedUnit("string#interact");
    assertEquals(await estimateEndpoint(unit, { body: steps }), {
        credits: { default: 0.0008 },
        evidence: { browser_standard: 1 },
    });
});

/** The JSON body the engine sends to String for one run. */
const sentBody = async (body: Json): Promise<unknown> => {
    const sent: unknown[] = [];
    const loaded = await new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: (_input, init) => {
                sent.push(JSON.parse(String(init?.body)));
                return Promise.resolve(
                    new Response(
                        JSON.stringify({
                            statusCode: 200,
                            finalUrl: "https://example.test/",
                            data: "# Example",
                        }),
                        {
                            status: 200,
                            headers: {
                                "content-type": "application/json",
                                "x-billed-request-type": "browser_standard",
                            },
                        },
                    ),
                );
            },
        }),
    }).load(await testSealedUnit("string#interact"));
    await loaded.run({ body });
    assertEquals(sent.length, 1);
    return sent[0];
};

Deno.test("string#interact: steps go out as Markdown, with challenge handling left to String", async () => {
    const wait = [{ type: "wait", milliseconds: 500 }];
    assertEquals(
        await sentBody({ url: "https://example.test", actions: wait }),
        { url: "https://example.test", actions: wait, format: "markdown" },
    );
    // the caller can still ask for the page's HTML, from a given country
    assertEquals(
        await sentBody({
            url: "https://example.test",
            actions: wait,
            format: "json",
            countryCode: "GB",
        }),
        {
            url: "https://example.test",
            actions: wait,
            format: "json",
            countryCode: "GB",
        },
    );
});

Deno.test("string#interact: 1 to 50 known steps, and no fetch-only fields on the input", async () => {
    const unit = await testSealedUnit("string#interact");
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-interact-standard.json`,
    );
    const url = "https://example.test";
    const wait = [{ type: "wait", milliseconds: 500 }];
    const rejected: Json[] = [
        {},
        { url },
        { url, actions: [] },
        { url, actions: Array(51).fill({ type: "press", key: "Tab" }) },
        { url: "ftp://example.test/file", actions: wait },
        { url, actions: [{ type: "screenshot" }] },
        { url, actions: [{ type: "click" }] },
        { url, actions: [{ type: "click", selector: "a", button: "right" }] },
        {
            url,
            actions: [{
                type: "click",
                selector: "a",
                frame: ["a", "b", "c", "d", "e", "f"],
            }],
        },
        { url, actions: [{ type: "navigate", url: "ftp://example.test" }] },
        { url, actions: [{ type: "wait", milliseconds: 30001 }] },
        { url, actions: [{ type: "scroll", direction: "sideways" }] },
        {
            url,
            actions: [{
                type: "waitForResponse",
                url: "/api",
                statusCodes: [99],
            }],
        },
        {
            url,
            actions: [{
                type: "waitForResponse",
                url: "/api",
                methods: ["FETCH"],
            }],
        },
        {
            url,
            actions: [{ type: "waitForNetworkIdle", concurrency: 11 }],
        },
        { url, actions: wait, format: "raw" },
        { url, actions: wait, screenshot: true },
        { url, actions: wait, solveCaptcha: false },
        { url, actions: wait, method: "POST" },
        { url, actions: wait, headers: { "Accept-Language": "en" } },
        { url, actions: wait, executeJS: true },
        { url, actions: wait, countryCode: "USA" },
    ];
    for (const body of rejected) {
        await assertRejects(
            () =>
                runEndpoint({ unit, input: { body }, mode: "replay", fixture }),
            Error,
            "INVALID_INPUT",
            JSON.stringify(body),
        );
    }
    // near-valid twins, one per step type and exposed field, clear the gate
    const accepted: Json[] = [
        { url, actions: [{ type: "navigate", url: "https://example.test/b" }] },
        {
            url,
            actions: [{
                type: "click",
                selector: "button.more",
                all: true,
                frame: "iframe#app",
            }],
        },
        { url, actions: [{ type: "write", text: "standing desk" }] },
        { url, actions: [{ type: "press", key: "Enter" }] },
        {
            url,
            actions: [{
                type: "hover",
                selector: "nav a",
                frame: ["iframe#outer", "iframe#inner"],
            }],
        },
        {
            url,
            actions: [{
                type: "scroll",
                direction: "down",
                amount: 2000,
                selector: ".feed",
            }],
        },
        {
            url,
            actions: [{
                type: "selectOption",
                selector: "select#size",
                value: ["m", "l"],
            }],
        },
        {
            url,
            actions: [{
                type: "wait",
                selector: ".results",
                timeout: 30000,
                frame: "iframe#app",
            }],
        },
        {
            url,
            actions: [{
                type: "waitForResponse",
                url: "^https://example\\.test/api/",
                match: "regex",
                methods: ["get", "POST"],
                statusCodes: [200],
                timeout: 10000,
                onTimeout: "continue",
                asResult: true,
            }],
            format: "json",
        },
        {
            url,
            actions: [{
                type: "waitForNetworkIdle",
                idleTime: 1000,
                concurrency: 2,
                timeout: 15000,
                onTimeout: "fail",
            }],
        },
        { url, actions: Array(50).fill({ type: "press", key: "Tab" }) },
        { url, actions: wait, countryCode: "gb" },
    ];
    for (const body of accepted) {
        await assertInputAccepted({
            unit,
            input: { body },
            mode: "replay",
            fixture,
        });
    }
});

Deno.test("string#interact: shares its lifecycle and evidence fns with string#fetch", async () => {
    const fetchDoc = (await testSealedUnit("string#fetch")).doc;
    const interactDoc = (await testSealedUnit("string#interact")).doc;
    assertEquals(interactDoc.lifecycle?.start, fetchDoc.lifecycle?.start);
    assertEquals(interactDoc.usage.evidence, fetchDoc.usage.evidence);
});

Deno.test({
    name: "string#interact live (gated on STRING_API_KEY)",
    ignore: liveSkip("string"),
    fn: async () => {
        const unit = await testSealedUnit("string#interact");
        const result = await runEndpoint({
            unit,
            input: {
                body: {
                    url: "https://example.com",
                    actions: [{ type: "wait", selector: "h1" }],
                },
            },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        // whichever browser line fired, exactly one component should settle
        assertEquals(Object.keys(result.usage.evidence).length, 1);
        assertEquals(typeof result.usage.credits.default, "number");
        const output = result.output as Record<string, unknown>;
        assertEquals(typeof output.data, "string");
    },
});
