import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";

const FIXTURES = fromFileUrl(new URL("./fixtures/", import.meta.url));
const PAGE = "https://scrapingsandbox.com";

/**
 * Agenty's PUBLISHED draw per endpoint — agenty.com/pricing (checked
 * 2026-12-16): 1 credit for a plain fetch, 5 for a browser render, 1 per
 * page for emails. Written as LITERALS on purpose: deriving them from each
 * doc's own model would make this test a tautology. A new endpoint must
 * state its row here.
 */
const RATE: Record<
    string,
    { input: RunInput; fixture: string; usage: Record<string, unknown> }
> = {
    "agenty#markdown": {
        input: { body: { url: PAGE } },
        fixture: "synthetic-markdown-ok",
        usage: { credits: { default: 5 }, evidence: { CALL: 1 } },
    },
    "agenty#content": {
        input: { body: { url: PAGE, waitFor: ".product-card" } },
        fixture: "synthetic-content-ok",
        usage: { credits: { default: 5 }, evidence: { CALL: 1 } },
    },
    "agenty#links": {
        input: { body: { url: PAGE } },
        fixture: "synthetic-links-ok",
        usage: { credits: { default: 5 }, evidence: { CALL: 1 } },
    },
    "agenty#scrape": {
        input: {
            body: {
                url: PAGE,
                fields: [{
                    name: "name",
                    selector: ".product-name",
                    multiple: true,
                }],
            },
        },
        fixture: "synthetic-scrape-ok",
        usage: {
            credits: { default: 5 },
            evidence: { page: 1, browser_render: 1 },
        },
    },
    "agenty#sitemap": {
        input: { body: { url: `${PAGE}/sitemap.xml` } },
        fixture: "synthetic-sitemap-ok",
        usage: { credits: { default: 1 }, evidence: { CALL: 1 } },
    },
    "agenty#redirects": {
        input: { body: { url: "http://scrapingsandbox.com" } },
        fixture: "synthetic-redirects-ok",
        usage: { credits: { default: 1 }, evidence: { CALL: 1 } },
    },
    "agenty#emails": {
        input: {
            body: { urls: [`${PAGE}/contact`, `${PAGE}/team`] },
        },
        fixture: "synthetic-emails-ok",
        usage: { credits: { default: 2 }, evidence: { PAGE: 2 } },
    },
};

const fixture = (name: string) => loadFixture(`${FIXTURES}${name}.json`);

const agentyIds = async (): Promise<string[]> => {
    const bundle = await testBundle();
    return Object.keys(bundle.endpoints)
        .filter((id) => id.startsWith("agenty#"))
        .sort();
};

Deno.test("agenty: the literal rate table covers exactly the compiled endpoints", async () => {
    const ids = await agentyIds();
    assertEquals(ids.length, 7);
    assertEquals(ids, Object.keys(RATE).sort());
});

Deno.test("agenty: every endpoint's happy run settles its published draw and relays the body", async () => {
    for (const [id, row] of Object.entries(RATE)) {
        const fx = await fixture(row.fixture);
        const result = await runEndpoint({
            unit: await testSealedUnit(id),
            input: row.input,
            mode: "replay",
            fixture: fx,
        });
        assertEquals(result.httpStatus, 200, id);
        assertEquals(result.isProviderError, false, id);
        assertEquals(result.usage, row.usage, id);
        assertEquals(result.output, fx.calls[0].res.body, id);
    }
});

Deno.test("agenty: every estimate equals the settle of the same input", async () => {
    for (const [id, row] of Object.entries(RATE)) {
        const estimate = await estimateEndpoint(
            await testSealedUnit(id),
            row.input,
        );
        assertEquals(estimate, row.usage, id);
    }
});

Deno.test("agenty: a provider error is data, digested, and never billed", async () => {
    for (const [id, row] of Object.entries(RATE)) {
        const fx = await fixture("synthetic-provider-error");
        const result = await runEndpoint({
            unit: await testSealedUnit(id),
            input: row.input,
            mode: "replay",
            fixture: fx,
        });
        assertEquals(result.httpStatus, 400, id);
        assertEquals(result.isProviderError, true, id);
        assertEquals(result.usage, { credits: {}, evidence: {} }, id);
        assertEquals(result.output, {
            message: "Status: 403",
            raw: { message: "Status: 403" },
        }, id);
    }
});

Deno.test("agenty: an error body without a message still digests", async () => {
    const id = "agenty#markdown";
    const fx = await fixture("synthetic-provider-error");
    fx.calls[0].res.status = 429;
    fx.calls[0].res.body = { error: "slow down" } as Json;
    const result = await runEndpoint({
        unit: await testSealedUnit(id),
        input: RATE[id].input,
        mode: "replay",
        fixture: fx,
    });
    assertEquals(result.output, {
        message: "Agenty API error",
        raw: { error: "slow down" },
    });
});

Deno.test("agenty: the compiled schemas gate the url and unknown keys on every endpoint", async () => {
    for (const [id, row] of Object.entries(RATE)) {
        const unit = await testSealedUnit(id);
        const body = (row.input.body ?? {}) as Record<string, Json>;
        const bad: Record<string, Json>[] = [
            {},
            { ...body, not_an_agenty_param: "x" },
            "urls" in body
                ? { urls: ["scrapingsandbox.com"] }
                : { ...body, url: "scrapingsandbox.com" },
        ];
        for (const b of bad) {
            await assertRejects(
                () => estimateEndpoint(unit, { body: b }),
                Error,
                "INVALID_INPUT",
                `${id} ${JSON.stringify(b)}`,
            );
        }
    }
});

Deno.test({
    name: "agenty#markdown live (gated on AGENTY_API_KEY)",
    ignore: liveSkip("agenty"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit("agenty#markdown"),
            input: { body: { url: PAGE } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(result.usage, RATE["agenty#markdown"].usage);
        assertEquals(
            typeof (result.output as Record<string, Json>).result,
            "string",
            JSON.stringify(result.output),
        );
    },
});
