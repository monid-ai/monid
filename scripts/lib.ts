import { dirname, fromFileUrl, join } from "@std/path";
import { ensureDir, walk } from "@std/fs";
import {
    type Bundle,
    contractConfig,
    loadCategoryRegistry,
    loadConnectorDefs,
    sha256Hex,
    stableStringify,
} from "@shared/core";
import type { Json } from "@shared/core";
import { compileBundle } from "@shared/compiler";

export const REPO_ROOT = fromFileUrl(new URL("../", import.meta.url));
export const OUTPUT_DIR = join(REPO_ROOT, ".output");

/** Versions read as DATA (scripts do not need the packages' code). */
async function versionOf(pkgDir: string): Promise<string> {
    const denoJson = JSON.parse(
        await Deno.readTextFile(join(REPO_ROOT, pkgDir, "deno.json")),
    );
    return denoJson.version as string;
}
export const engineVersion = (): Promise<string> => versionOf("engine");
export const compilerVersion = (): Promise<string> =>
    versionOf("shared/compiler");

/** Cache key: sha256 over every compile input + versions. */
export async function inputsKey(versions: string[]): Promise<string> {
    const parts: string[] = [`versions:${versions.join(",")}`];
    const roots = ["connectors", "shared/core", "shared/compiler"];
    const files: string[] = [join(REPO_ROOT, "config.yml")];
    for (const root of roots) {
        for await (
            const entry of walk(join(REPO_ROOT, root), {
                includeDirs: false,
                exts: [".ts", ".json"],
            })
        ) {
            files.push(entry.path);
        }
    }
    files.sort();
    // Bound concurrent reads while preserving the original sorted hash input.
    const batchSize = 32;
    for (let i = 0; i < files.length; i += batchSize) {
        const hashes = await Promise.all(
            files.slice(i, i + batchSize).map(async (file) =>
                `${file}:${await sha256Hex(await Deno.readTextFile(file))}`
            ),
        );
        parts.push(...hashes);
    }
    return await sha256Hex(parts.join("\n"));
}

/**
 * The ONE place the user-facing endpoint id form ("exa#search") is split —
 * needed only where the two halves matter separately (record's fixture
 * path). Bundle lookups take the id directly (sealUnit, inspectEndpoint).
 */
export function parseEndpointId(
    id: string,
): { provider: string; endpoint: string } {
    const [provider, endpoint, ...rest] = id.split("#");
    if (!provider || !endpoint || rest.length > 0) {
        throw new Error(`expected <provider>#<endpoint>, got: ${id}`);
    }
    return { provider, endpoint };
}

async function gitSha(): Promise<string> {
    try {
        const output = await new Deno.Command("git", {
            args: ["rev-parse", "--short", "HEAD"],
            cwd: REPO_ROOT,
            stdout: "piped",
            stderr: "null",
        }).output();
        if (output.code === 0) {
            return new TextDecoder().decode(output.stdout).trim();
        }
    } catch { /* git unavailable */ }
    return "dev";
}

const FROZEN_CATALOG_VERSION = "0.0.0-frozen";

export interface CompileResult {
    bundle: Bundle;
    outputPath: string;
    cacheHit: boolean;
}

/**
 * Compile through the .output/ cache (gitignored). Key = inputs hash +
 * engine/compiler versions; catalogVersion/generatedAt metadata never
 * participate in the key. `frozenMeta` pins metadata for determinism
 * comparisons (CI double-compile).
 */
