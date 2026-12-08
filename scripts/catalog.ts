/**
 * deno task catalog providers | endpoints | categories | inspect <id>
 *
 * Thin cliffy CLI over the `.output/` compile cache + @shared/core's pure
 * catalog readers (list/inspect are bundle-shape functions — no engine, no
 * compiler).
 */
import { Command } from "@cliffy/command";
import {
    inspectEndpoint,
    inspectResource,
    listCategories,
    listEndpoints,
    listProviders,
    listResources,
    searchEndpoints,
} from "@shared/core";
import { compileToOutput } from "./lib.ts";

await new Command()
    .name("catalog")
    .description("Browse compiled connector bundles.")
    .action(function () {
        this.showHelp();
    })
    .command("providers", "List providers.")
    .action(async () => {
        const { bundle } = await compileToOutput();
        for (const provider of listProviders(bundle)) {
            console.log(
                `${provider.name} — ${provider.displayName}: ${provider.summary} ` +
                    `(${provider.endpointCount} endpoints)`,
            );
        }
    })
    .command("endpoints", "List endpoints, optionally filtered.")
    .option("--provider <name:string>", "Only endpoints of this provider.")
    .option("--category <id:string>", "Only endpoints in this category.")
    .action(async ({ provider, category }) => {
        const { bundle } = await compileToOutput();
        for (const endpoint of listEndpoints(bundle, { provider, category })) {
            console.log(
                `${endpoint.id} — ${endpoint.summary} [${
                    endpoint.categories.join(", ")
                }]`,
            );
        }
    })
    .command(
        "categories",
        "List the closed category vocabulary + endpoint counts.",
    )
    .action(async () => {
        const { bundle } = await compileToOutput();
        for (const category of listCategories(bundle)) {
            console.log(
                `${category.id} — ${category.displayName}` +
                    (category.description ? `: ${category.description}` : "") +
                    ` (${category.endpointCount} endpoints)`,
            );
        }
    })
    .command(
        "search <query:string>",
        "Search endpoints by keyword across ids, metadata, and categories.",
    )
    .option("--provider <name:string>", "Only endpoints of this provider.")
    .option("--category <id:string>", "Only endpoints in this category.")
    .option("--limit <n:number>", "Maximum results to return (default 20).")
    .option("--json", "Output JSON instead of text lines.")
    .action(async ({ provider, category, limit, json }, query) => {
        const { bundle } = await compileToOutput();
        const hits = searchEndpoints(bundle, query, {
            provider,
            category,
            limit,
        });
        if (json) {
            console.log(JSON.stringify(hits, null, 2));
            return;
        }
        for (const hit of hits) {
            console.log(
                `${hit.id} [${hit.usageKind}] — ${hit.summary} [${
                    hit.categories.join(", ")
                }]`,
            );
        }
    })
    .command(
        "inspect <endpoint:string>",
        "Print one endpoint's full contract (its doc).",
    )
    .action(async (_options, endpoint) => {
        const { bundle } = await compileToOutput();
        console.log(JSON.stringify(inspectEndpoint(bundle, endpoint), null, 2));
    })
    .command("resources", "List resource docs, optionally filtered.")
    .option("--provider <name:string>", "Only resources of this provider.")
    .action(async ({ provider }) => {
        const { bundle } = await compileToOutput();
        for (const resource of listResources(bundle, { provider })) {
            console.log(
                `${resource.id} — ${resource.displayName}: ` +
                    `${resource.summary}` +
                    (resource.billed ? " [billed]" : " [free]"),
            );
        }
    })
    .command(
        "inspect-resource <resource:string>",
        "Print one resource's full contract (its doc).",
    )
    .action(async (_options, resource) => {
        const { bundle } = await compileToOutput();
        console.log(JSON.stringify(inspectResource(bundle, resource), null, 2));
    })
    .parse(Deno.args);
