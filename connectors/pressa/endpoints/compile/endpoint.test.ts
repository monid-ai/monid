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

const ID = "pressa#compile";
const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));

const replay = async (name: string) => {
    const fixture = await loadFixture(`${FIXTURES}${name}.json`);
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: fixture.calls[0].req.body as Json },
        mode: "replay",
        fixture,
    });
    return {
        result,
        output: result.output as Record<string, Json>,
        recorded: fixture.calls[0].res.body as Record<string, Json>,
    };
};

Deno.test(`${ID} happy: one PDF is one document, and the account stays out of the answer`, async () => {
    const { result, recorded } = await replay("synthetic-compile-ok");

    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 1 },
        evidence: { CALL: 1 },
    });
    // the recorded answer does carry the shared account's facts
    assert("usage" in recorded && "studio_url" in recorded);
    assertEquals(result.output, {
        job_id: recorded.job_id,
        pdf_url: recorded.pdf_url,
        expires_at: recorded.expires_at,
        pages: 1,
        compilation_time_ms: recorded.compilation_time_ms,
        assets_count: 0,
    });
});

Deno.test(`${ID} truncated: a long document is one document, and the warning names no plan`, async () => {
    const { result, output, recorded } = await replay(
        "synthetic-compile-truncated",
    );

    assertEquals(result.usage, {
        credits: { default: 1 },
        evidence: { CALL: 1 },
    });
    assert(String(recorded.warning).includes("pro plan"));
    assertEquals(output.truncated, true);
    assertEquals(
        output.warning,
        "The document has 104 pages; this PDF holds the first 100.",
    );
    assertEquals("plan_required" in output, false);
    assertEquals("upgrade_url" in output, false);
});

Deno.test(`${ID} missing characters: a PDF that lacks letters says so`, async () => {
    const { output, recorded } = await replay(
        "synthetic-compile-missing-characters",
    );
    const missing = recorded.missing_characters as Record<string, Json>;
    assertEquals(output.missing_characters, missing);
    assertEquals(output.warning, missing.message);
});

Deno.test(`${ID} failed compile: free, with the cause and the fix`, async () => {
    const { result, output, recorded } = await replay(
        "synthetic-compile-failed",
    );

    assertEquals(result.httpStatus, 422);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(output.error, "compilation_failed");
    const diagnosis = output.diagnosis as Record<string, Json>;
    assertEquals(diagnosis.error_class, "missing_package");
    assertEquals(diagnosis.suggested_package, "booktabs");
    const { plan, usage, ...shown } = recorded;
    assert(plan !== undefined && usage !== undefined);
    assertEquals(output, shown);
});

Deno.test(`${ID} failed compile: a fix does not ask for a key or a plan`, async () => {
    const image = await replay("synthetic-compile-missing-image");
    assert(String(image.recorded.agent_hint).includes("API key"));
    const fix = "Send the file in the request's `assets` object as " +
        '{"logo.png": "<base64>"}, or remove the \\includegraphics ' +
        "reference to it.";
    assertEquals(image.output.diagnosis, {
        ...image.recorded.diagnosis as Record<string, Json>,
        suggested_fix: fix,
    });
    assert(String(image.output.agent_hint).startsWith(`${fix} Apply`));

    const engine = await replay("synthetic-compile-wrong-engine");
    assert(String(engine.recorded.agent_hint).includes("Business plan"));
    const { suggested_fix } = engine.output.diagnosis as Record<string, Json>;
    assert(String(suggested_fix).endsWith("the document is needed."));
    assertEquals(/API key|plan/.test(JSON.stringify(engine.output)), false);
});

Deno.test(`${ID} timeout: free, and it keeps the hint about a missing font`, async () => {
    const { result, output } = await replay("synthetic-timeout");
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(output, {
        error: "compilation_timeout",
        message: "The document took too long to compile. Simplify it, or " +
            'split it in two. The document asks for "Foo Sans".',
        timeout_seconds: 60,
    });
});

Deno.test(`${ID} provider error: a refused key says nothing about the key`, async () => {
    const { result, output } = await replay("unauthorized");

    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(output, {
        error: "provider_unavailable",
        message: "Pressa is temporarily unavailable through this gateway. " +
            "Try again later.",
        retryable: true,
    });
});

Deno.test(`${ID} provider error: the used-up month is neutral, not an upgrade offer`, async () => {
    const { result, output, recorded } = await replay(
        "synthetic-month-used-up",
    );

    assertEquals(result.httpStatus, 429);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assert(String(recorded.message).includes("Upgrade to"));
    assertEquals(output, {
        error: "capacity_exhausted",
        message: "Pressa's capacity for this gateway is used up for now. " +
            "Try again later.",
        retryable: false,
    });
});

Deno.test(`${ID} provider error: a limit is restated from its number, without the plan`, async () => {
    const { output, recorded } = await replay("synthetic-source-too-large");

    assert(String(recorded.message).includes("pro plan"));
    assertEquals(output, {
        error: "latex_too_large",
        message: "The LaTeX source is too large. The limit is 307200 bytes.",
        size_bytes: recorded.size_bytes,
        limit: 307200,
    });
});

Deno.test(`${ID} provider error: an answer that is not JSON is still an error object`, async () => {
    const { result, output } = await replay("synthetic-bad-gateway");

    assertEquals(result.httpStatus, 502);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(output.error, "provider_error");
});

Deno.test(`${ID} schema gate: LaTeX only, and nothing from the shared library`, async () => {
    const unit = await testSealedUnit(ID);
    const latex = "\\documentclass{article}\\begin{document}Hi\\end{document}";
    for (
        const body of [
            {},
            { latex: "" },
            { latex, compiler: "context" },
            { latex, assets: { "logo.png": 1 } },
            { latex, assets: { "../logo.png": "iVBO" } },
            { latex, assets: { "my logo.png": "iVBO" } },
            { latex, assets: { "_logo.png": "iVBO" } },
            { latex, assets: { [`${"a".repeat(61)}.png`]: "iVBO" } },
            { latex, use_stored_assets: ["logo.png"] },
        ] as Record<string, Json>[]
    ) {
        await assertRejects(
            () => estimateEndpoint(unit, { body }),
            Error,
            "INVALID_INPUT",
        );
    }
    // the accepted twin, quoted at one document before it runs
    const quoted = await estimateEndpoint(unit, {
        body: {
            latex,
            compiler: "xelatex",
            assets: { "logo-2_b.PNG": "iVBO" },
        },
    });
    assertEquals(quoted.credits, { default: 1 });
});

Deno.test({
    name: `${ID} live (gated on PRESSA_API_KEY)`,
    ignore: liveSkip("pressa"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: {
                body: {
                    latex: "\\documentclass{article}\\begin{document}" +
                        "Monid connector check\\end{document}",
                },
            },
            mode: "live",
        });
        assertEquals(result.httpStatus, 200, JSON.stringify(result.output));
        const output = result.output as Record<string, Json>;
        assertEquals(output.pages, 1);
        assert(String(output.pdf_url).startsWith("https://"));
        assertEquals("usage" in output, false);
    },
});
