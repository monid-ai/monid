import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "agenty#scrape";
const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const FIELDS = [
    { name: "name", selector: ".product-name", multiple: true },
    { name: "price", selector: ".price", multiple: true },
];
const BROWSER = {
    credits: { default: 5 },
    evidence: { page: 1, browser_render: 1 },
};
const PLAIN = {
    credits: { default: 1 },
    evidence: { page: 1, browser_render: 0 },
};

const run = async (body: Record<string, Json>) =>
    await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body },
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}synthetic-scrape-ok.json`),
    });

const estimate = async (body: Record<string, Json>) =>
    await estimateEndpoint(await testSealedUnit(ID), { body });

Deno.test(`${ID}: a rendered scrape is the browser rate, the default`, async () => {
    const body = { url: "https://scrapingsandbox.com", fields: FIELDS };
    assertEquals(await estimate(body), BROWSER);
    const result = await run(body);
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, BROWSER);
    const fixture = await loadFixture(`${FIXTURES}synthetic-scrape-ok.json`);
    assertEquals(result.output, fixture.calls[0].res.body);
    assertEquals(
        (await run({ ...body, render: true })).usage,
        BROWSER,
    );
});

Deno.test(`${ID}: a provider error is data and is not billed`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: { url: "https://scrapingsandbox.com", fields: FIELDS } },
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}synthetic-provider-error.json`),
    });
    assertEquals(result.httpStatus, 400);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        message: "Status: 403",
        raw: { message: "Status: 403" },
    });
});

Deno.test(`${ID}: render false is a plain fetch at 1 credit`, async () => {
    const body = {
        url: "https://scrapingsandbox.com",
        fields: FIELDS,
        render: false,
    };
    assertEquals(await estimate(body), PLAIN);
    assertEquals((await run(body)).usage, PLAIN);
});

Deno.test(`${ID}: a proxy loads the page in the browser even with render false`, async () => {
    for (const proxy of [true, "us"]) {
        const body = {
            url: "https://scrapingsandbox.com",
            fields: FIELDS,
            render: false,
            proxy,
        };
        assertEquals(await estimate(body), BROWSER, String(proxy));
        assertEquals((await run(body)).usage, BROWSER, String(proxy));
    }
    // `proxy: false` is no proxy
    assertEquals(
        await estimate({
            url: "https://scrapingsandbox.com",
            fields: FIELDS,
            render: false,
            proxy: false,
        }),
        PLAIN,
    );
});

Deno.test(`${ID}: fields are required and each one is gated`, async () => {
    const url = "https://scrapingsandbox.com";
    for (
        const body of [
            { url },
            { url, fields: [] },
            { url, fields: [{ name: "x" }] },
            { url, fields: [{ name: "", selector: "h1" }] },
            { url, fields: [{ name: "x", selector: "h1", extract: "text" }] },
            { url, fields: [{ name: "x", selector: "h1", other: 1 }] },
            { url, fields: FIELDS, proxy: "usa" },
            { url, fields: FIELDS, goToOptions: { timeout: 60001 } },
        ]
    ) {
        await assertRejects(
            () => estimate(body as unknown as Record<string, Json>),
            Error,
            "INVALID_INPUT",
            JSON.stringify(body),
        );
    }
    // the near twins pass
    assertEquals(
        await estimate({
            url,
            fields: [{
                name: "link",
                selector: "a.product-card",
                extract: "ATTR",
                attribute: "href",
                multiple: true,
            }],
            goToOptions: { timeout: 60000, waitUntil: "networkidle2" },
            waitFor: 1500,
        }),
        BROWSER,
    );
});

Deno.test({
    name: `${ID} live (gated on AGENTY_API_KEY)`,
    ignore: liveSkip("agenty"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: {
                body: {
                    url: "https://scrapingsandbox.com",
                    render: false,
                    fields: [{ name: "title", selector: "h1" }],
                },
            },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        const out = result.output as Record<string, Json>;
        assertEquals(typeof out.result, "object");
        assert(Object.keys(result.usage.credits).length > 0);
    },
});
