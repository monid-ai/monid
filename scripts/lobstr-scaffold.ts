/**
 * deno task lobstr:scaffold
 *
 * AUTHORING-TIME generation of the lobstr connector's endpoints from the
 * PUBLIC lobstr.io catalog (no key needed): `GET
 * https://api.lobstr.io/v2/catalog` lists every operation, `GET
 * /v2/catalog/<source>/<resource>/<verb>` gives its whole contract (input
 * JSON Schema, price, pagination, deadline, record). For each operation a
 * caller can run WITHOUT a connected site account, this writes
 * `connectors/lobstr/endpoints/<source>-<resource>-<verb>/` with
 * `endpoint.ts` (pure data) and `schema/inputs.ts` (static zod). The
 * output is committed and deterministic thereafter (the bundle is a pure
 * function of repo content); re-run the script to refresh when the
 * catalog changes, and review the diff.
 *
 * Scope: an operation whose contract `requires` a site account (an X or
 * Facebook session the caller connects with POST /v2/accounts) is SKIPPED:
 * a Monid caller has no way to connect one. An operation where the account
 * is OPTIONAL (`requires.when`) is kept and runs signed out: its `account`
 * option is dropped and the text that describes it is rewritten (REWRITES
 * below, which fail loudly when the catalog text moves).
 */
import { Command } from "@cliffy/command";
import { ensureDir } from "@std/fs";
import { join } from "@std/path";

const API = "https://api.lobstr.io/v2";
const DOCS = "https://docs.lobstr.io/operations";

interface JsonSchemaNode {
    type?: string | string[];
    description?: string;
    enum?: unknown[];
    items?: JsonSchemaNode;
    properties?: Record<string, JsonSchemaNode>;
    required?: string[];
    additionalProperties?: boolean;
    minimum?: number;
    maximum?: number;
    minLength?: number;
    maxLength?: number;
    minItems?: number;
    maxItems?: number;
    pattern?: string;
    default?: unknown;
    examples?: unknown[];
}

interface Contract {
    id: string;
    source: string;
    operation: string;
    version: string;
    title: string;
    summary: string;
    use_when: string;
    site: { title: string };
    input: JsonSchemaNode;
    requires?: { account?: string; when?: string[] };
    price: { credits_per_call: number; description?: string };
    pagination?: { page_size?: number };
    deadline?: { default_s?: number; max_s?: number };
    record?: { properties?: Record<string, unknown> };
    examples?: { request?: Record<string, unknown> }[];
}

/** Monid leaf categories per lobstr.io source (connectors/categories.ts). */
const CATEGORIES: Record<string, string[]> = {
    airbnb: ["hotels"],
    bienici: ["real-estate"],
    booking: ["hotels"],
    expedia: ["hotels"],
    facebook_marketplace: ["classifieds", "facebook"],
    google_lens: ["image-search"],
    google_maps: ["maps"],
    google_news: ["news-search"],
    google_shopping: ["google-shopping"],
    idealista: ["real-estate"],
    lacentrale: ["classifieds"],
    leboncoin: ["classifieds"],
    linkedin: ["jobs", "linkedin"],
    pinterest: ["pinterest", "image-search"],
    realtor: ["real-estate"],
    seloger: ["real-estate"],
    stackoverflow: ["stackoverflow"],
    tripadvisor: ["hotels", "maps"],
    websites: ["company-enrichment", "web-extraction"],
    x: ["twitter"],
    yelp: ["maps"],
    youtube: ["youtube"],
    zillow: ["real-estate"],
};

/** Options never exposed: `account` is a connected site session, which a
 *  Monid caller cannot have. */
const DROPPED_OPTIONS: Record<string, string[]> = {
    "*": ["account"],
};

/** Operations left out although their account is optional: signed out,
 *  they give too little to stand as an endpoint. x/tweets/list reads a
 *  profile's 5 latest posts and no next page, so an agent would take the
 *  start of a list for the list. */
const EXCLUDED: Set<string> = new Set(["x/tweets/list"]);

/** Text that names the account option or an operation this connector
 *  does not carry. [operation, where, old, new]: `where` is "summary",
 *  "use_when" or "input.<option>". A missing `old` throws. */
