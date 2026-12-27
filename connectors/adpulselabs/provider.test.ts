import { assert, assertEquals } from "@std/assert";
import type { Json } from "@shared/core";
import { testBundle } from "@shared/testing";

/**
 * Provider-level catalog invariants for `adpulselabs`.
 *
 * AdPulse Labs emits no usage meter on Monid traffic, so there is no
 * `consolidate`: the derived fold from each doc's `PER_CALL` rate card
 * IS the bill. The literal table below guards every published endpoint ID
 * and per-call US dollar price against accidental drift.
 */
const RATES: Record<string, number> = {
    "adpulselabs#adpulse/search": 0.001,
    "adpulselabs#ashby/jobs": 0.0005,
    "adpulselabs#greenhouse/jobs": 0.0005,
    "adpulselabs#lever/jobs": 0.0005,
    "adpulselabs#rolesignal/jobs": 0.001,
    "adpulselabs#sec/ticker/{symbol}": 0.0005,
    "adpulselabs#sitebrief/enrich": 0.001,
    "adpulselabs#stackscope/scan": 0.0005,
    "adpulselabs#workday/jobs": 0.001,
};

const adpulseIds = async (): Promise<string[]> =>
    Object.keys((await testBundle()).endpoints)
        .filter((id) => id.startsWith("adpulselabs#"))
        .sort();

const hasDefaultKeyword = (node: Json): boolean => {
    if (Array.isArray(node)) return node.some(hasDefaultKeyword);
    if (node === null || typeof node !== "object") return false;
    return Object.entries(node).some(([key, inner]) =>
        key === "default" || (key !== "enum" && hasDefaultKeyword(inner))
    );
};

Deno.test("adpulselabs catalog: exact nine endpoint ids match the rate table", async () => {
    assertEquals(await adpulseIds(), Object.keys(RATES).sort());
});

Deno.test("adpulselabs catalog: one host, X-Monid-Secret header, flat PER_CALL USD pricing, no extra hooks", async () => {
    const bundle = await testBundle();
    const ids = await adpulseIds();
    for (const id of ids) {
        const doc = bundle.endpoints[id];
        assertEquals(doc.request.method, "GET", id);
        assertEquals(
            doc.request.url,
            `https://api.openagentgateway.shop/${id.split("#")[1]}`,
            id,
        );
        assertEquals(
            bundle.fnTable[doc.auth.inject.$fn.key].provenance,
            "presets#auth.header",
            id,
        );
        assertEquals(doc.auth.inject.$fn.args, ["X-Monid-Secret"], id);
        assertEquals(doc.timeouts, { requestMs: 45_000, runMs: 45_000 }, id);
        assertEquals(doc.request.headers, undefined, id);
        assertEquals(doc.usage.consolidate, undefined, id);
        assertEquals(doc.input.toRequest, undefined, id);
        assertEquals(doc.output.fromError, undefined, id);
        assertEquals(doc.lifecycle, undefined, id);
        assertEquals(doc.usage.model.kind, "PER_CALL", id);
        assertEquals(
            (doc.usage.model as { consumes: Json }).consumes,
            { credit: "default", amount: RATES[id] },
            id,
        );
        assertEquals(
            doc.usage.credits,
            { default: { label: "US dollars" } },
            id,
        );
        for (const fn of ["estimate", "evidence"] as const) {
            assertEquals(
                bundle.fnTable[doc.usage[fn].$fn.key].provenance,
                "core#usage.synthesizedEmpty",
                `${id} ${fn}`,
            );
        }
        assert(
            (doc.meta.categories?.length ?? 0) > 0,
            `${id} must declare leaf categories`,
        );
        assertEquals(
            hasDefaultKeyword(doc.input.schema as Json),
            false,
            `${id} schema must not declare default keywords (D25)`,
        );
    }

    // All nine endpoints share one interned auth inject entry
    const injectKeys = new Set(
        ids.map((id) => bundle.endpoints[id].auth.inject.$fn.key),
    );
    assertEquals(injectKeys.size, 1);

    // Path-only SEC ticker dossier declares an empty strict queryParams schema
    const { $schema: _, ...secQuery } = bundle
        .endpoints["adpulselabs#sec/ticker/{symbol}"].input.schema
        .queryParams as Record<string, Json>;
    assertEquals(secQuery, {
        type: "object",
        properties: {},
        additionalProperties: false,
    });
});
