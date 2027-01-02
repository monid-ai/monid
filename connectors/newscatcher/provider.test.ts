import { assert, assertEquals, assertRejects } from "@std/assert";
import type { Json, RunInput } from "@shared/core";
import { estimateEndpoint, testBundle, testSealedUnit } from "@shared/testing";

/**
 * The newscatcher provider suite: what is true of the provider's one doc
 * (the rate table, one host and one header, no meter, the copy rules). The
 * search runs are tested in `endpoints/search/endpoint.test.ts`.
 *
 * NewsCatcher reports no usage meter, so there is no `consolidate`: the
 * derived fold is the bill, and the rate table below is the only thing
 * standing between a typo and a wrong bill.
 */

/**
 * NewsCatcher's draw per endpoint
 * (https://www.newscatcherapi.com/docs/get-started/credits-and-pricing,
 * read 2026-12-04). Literals on purpose: deriving them from each doc's
 * model would make the test a tautology. A new endpoint must state its row.
 */
const RATE: Record<string, { kind: string; amount: number }> = {
    "newscatcher#news-api/search": { kind: "PER_UNIT", amount: 1 },
};

const ids = async (): Promise<string[]> =>
    Object.keys((await testBundle()).endpoints)
        .filter((id) => id.startsWith("newscatcher#"))
        .sort();

const rejects = async (id: string, input: RunInput) =>
    await assertRejects(
        async () => await estimateEndpoint(await testSealedUnit(id), input),
        Error,
        "INVALID_INPUT",
        `${id} ${JSON.stringify(input)}`,
    );

Deno.test("newscatcher docs: the ids are exactly the rate table", async () => {
    assertEquals(await ids(), Object.keys(RATE).sort());
});

Deno.test("newscatcher docs: one host, one header, one CSV join, no meter", async () => {
    const bundle = await testBundle();
    const injectKeys = new Set<string>();
    const joinKeys = new Set<string>();
    for (const id of await ids()) {
        const doc = bundle.endpoints[id];
        assertEquals(
            doc.request.url,
            `https://api.newscatcherapi.com/${id.split("#")[1]}`,
            id,
        );
        assertEquals(doc.request.method, "GET", id);
        assertEquals(
            bundle.fnTable[doc.auth.inject.$fn.key].provenance,
            "presets#auth.header",
            id,
        );
        assertEquals(doc.auth.inject.$fn.args, ["x-api-key"], id);
        injectKeys.add(doc.auth.inject.$fn.key);
        assertEquals(doc.timeouts, { requestMs: 60_000, runMs: 75_000 }, id);
        assertEquals(doc.request.headers, undefined, id);
        assertEquals(doc.usage.consolidate, undefined, id);
        // the array→CSV join is the provider's, shared by every endpoint
        assert(doc.input.toRequest, `${id}: the CSV join must run`);
        joinKeys.add(doc.input.toRequest.$fn.key);
        assertEquals(doc.output.fromResponse, undefined, id);
        assertEquals(doc.output.fromError, undefined, id);
        assertEquals(doc.lifecycle, undefined, id);
        assertEquals(doc.meta.categories, ["news-search"], id);
        assertEquals(doc.usage.model.kind, RATE[id].kind, id);
        assertEquals(
            (doc.usage.model as { consumes: Json }).consumes,
            { credit: "default", amount: RATE[id].amount },
            id,
        );
        assertEquals(doc.usage.credits.default.label, "NewsCatcher credits");
    }
    assertEquals(injectKeys.size, 1);
    assertEquals(joinKeys.size, 1);
});

Deno.test("newscatcher fns: search owns its quantities fns", async () => {
    const bundle = await testBundle();
    for (const id of await ids()) {
        for (const fn of ["estimate", "evidence"] as const) {
            const provenance = bundle.fnTable[
                bundle.endpoints[id].usage[fn].$fn.key
            ].provenance;
            assert(
                provenance.startsWith(
                    "connectors/newscatcher/endpoints/search/",
                ),
                `${id} ${fn}: ${provenance}`,
            );
        }
    }
});

Deno.test("newscatcher estimates: the draw per endpoint, search by effort", async () => {
    const search = await testSealedUnit("newscatcher#news-api/search");
    for (
        const [effort, draw] of [
            ["low", 1],
            ["medium", 5],
            ["high", 10],
            [undefined, 5],
        ] as const
    ) {
        assertEquals(
            await estimateEndpoint(search, {
                queryParams: {
                    q: "Nvidia",
                    ...(effort === undefined ? {} : { effort }),
                },
            }),
            { credits: { default: draw }, evidence: { CREDIT: draw } },
            String(effort),
        );
    }
});

Deno.test("newscatcher schemas: the strict mirror refuses unknown and out-of-range input", async () => {
    const search = "newscatcher#news-api/search";
    // `q` is required
    await rejects(search, { queryParams: {} });
    // unknown and left-out fields (`include` is Enterprise-only)
    await rejects(search, { queryParams: { q: "x", bogus: 1 } });
    await rejects(search, { queryParams: { q: "x", include: ["entities"] } });
    // enums and bounds
    await rejects(search, { queryParams: { q: "x", effort: "max" } });
    await rejects(search, { queryParams: { q: "x", limit: 101 } });
    await rejects(search, { queryParams: { q: "x", min_newsrooms: 1001 } });
    // list filters are arrays, at most 100 values
    await rejects(search, { queryParams: { q: "x", languages: "en,de" } });
    await rejects(search, {
        queryParams: {
            q: "x",
            sources: Array.from({ length: 101 }, (_, i) => `s${i}.com`),
        },
    });
    // the near twin passes
    await estimateEndpoint(await testSealedUnit(search), {
        queryParams: {
            q: "x",
            effort: "high",
            limit: 100,
            min_newsrooms: 1000,
            languages: ["en", "de"],
        },
    } as RunInput);
});

Deno.test("newscatcher meta: docs links on the vendor's docs, every input described", async () => {
    const bundle = await testBundle();
    assertEquals(
        bundle.providers["newscatcher"].meta.docsUrl,
        "https://www.newscatcherapi.com/docs/get-started/overview",
    );
    for (const id of await ids()) {
        const doc = bundle.endpoints[id];
        assert(
            doc.meta.docsUrl?.startsWith(
                "https://www.newscatcherapi.com/docs/api-reference/",
            ),
            id,
        );
        assert(
            (doc.meta.notes ?? []).some((n) => n.includes("credit")),
            `${id}: a note states the price`,
        );
        for (const location of ["queryParams", "pathParams"] as const) {
            const schema = doc.input.schema[location] as
                | { properties: Record<string, { description?: string }> }
                | undefined;
            for (
                const [name, field] of Object.entries(
                    schema?.properties ?? {},
                )
            ) {
                assert(field.description, `${id} ${location}.${name}`);
            }
        }
    }
});
