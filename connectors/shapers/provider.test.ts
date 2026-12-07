import { assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { RunInput } from "@shared/core";
import {
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";

const HERE = fromFileUrl(new URL("./", import.meta.url));

/**
 * Literal rate table aligned with Shapers' published `/openapi.json` rate card
 * (`https://mcp.shapers.si/openapi.json`): $1.25 find-candidates, $0.75
 * find-similar-projects, $0.10 get-profile. Written as literals so any drift in
 * endpoint models or IDs fails loudly.
 */
const RATE: Record<
    string,
    { input: RunInput; usage: Record<string, unknown> }
> = {
    "shapers#find-candidates": {
        input: {
            body: {
                input:
                    "Senior Rust systems engineer for query engine internals",
                limit: 2,
            },
        },
        usage: { credits: { default: 1.25 }, evidence: { RESULT: 1 } },
    },
    "shapers#find-similar-projects": {
        input: {
            body: {
                repo: "karpathy/llm.c",
                limit: 2,
            },
        },
        usage: { credits: { default: 0.75 }, evidence: { RESULT: 1 } },
    },
    "shapers#get-profile": {
        input: {
            body: {
                handle: "example-rust-dev",
            },
        },
        usage: { credits: { default: 0.1 }, evidence: { RESULT: 1 } },
    },
};

const shapersIds = async (): Promise<string[]> => {
    const bundle = await testBundle();
    return Object.keys(bundle.endpoints)
        .filter((id) => id.startsWith("shapers#"))
        .sort();
};

Deno.test("shapers: literal rate table covers exactly the compiled endpoints", async () => {
    const ids = await shapersIds();
    assertEquals(ids, Object.keys(RATE).sort());
});

Deno.test("shapers: every endpoint settles its published USD rate on synthetic-happy", async () => {
    for (const [id, { input, usage }] of Object.entries(RATE)) {
        const slug = id.split("#")[1];
        const unit = await testSealedUnit(id);
        const fixture = await loadFixture(
            `${HERE}endpoints/${slug}/fixtures/synthetic-happy.json`,
        );
        const result = await runEndpoint({
            unit,
            input,
            mode: "replay",
            fixture,
        });
        assertEquals(result.httpStatus, 200, id);
        assertEquals(result.isProviderError, false, id);
        assertEquals(result.usage, usage, id);
    }
});

Deno.test("shapers: provenance — shared inject/fromError, synchronous docs", async () => {
    const bundle = await testBundle();
    const ids = await shapersIds();
    const first = bundle.endpoints[ids[0]];
    for (const id of ids) {
        const doc = bundle.endpoints[id];
        assertEquals(doc.auth.inject.$fn.key, first.auth.inject.$fn.key, id);
        assertEquals(
            doc.output.fromError?.$fn.key,
            first.output.fromError?.$fn.key,
            id,
        );
        assertEquals(
            doc.request.url.startsWith("https://mcp.shapers.si/tools/"),
            true,
            id,
        );
        assertEquals(doc.lifecycle, undefined, id);
        assertEquals(doc.usage.consolidate, undefined, id);
        assertEquals(doc.input.toRequest, undefined, id);
        assertEquals(doc.output.fromResponse, undefined, id);
    }
});
