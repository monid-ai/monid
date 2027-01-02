import { join } from "@std/path";
import { Command } from "@cliffy/command";
import ts from "typescript";
import type { Bundle } from "@shared/core";
import { FN_URL, fnCoverage, type ScriptCoverage } from "./fn-coverage.ts";

/**
 * The two coverage rules diff-cover cannot check (run by check.sh, prints
 * markdown):
 *
 *   - connector fns: Deno's own report never credits them, because tests run
 *     the compiled bundle. A fn is new or changed when its content hash is
 *     absent from the base bundle, so a cosmetic edit does not count.
 *   - files no test loads: they are missing from the LCOV report, and
 *     diff-cover skips them.
 */

const { options } = await new Command()
    .name("coverage-check")
    .option("--coverage <dir:string>", "raw `deno test --coverage` directory", {
        required: true,
    })
    .option("--lcov <file:string>", "LCOV report of the same run", {
        required: true,
    })
    .option("--bundle <file:string>", "test bundle of this checkout", {
        required: true,
    })
    .option("--base-bundle <file:string>", "test bundle of the base commit", {
        required: true,
    })
    .option("--changed <file:string>", "added or modified paths, one a line", {
        required: true,
    })
    .option("--fail-under <percent:number>", "minimum statement coverage", {
        required: true,
    })
    .parse(Deno.args);

const readBundle = async (path: string) =>
    JSON.parse(await Deno.readTextFile(path)) as Bundle;

async function fnScripts(dir: string): Promise<ScriptCoverage[]> {
    const scripts: ScriptCoverage[] = [];
    // Bound open files and discard unrelated records before the next batch.
    const batchSize = 32;
    const batch: string[] = [];
    const readBatch = async () => {
        const texts = await Promise.all(
            batch.map((path) => Deno.readTextFile(path)),
        );
        for (const text of texts) {
            if (text.includes(FN_URL)) scripts.push(JSON.parse(text));
        }
        batch.length = 0;
    };
    for await (const file of Deno.readDir(dir)) {
        batch.push(join(dir, file.name));
        if (batch.length === batchSize) await readBatch();
    }
    if (batch.length) await readBatch();
    return scripts;
}

const oneLine = (text: string) =>
    text.length > 120 ? `${text.slice(0, 120)}…` : text;

/** Types and re-exported types compile to nothing a test could run. */
async function hasRuntimeCode(path: string): Promise<boolean> {
    const { outputText } = ts.transpileModule(await Deno.readTextFile(path), {
        compilerOptions: {
            target: ts.ScriptTarget.ESNext,
            module: ts.ModuleKind.ESNext,
            removeComments: true,
        },
    });
    return outputText.replace("export {};", "").trim() !== "";
}

let failed = false;

const [bundle, base] = await Promise.all([
    readBundle(options.bundle),
    readBundle(options.baseBundle),
]);
const changedFns = Object.entries(bundle.fnTable)
    .filter(([key]) => !(key in base.fnTable))
    .map(([, entry]) => entry);

console.log("## Connector functions\n");
if (changedFns.length === 0) {
    console.log("No new or changed connector function.\n");
} else {
    const results = fnCoverage(changedFns, await fnScripts(options.coverage));
    const total = results.reduce((sum, fn) => sum + fn.statements, 0);
    const missed = results.reduce((sum, fn) => sum + fn.missed.length, 0);
    const neverRan = results.filter((fn) => !fn.ran);
    const percent = total === 0 ? 100 : 100 * (total - missed) / total;
    const ok = neverRan.length === 0 && percent >= options.failUnder;
    failed ||= !ok;
    console.log(
        `${ok ? "Pass" : "**Fail**"}: ${results.length} new or changed, ` +
            `${neverRan.length} never ran, statements ${percent.toFixed(1)}% ` +
            `(${total - missed}/${total}, minimum ${options.failUnder}%).\n`,
    );
    for (const fn of neverRan) console.log(`- never ran: ${fn.provenance}`);
    for (const fn of results) {
        if (!fn.ran || fn.missed.length === 0) continue;
        console.log(`- ${fn.provenance}: not reached`);
        for (const text of fn.missed) {
            console.log(`  - \`\` ${oneLine(text)} \`\``);
        }
    }
    console.log();
}

console.log("## Changed files no test loads\n");
const loaded = (await Deno.readTextFile(options.lcov)).split("\n")
    .filter((line) => line.startsWith("SF:"))
    .map((line) => line.replaceAll("\\", "/"));
const unloaded: string[] = [];
for (const path of (await Deno.readTextFile(options.changed)).split("\n")) {
    if (path === "" || loaded.some((line) => line.endsWith(`/${path}`))) {
        continue;
    }
    if (await hasRuntimeCode(path)) unloaded.push(path);
}
failed ||= unloaded.length > 0;
console.log(
    unloaded.length === 0
        ? "None."
        : `**Fail**:\n\n${unloaded.map((path) => `- ${path}`).join("\n")}`,
);

if (failed) Deno.exit(1);
