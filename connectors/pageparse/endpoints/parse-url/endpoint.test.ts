import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));

Deno.test("pageparse#v1/parse/url happy (synthetic): cost_usd claim agrees with the per-page fold; receipt removed", async () => {
    const unit = await testSealedUnit("pageparse#v1/parse/url");
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    const result = await runEndpoint({
        unit,
        input: { body: { url: "https://example.com/invoice-48213.pdf" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    // 2 billed pages x $0.0001 = 0.0002 = the vendor's cost_usd claim, so
    // no mismatch key settles (zUsage is strict)
    assertEquals(result.usage, {
        credits: { default: 0.0002 },
        evidence: { PAGE: 2 },
    });
    const output = result.output as Record<string, unknown>;
    assertEquals("cost_usd" in output, false);
    assertEquals(output.billed_pages, 2);
    assert(
        typeof output.markdown === "string" &&
            (output.markdown as string).includes("| Item | Qty | Price |"),
        "markdown with table present",
    );
});

Deno.test("pageparse#v1/parse/url provider error: zero usage", async () => {
    const unit = await testSealedUnit("pageparse#v1/parse/url");
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-provider-error.json`,
    );
    const result = await runEndpoint({
        unit,
        input: { body: { url: "https://example.com/" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 415);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("pageparse#v1/parse/url: only http(s) links pass input validation", async () => {
    const unit = await testSealedUnit("pageparse#v1/parse/url");
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    for (
        const url of [
            "ftp://example.com/invoice-48213.pdf",
            "not-a-url",
            "https://example.com/a b.pdf",
        ]
    ) {
        await assertRejects(
            () =>
                runEndpoint({
                    unit,
                    input: { body: { url } },
                    mode: "replay",
                    fixture,
                }),
            Error,
            "INVALID_INPUT",
            url,
        );
    }
    // the same link over https passes validation and runs; the scheme
    // check is case-insensitive (RFC 3986), so HTTPS:// passes too
    for (
        const url of [
            "https://example.com/invoice-48213.pdf",
            "HTTPS://example.com/invoice-48213.pdf",
        ]
    ) {
        const result = await runEndpoint({
            unit,
            input: { body: { url } },
            mode: "replay",
            fixture,
        });
        assertEquals(result.httpStatus, 200, url);
    }
});

Deno.test({
    name: "pageparse#v1/parse/url live (gated on PAGEPARSE_API_KEY)",
    ignore: liveSkip("pageparse"),
    fn: async () => {
        const unit = await testSealedUnit("pageparse#v1/parse/url");
        const result = await runEndpoint({
            unit,
            input: { body: { url: "https://arxiv.org/pdf/1706.03762" } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        const output = result.output as Record<string, unknown>;
        assert(typeof output.markdown === "string");
        assert((output.billed_pages as number) >= 1);
    },
});