export async function compileToOutput(
    opts: { force?: boolean; frozenMeta?: boolean } = {},
    outputDir = OUTPUT_DIR,
): Promise<CompileResult> {
    const [engine, compiler] = await Promise.all([
        engineVersion(),
        compilerVersion(),
    ]);
    const key = await inputsKey([engine, compiler]);
    // ALWAYS the whole repo → ONE artifact. Lookups (provider/endpoint) read
    // the compiled bundle — never re-load defs (design D28).
    const outputPath = join(outputDir, "catalog.json");
    const keyPath = `${outputPath}.key`;

    if (!opts.force) {
        try {
            const cachedKey = await Deno.readTextFile(keyPath);
            if (cachedKey === key) {
                const bundle = JSON.parse(
                    await Deno.readTextFile(outputPath),
                ) as Bundle;
                if (
                    (bundle.catalogVersion === FROZEN_CATALOG_VERSION) ===
                        (opts.frozenMeta ?? false)
                ) {
                    return { bundle, outputPath, cacheHit: true };
                }
            }
        } catch { /* miss */ }
    }

    const connectorsDir = join(REPO_ROOT, "connectors");
    const [connectors, leafCategories] = await Promise.all([
        loadConnectorDefs(connectorsDir),
        loadCategoryRegistry(connectorsDir),
    ]);
    const bundle = await compileBundle(connectors, {
        compilerVersion: compiler,
        builtWithEngineVersion: engine,
        catalogVersion: opts.frozenMeta
            ? FROZEN_CATALOG_VERSION
            : `0.0.0-git.${await gitSha()}`,
        generatedAt: opts.frozenMeta
            ? "1970-01-01T00:00:00.000Z"
            : new Date().toISOString(),
        leafCategories,
    });
    await ensureDir(outputDir);
    await Deno.writeTextFile(
        outputPath,
        JSON.stringify(bundle, null, 2) + "\n",
    );
    await Deno.writeTextFile(keyPath, key);
    return { bundle, outputPath, cacheHit: false };
}

/** One endpoint def found on disk: its directory and its source text. */
export interface EndpointSource {
    dir: string;
    source: string;
}

/**
 * Locate an endpoint's SOURCE directory under
 * `connectors/<provider>/endpoints/**` — endpoints may sit inside GROUP
 * directories (the platform grouping, e.g. apify/endpoints/amazon/…), and
 * since design D22 the endpoint IDENTITY is the def's native path, not
 * the folder name. `endpoint` is the id tail ("apidojo/tweet-scraper",
 * "v1/company/search", "search"). See `matchEndpointDir` for the rules.
 */
export async function findEndpointDir(
    provider: string,
    endpoint: string,
): Promise<string | undefined> {
    const endpointsDir = join(REPO_ROOT, "connectors", provider, "endpoints");
    const sources: EndpointSource[] = [];
    for await (
        const entry of walk(endpointsDir, {
            includeFiles: true,
            match: [/endpoint\.ts$/],
        })
    ) {
        sources.push({
            dir: dirname(entry.path),
            source: await Deno.readTextFile(entry.path),
        });
    }
    return matchEndpointDir(sources, endpoint);
}

/**
 * Pick the def whose identity is `endpoint`, the way the compiler derives
 * it (`shared/compiler/compile.ts`: `def.endpoint ?? request.path`, trailing
 * slashes stripped):
 *   1. a def that pins `endpoint: "/<identity>"` is identified by that
 *      field ALONE — its `request.path` is the vendor route, which sibling
 *      defs may share (exa's /search, /search/lite and /search/deep all
 *      call POST /search);
 *   2. a def with no pinned `endpoint` is identified by its `request.path`
 *      with trailing slashes stripped (the default-identity rule);
 *   3. failing both, the LEAF directory name (pre-D22 convention —
 *      scaffold refreshes still address dirs directly).
 * Identities are unique (the compiler rejects duplicates), so 1 and 2 do
 * not depend on the order `sources` arrive in.
 */
export function matchEndpointDir(
    sources: EndpointSource[],
    endpoint: string,
): string | undefined {
    const identity = `/${endpoint}`;
    let leafMatch: string | undefined;
    for (const { dir, source } of sources) {
        // values are read, not substring-matched: `endpoint: "/search"` is a
        // prefix of `endpoint: "/search/lite"`, and the formatter may wrap a
        // long value onto the next line
        const pinned = /\bendpoint:\s*"([^"]*)"/.exec(source)?.[1];
        if (pinned !== undefined) {
            if (pinned === identity) return dir;
        } else if (
            [...source.matchAll(/\bpath:\s*"([^"]*)"/g)].some(([, path]) =>
                path.replace(/\/+$/, "") === identity
            )
        ) {
            return dir;
        }
        if (dir.replaceAll("\\", "/").endsWith(`/${endpoint}`)) {
            leafMatch = dir;
        }
    }
    return leafMatch;
}

// ── publish emit (.output/publish/) ─────────────────────────────────────
//
// The split, content-addressed layout the hosted catalog service ingests
// from S3 (the manifest schema is mirrored as zPublishManifest in
// monid-services' shared/models/catalog/publish.ts — the publish job's
// download-verify step validates against it, so drift fails loudly there):
//
//   .output/publish/
//   ├── latest.json                          ← pointer; uploaded LAST by CI
//   └── publishes/
//       ├── <tag>/manifest.json
//       └── objects/sha256/<hex>.json        ← doc + fn payloads, pooled
//
// Objects are content-addressed and pooled across tags, so `aws s3 sync`
// moves only genuinely new content and the catalog's diff ingest skips
// everything it has already embedded.

