/**
 * The version:check contract list must track the tree: a listed path that
 * no longer exists silently stops being guarded, and a new hook contract or
 * usage-model file that is never added is never guarded at all (#364).
 */
import { assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import { CONTRACT_PATHS } from "./contract-paths.ts";

const root = new URL("../", import.meta.url);

/** Directories whose every file is contract: one hook slot / one
 *  usage-model kind per file. */
const CONTRACT_DIRS = [
    "shared/core/schema/hooks",
    "shared/core/schema/usage/model",
];

Deno.test("version:check: every listed contract path exists", async () => {
    const missing: string[] = [];
    for (const path of CONTRACT_PATHS) {
        try {
            await Deno.stat(new URL(path, root));
        } catch (error) {
            if (!(error instanceof Deno.errors.NotFound)) throw error;
            missing.push(path);
        }
    }
    assertEquals(missing, []);
});

Deno.test("version:check: every hook and usage-model file is guarded", async () => {
    const unguarded: string[] = [];
    for (const dir of CONTRACT_DIRS) {
        for await (
            const entry of Deno.readDir(fromFileUrl(new URL(dir, root)))
        ) {
            const path = `${dir}/${entry.name}`;
            if (
                !entry.isFile || !entry.name.endsWith(".ts") ||
                entry.name.endsWith(".test.ts") ||
                // a re-export barrel adds no shapes of its own
                (entry.name === "mod.ts" && dir.endsWith("/hooks"))
            ) continue;
            if (!CONTRACT_PATHS.includes(path)) unguarded.push(path);
        }
    }
    assertEquals(unguarded.sort(), []);
});