const REWRITES: [string, string, string, string][] = [
    [
        "leboncoin/listings/get",
        "use_when",
        "; for the seller's number, leboncoin/phones/get.",
        ".",
    ],
    [
        "leboncoin/listings/search",
        "use_when",
        " For a seller's number, call leboncoin/phones/get on a listing with `has_phone`.",
        "",
    ],
    [
        "pinterest/pins/search",
        "use_when",
        "With or without an `account`, each pin is whole",
        "Each pin is whole",
    ],
    [
        "pinterest/pins/search",
        "use_when",
        " Only a connected `account` gives each pin's page on Pinterest (`url`, null signed out), `creator`, and the ads Pinterest places among the pins (`is_promoted`, `ad`: advertiser, campaign, destination, targeting).",
        " Read signed out: each pin's page on Pinterest (`url`) and `creator` are null, and the ads Pinterest places among the pins are not given.",
    ],
    [
        "pinterest/pins/search",
        "input.less_ai",
        " With or without an `account`.",
        "",
    ],
    [
        "x/profiles/get",
        "use_when",
        " Name one of your connected X accounts (`account`) for those; X then counts that account's requests, about 150 profiles for 15 minutes.",
        "",
    ],
    [
        "x/profiles/get",
        "use_when",
        " For what the account posts, use x/tweets/list with the same handle.",
        "",
    ],
];

function quote(text: string): string {
    return JSON.stringify(text);
}

function pascalCase(name: string): string {
    return name.split(/[^A-Za-z0-9]+/).filter(Boolean)
        .map((part) => part[0].toUpperCase() + part.slice(1)).join("");
}

const kebab = (name: string): string => name.replaceAll("_", "-");

/** The lobstr.io id of another operation, as this catalog names it. */
function rewriteRefs(text: string, kept: Set<string>): string {
    return text.replace(
        /\b([a-z_]+)\/([a-z_]+)\/([a-z_]+)\b/g,
        (whole, source: string, resource: string, verb: string) =>
            kept.has(`${source}/${resource}/${verb}`)
                ? `lobstr#${kebab(source)}/${resource}/${verb}`
                : whole,
    );
}

function applyRewrites(op: string, where: string, text: string): string {
    let out = text;
    for (const [target, at, from, to] of REWRITES) {
        if (target !== op || at !== where) continue;
        if (!out.includes(from)) {
            throw new Error(
                `${op} ${where}: the catalog text moved, update REWRITES ` +
                    `(missing: ${from.slice(0, 80)}...)`,
            );
        }
        // <CUT>: the replacement ends the text (the rest described the
        // dropped account and tabs)
        out = to.endsWith("<CUT>")
            ? out.slice(0, out.indexOf(from)) + to.slice(0, -5)
            : out.replace(from, to);
    }
    return out;
}

function describeOf(node: JsonSchemaNode, text: string | undefined): string {
    const parts: string[] = [];
    if (text) parts.push(text.trim());
    if (node.default !== undefined) {
        parts.push(`Default: ${JSON.stringify(node.default)}.`);
    }
    const examples = (node.examples ?? []).slice(0, 2);
    if (examples.length > 0 && node.enum === undefined) {
        parts.push(
            `Example${examples.length > 1 ? "s" : ""}: ${
                examples.map((e) => JSON.stringify(e)).join(", ")
            }.`,
        );
    }
    const clean = parts.join(" ").replace(/\s+/g, " ").trim();
    return clean === "" ? "" : `.describe(${quote(clean)})`;
}

function patternOf(pattern: string, where: string): string {
    try {
        new RegExp(pattern, "u");
    } catch {
        console.warn(`${where}: pattern not valid in JS, dropped: ${pattern}`);
        return "";
    }
    return `.regex(new RegExp(${quote(pattern)}))`;
}

/** JSON Schema → static zod, for the keyword set the lobstr.io catalog
 *  uses (type, enum, bounds, pattern, required, additionalProperties). */
