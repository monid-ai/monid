import type { Bundle } from "./schema/bundle/bundle.ts";
import type { EndpointDoc } from "./schema/endpoint/doc.ts";
import type { LeafCategory } from "./schema/taxonomy/leaf.ts";
import type { ProviderMeta } from "./schema/meta/provider.ts";
import type { ResourceDoc } from "./schema/resource/doc.ts";

/**
 * Bundle read API — pure functions over the Bundle shape core defines (no
 * engine, no compiler). Simple by design: listings spread the existing
 * shapes + a count; inspect returns the doc itself (it IS the contract).
 * Surfaced by `deno task catalog …`.
 */

function endpointsOf(bundle: Bundle, provider: string): EndpointDoc[] {
    return Object.values(bundle.endpoints).filter((doc) =>
        doc.provider === provider
    );
}

export function listProviders(
    bundle: Bundle,
): (ProviderMeta & { name: string; endpointCount: number })[] {
    return Object.keys(bundle.providers).sort().map((name) => ({
        ...bundle.providers[name].meta,
        name,
        endpointCount: endpointsOf(bundle, name).length,
    }));
}

export interface EndpointFilter {
    provider?: string;
    category?: string;
}

export function listEndpoints(
    bundle: Bundle,
    filter: EndpointFilter = {},
): {
    id: string;
    displayName: string;
    summary: string;
    categories: string[];
}[] {
    return Object.keys(bundle.endpoints).sort()
        .map((id) => bundle.endpoints[id])
        .filter((doc) =>
            filter.provider === undefined || doc.provider === filter.provider
        )
        .filter((doc) =>
            filter.category === undefined ||
            (doc.meta.categories ?? []).includes(filter.category)
        )
        .map((doc) => ({
            id: doc.id,
            displayName: doc.meta.displayName,
            summary: doc.meta.summary,
            categories: doc.meta.categories ?? [],
        }));
}

export function listCategories(
    bundle: Bundle,
): (LeafCategory & { endpointCount: number })[] {
    return bundle.taxonomy.leaves.map((leaf) => ({
        ...leaf,
        endpointCount: bundle.taxonomy.membership[leaf.id]?.length ?? 0,
    }));
}

/** The doc IS the endpoint's contract — return it as-is. */
export function inspectEndpoint(
    bundle: Bundle,
    endpointId: string,
): EndpointDoc {
    const doc = bundle.endpoints[endpointId];
    if (!doc) throw new Error(`endpoint not in bundle: ${endpointId}`);
    return doc;
}

export function listResources(
    bundle: Bundle,
    filter: { provider?: string } = {},
): {
    id: string;
    provider: string;
    displayName: string;
    summary: string;
    billed: boolean;
}[] {
    return Object.keys(bundle.resources ?? {}).sort()
        .map((id) => (bundle.resources ?? {})[id])
        .filter((doc) =>
            filter.provider === undefined || doc.provider === filter.provider
        )
        .map((doc) => ({
            id: doc.id,
            provider: doc.provider,
            displayName: doc.meta.displayName,
            summary: doc.meta.summary,
            billed: Object.values(doc.usage.lines).some((line) =>
                "price" in line || line.consumes.amount > 0
            ),
        }));
}

export function inspectResource(
    bundle: Bundle,
    resourceId: string,
): ResourceDoc {
    const doc = (bundle.resources ?? {})[resourceId];
    if (!doc) throw new Error(`resource not in bundle: ${resourceId}`);
    return doc;
}

export interface EndpointSearchOptions extends EndpointFilter {
    usageKinds?: readonly string[];
    limit?: number;
}

export interface EndpointSearchResult {
    id: string;
    provider: string;
    displayName: string;
    summary: string;
    categories: string[];
    usageKind: string;
    creditPools: string[];
    score: number;
}

/**
 * Pure local discovery search over compiled endpoints (`discover`): ranks
 * candidates across id, provider, displayName, categories, summary,
 * description, and notes with deterministic `score DESC, id ASC` ordering.
 */
export function searchEndpoints(
    bundle: Bundle,
    query: string,
    options: EndpointSearchOptions = {},
): EndpointSearchResult[] {
    const limit = Math.max(1, Math.min(options.limit ?? 20, 200));
    const normalizedQuery = query.trim().toLowerCase();
    const tokens = normalizedQuery.length > 0
        ? normalizedQuery.split(/\s+/).filter(Boolean)
        : [];
    const allowedKinds = options.usageKinds && options.usageKinds.length > 0
        ? new Set(options.usageKinds.map((k) => k.toUpperCase()))
        : undefined;

    const results: EndpointSearchResult[] = [];
    for (const id of Object.keys(bundle.endpoints).sort()) {
        const doc = bundle.endpoints[id];
        if (options.provider !== undefined && doc.provider !== options.provider) {
            continue;
        }
        const categories = doc.meta.categories ?? [];
        if (
            options.category !== undefined &&
            !categories.includes(options.category)
        ) {
            continue;
        }
        const usageKind = doc.usage.model.kind;
        if (allowedKinds !== undefined && !allowedKinds.has(usageKind)) {
            continue;
        }

        const idLower = doc.id.toLowerCase();
        const providerLower = doc.provider.toLowerCase();
        const displayLower = doc.meta.displayName.toLowerCase();
        const categoriesLower = categories.map((c) => c.toLowerCase());
        const summaryLower = doc.meta.summary.toLowerCase();
        const descriptionLower = (doc.meta.description ?? "").toLowerCase();
        const notesLower = (doc.meta.notes ?? []).join(" ").toLowerCase();
        const idSegments = idLower.split(/[#/_-]+/).filter(Boolean);

        let score = 0;
        let matchedAll = true;
        for (const token of tokens) {
            let tokenScore = 0;
            if (idLower === token) tokenScore += 100;
            else if (idSegments.includes(token)) tokenScore += 30;
            else if (idLower.includes(token)) tokenScore += 18;

            if (providerLower === token) tokenScore += 25;
            else if (providerLower.includes(token)) tokenScore += 10;

            if (displayLower.includes(token)) tokenScore += 16;
            if (categoriesLower.some((c) => c === token)) tokenScore += 16;
            else if (categoriesLower.some((c) => c.includes(token))) {
                tokenScore += 10;
            }
            if (summaryLower.includes(token)) tokenScore += 10;
            if (descriptionLower.includes(token)) tokenScore += 4;
            if (notesLower.includes(token)) tokenScore += 2;

            if (tokenScore === 0) {
                matchedAll = false;
                break;
            }
            score += tokenScore;
        }
        if (!matchedAll) continue;

        if (tokens.length > 1) {
            if (idLower.includes(normalizedQuery)) score += 20;
            if (displayLower.includes(normalizedQuery)) score += 12;
            if (summaryLower.includes(normalizedQuery)) score += 8;
        }

        results.push({
            id: doc.id,
            provider: doc.provider,
            displayName: doc.meta.displayName,
            summary: doc.meta.summary,
            categories,
            usageKind,
            creditPools: Object.keys(doc.usage.credits).sort(),
            score,
        });
    }

    results.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
    return results.slice(0, limit);
}