export const PUBLISH_DIR = join(OUTPUT_DIR, "publish");

const objectRelKey = (hash: string) =>
    `publishes/objects/sha256/${hash.replace(/^sha256:/, "")}.json`;

export interface PublishEmit {
    publishDir: string;
    manifestKey: string;
    docCount: number;
    fnCount: number;
}

/**
 * Write the publish tree for `tag` from a compiled bundle. The tag IS the
 * catalogVersion (pushing `catalog-v*` is the publish button); the bundle's
 * own git-sha catalogVersion stamp is compile metadata and does not ride
 * into the manifest.
 *
 * `publishDir` overrides the output root (tests emit into a temp dir).
 */
export async function emitPublish(
    bundle: Bundle,
    tag: string,
    publishDir: string = PUBLISH_DIR,
): Promise<PublishEmit> {
    await Deno.remove(publishDir, { recursive: true }).catch(() => {});
    const objectsDir = join(publishDir, "publishes", "objects", "sha256");
    const manifestDir = join(publishDir, "publishes", tag);
    await ensureDir(objectsDir);
    await ensureDir(manifestDir);

    // Key by destination so each batch writes distinct files. Keep the
    // manifest order independent of the order in which writes finish.
    const objects = new Map<string, string>();

    const docs: Array<Record<string, Json>> = [];
    for (const doc of Object.values(bundle.providers)) {
        objects.set(doc.hash, stableStringify(doc as unknown as Json));
        docs.push({
            id: doc.name,
            kind: "provider",
            provider: doc.name,
            hash: doc.hash,
            key: objectRelKey(doc.hash),
        });
    }
    for (const doc of Object.values(bundle.endpoints)) {
        objects.set(doc.hash, stableStringify(doc as unknown as Json));
        docs.push({
            id: doc.id,
            kind: "endpoint",
            provider: doc.provider,
            hash: doc.hash,
            key: objectRelKey(doc.hash),
        });
    }
    // The fnTable key hashes only the normalized `src`, but the stored
    // object is the FULL entry (api/kind/src/provenance) — provenance can
    // change while src stays identical. Pooled objects must be addressed by
    // the bytes they contain, so the STORAGE key is the hash of the whole
    // entry; the fnTable key stays the logical id in the manifest.
    const fns: Array<Record<string, Json>> = [];
    for (const [key, entry] of Object.entries(bundle.fnTable)) {
        const value = entry as unknown as Json;
        const bytes = stableStringify(value);
        const objectHash = `sha256:${await sha256Hex(bytes)}`;
        objects.set(objectHash, bytes);
        fns.push({ key, objectKey: objectRelKey(objectHash) });
    }

    const writes = [...objects];
    const batchSize = 32;
    for (let i = 0; i < writes.length; i += batchSize) {
        // Wait for every active write before propagating an error so a retry
        // can safely recreate the tree after this call returns.
        const results = await Promise.allSettled(
            writes.slice(i, i + batchSize).map(([hash, bytes]) =>
                Deno.writeTextFile(join(publishDir, objectRelKey(hash)), bytes)
            ),
        );
        for (const result of results) {
            if (result.status === "rejected") throw result.reason;
        }
    }

    const manifestKey = `publishes/${tag}/manifest.json`;
    const manifest: Json = {
        catalogVersion: tag,
        specVersion: contractConfig.schema.specVersion,
        minEngineVersion: bundle.minEngineVersion,
        generatedAt: bundle.generatedAt,
        toolchain: bundle.toolchain as unknown as Json,
        docs: docs as unknown as Json,
        fns: fns as unknown as Json,
        taxonomy: bundle.taxonomy as unknown as Json,
    };
    await Deno.writeTextFile(
        join(manifestDir, "manifest.json"),
        stableStringify(manifest),
    );
    await Deno.writeTextFile(
        join(publishDir, "latest.json"),
        stableStringify({ catalogVersion: tag, manifestKey }),
    );
    return {
        publishDir,
        manifestKey,
        docCount: docs.length,
        fnCount: fns.length,
    };
}