function toZod(
    node: JsonSchemaNode,
    where: string,
    op: string,
    depth: number,
    kept: Set<string>,
): string {
    if (Array.isArray(node.type)) {
        return `z.union([${
            node.type.map((type) =>
                toZod({ ...node, type }, where, op, depth, kept)
            ).join(", ")
        }])`;
    }
    if (Array.isArray(node.enum) && node.enum.length > 0) {
        if (node.enum.every((value) => typeof value === "string")) {
            return `z.enum([${
                node.enum.map((v) => quote(v as string)).join(", ")
            }])`;
        }
        return `z.union([${
            node.enum.map((v) => `z.literal(${JSON.stringify(v)})`).join(
                ", ",
            )
        }])`;
    }
    switch (node.type) {
        case "string": {
            let expr = "z.string()";
            if (node.minLength !== undefined) expr += `.min(${node.minLength})`;
            if (node.maxLength !== undefined) expr += `.max(${node.maxLength})`;
            if (node.pattern) expr += patternOf(node.pattern, where);
            return expr;
        }
        case "integer":
        case "number": {
            let expr = node.type === "integer"
                ? "z.number().int()"
                : "z.number()";
            if (node.minimum !== undefined) expr += `.min(${node.minimum})`;
            if (node.maximum !== undefined) expr += `.max(${node.maximum})`;
            return expr;
        }
        case "boolean":
            return "z.boolean()";
        case "array": {
            const items = node.items
                ? toZod(node.items, `${where}[]`, op, depth + 1, kept) +
                    describeOf(
                        node.items,
                        node.items.description &&
                            rewriteRefs(node.items.description, kept),
                    )
                : "z.unknown()";
            let expr = `z.array(${items})`;
            if (node.minItems !== undefined) expr += `.min(${node.minItems})`;
            if (node.maxItems !== undefined) expr += `.max(${node.maxItems})`;
            return expr;
        }
        case "object": {
            if (!node.properties) {
                return "z.record(z.string(), z.unknown())";
            }
            const required = new Set(node.required ?? []);
            const dropped = depth === 0
                ? [...DROPPED_OPTIONS["*"], ...(DROPPED_OPTIONS[op] ?? [])]
                : [];
            const pad = "    ".repeat(depth + 1);
            const fields = Object.entries(node.properties)
                .filter(([key]) => !dropped.includes(key))
                .map(([key, prop]) => {
                    const path = depth === 0
                        ? `input.${key}`
                        : `${where}.${key}`;
                    const text = prop.description &&
                        rewriteRefs(
                            applyRewrites(op, path, prop.description),
                            kept,
                        );
                    let expr = toZod(prop, path, op, depth + 1, kept) +
                        describeOf(prop, text);
                    if (!required.has(key)) expr += ".optional()";
                    return `${pad}${quote(key)}: ${expr},`;
                });
            const make = node.additionalProperties === false
                ? "z.strictObject"
                : "z.object";
            return `${make}({\n${fields.join("\n")}\n${"    ".repeat(depth)}})`;
        }
        default:
            return "z.unknown()";
    }
}

async function getJson<T>(url: string): Promise<T> {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`GET ${url} → ${response.status}`);
    return await response.json() as T;
}

async function catalog(): Promise<Contract[]> {
    const ids: string[] = [];
    let cursor: string | undefined;
    do {
        const page = await getJson<{
            data: { id: string }[];
            has_more: boolean;
            next_cursor?: string;
        }>(`${API}/catalog${cursor ? `?cursor=${cursor}` : ""}`);
        ids.push(...page.data.map((op) => op.id));
        cursor = page.has_more ? page.next_cursor : undefined;
    } while (cursor);
    const contracts: Contract[] = [];
    for (const id of ids.sort()) {
        const contract = await getJson<Contract>(`${API}/catalog/${id}`);
        contracts.push({ ...contract, id });
    }
    return contracts;
}

function endpointSource(
    contract: Contract,
    schemaName: string,
    kept: Set<string>,
    today: string,
): string {
    const { id, source, operation } = contract;
    const [resource, verb] = operation.split("/");
    const several = (contract.pagination?.page_size ?? 1) > 1;
    const maxS = contract.deadline?.max_s ?? 60;
    const defaultS = contract.deadline?.default_s ?? 30;
    const summary = rewriteRefs(
        applyRewrites(id, "summary", contract.summary),
        kept,
    );
    const description = rewriteRefs(
        applyRewrites(id, "use_when", contract.use_when),
        kept,
    );
    const categories = CATEGORIES[source];
    if (!categories) throw new Error(`${id}: no category for ${source}`);
    const notes: string[] = [];
    if (contract.price.description) notes.push(contract.price.description);
    if (contract.requires?.account) {
        notes.push(
            "Runs signed out, as a visitor's browser: the fields only a " +
                `connected ${contract.requires.account} account gets come ` +
                "back null.",
        );
    }
    const recordFields = Object.keys(contract.record?.properties ?? {})
        .filter((key) => !["object", "id", "position"].includes(key));
    const fieldsText = 'Only these record fields, by path: "name", ' +
        '"address.city" inside an object, "reviews[].rating" in each ' +
        "item of a list; `object`, `id` and `position` always come. Left " +
        "out: every field." +
        (recordFields.length > 0
            ? ` This operation's records have: ${recordFields.join(", ")}.`
            : "");
    const limitLine = several ? `\n                limit: zLimit,` : "";
    const imports = several ? "zLimit" : "";
    return `import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
${
        imports
            ? `import { ${imports} } from "../../schema/run.ts";\n`
            : ""
    }import { ${schemaName} } from "./schema/inputs.ts";

/**
 * ${id} ${contract.version}: generated on ${today} by
 * scripts/lobstr-scaffold.ts from the public lobstr.io contract (GET
 * ${API}/catalog/${id}). Pure data: auth, the vendor's own meter
 * (\`cost.credits\`), the balance strip, the page count and the error
 * digest are inherited leaf-wise from the lobstr provider. Re-run the
 * script to refresh; do not edit by hand.
 */
export default defineEndpoint({
    meta: {
        displayName: ${quote(`${contract.site.title}: ${contract.title}`)},
        summary: ${quote(summary)},
        description: ${quote(description)},
        docsUrl: ${quote(`${DOCS}/${id}`)},
        categories: ${JSON.stringify(categories)},${
        notes.length > 0
            ? `\n        notes: [\n${
                notes.map((n) => `            ${quote(n)},`).join("\n")
            }\n        ],`
            : ""
    }
    },
    endpoint: ${quote(`/${kebab(source)}/${resource}/${verb}`)},
    request: { method: "POST", path: "/run" },
    input: {
        schema: {
            body: z.strictObject({
                options: ${schemaName},
                fields: z.array(z.string().min(1)).min(1).describe(
                    ${quote(fieldsText)},
                ).optional(),${limitLine}
                timeout_s: z.number().int().min(1).max(${maxS}).describe(
                    ${
        quote(
            `Seconds to wait at most for the page (default ${defaultS}, at most ${maxS}).`,
        )
    },
                ).optional(),
            }),
        },
        /** The wire body: the caller's options (and fields, limit,
         *  timeout_s) as they are, plus the operation's id. */
        toRequest: ({ data, utils }) => ({
            ...data.input,
            body: utils.json.merge(data.input.body ?? {}, {
                source: ${quote(source)},
                operation: ${quote(operation)},
            }),
        }),
    },
    timeouts: { requestMs: ${(maxS + 10) * 1000}, runMs: ${
        (maxS + 10) * 1000
    } },
    usage: {
        /** ${contract.price.credits_per_call} credit${
        contract.price.credits_per_call > 1 ? "s" : ""
    } per page that returns records
         *  (the lobstr.io catalog's price); the vendor's \`cost.credits\`
         *  settles the bill. */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.PAGE,
            label: "pages",
            consumes: { credit: "default", amount: ${contract.price.credits_per_call} },
        },
    },
});
`;
}

await new Command()
    .name("lobstr-scaffold")
    .description(
        "Generate the lobstr connector's endpoints from the public " +
            "lobstr.io catalog.",
    )
    .action(async () => {
        const contracts = await catalog();
        const runnable = contracts.filter((c) =>
            !EXCLUDED.has(c.id) &&
            (!c.requires?.account || (c.requires.when ?? []).length > 0)
        );
        const skipped = contracts.filter((c) => !runnable.includes(c));
        const kept = new Set(runnable.map((c) => c.id));
        const today = new Date().toISOString().slice(0, 10);
        const root = join("connectors", "lobstr", "endpoints");
        for (const contract of runnable) {
            const [resource, verb] = contract.operation.split("/");
            // leaf folder names are the identity check across the
            // connector, so the source is part of the name
            const dir = join(
                root,
                kebab(`${contract.source}-${resource}-${verb}`),
            );
            await ensureDir(join(dir, "schema"));
            const schemaName = `z${pascalCase(contract.id)}Options`;
            await Deno.writeTextFile(
                join(dir, "schema", "inputs.ts"),
                `import { z } from "zod";

/**
 * ${contract.id} ${contract.version}: the operation's \`options\`, from its
 * published input JSON Schema (GET ${API}/catalog/${contract.id}),
 * generated on ${today} by scripts/lobstr-scaffold.ts. Strict as the
 * contract is: an unknown option is refused before the wire.
 */
export const ${schemaName} = ${
                    toZod(contract.input, "input", contract.id, 0, kept)
                };
`,
            );
            await Deno.writeTextFile(
                join(dir, "endpoint.ts"),
                endpointSource(contract, schemaName, kept, today),
            );
        }
        // one schema-valid input per endpoint, for the shared-chain
        // tests: the contract's first example, minus the dropped options
        const inputs: Record<string, unknown> = {};
        for (const contract of runnable) {
            const [resource, verb] = contract.operation.split("/");
            const example = contract.examples?.[0]?.request;
            if (!example) throw new Error(`${contract.id}: no example`);
            const dropped = [
                ...DROPPED_OPTIONS["*"],
                ...(DROPPED_OPTIONS[contract.id] ?? []),
            ];
            const options = Object.fromEntries(
                Object.entries(example).filter(([k]) => !dropped.includes(k)),
            );
            inputs[`${kebab(contract.source)}/${resource}/${verb}`] = {
                options,
            };
        }
        await Deno.writeTextFile(
            join("connectors", "lobstr", "test-inputs.json"),
            JSON.stringify(inputs, null, 4) + "\n",
        );
        console.log(
            `wrote ${runnable.length} endpoints; skipped ${skipped.length} ` +
                `(a connected account, or too little signed out): ${
                    skipped.map((c) => c.id).join(", ")
                }`,
        );
    })
    .parse(Deno.args);
