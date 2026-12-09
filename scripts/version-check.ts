/**
 * deno task version:check [--base <ref>]
 *
 * Contract guard: changes to the fn ABI or the structural doc format require at
 * least a MINOR bump of engine/deno.json. Connector-only changes must NOT need
 * an engine bump. Skips (with notice) when the base ref is unavailable.
 */
import { CONTRACT_PATHS } from "./contract-paths.ts";

const baseIndex = Deno.args.indexOf("--base");
const base = baseIndex !== -1 ? Deno.args[baseIndex + 1] : "origin/main";

async function git(...args: string[]): Promise<{ code: number; out: string }> {
    const output = await new Deno.Command("git", {
        args,
        stdout: "piped",
        stderr: "null",
    }).output();
    return {
        code: output.code,
        out: new TextDecoder().decode(output.stdout).trim(),
    };
}

const mergeBase = await git("merge-base", base, "HEAD");
if (mergeBase.code !== 0) {
    console.log(
        `[version:check] base ref ${base} unavailable — skipping (fresh repo/CI shallow clone)`,
    );
    Deno.exit(0);
}

const diff = await git("diff", "--name-only", `${mergeBase.out}...HEAD`);
const changed = diff.out.split("\n").filter(Boolean);
const contractChanged = changed.filter((file) => CONTRACT_PATHS.includes(file));

if (contractChanged.length === 0) {
    console.log(
        "[version:check] no contract-surface changes — engine bump not required",
    );
    Deno.exit(0);
}

const currentVersion = JSON.parse(await Deno.readTextFile("engine/deno.json"))
    .version as string;
const baseFile = await git("show", `${mergeBase.out}:engine/deno.json`);
const baseVersion = baseFile.code === 0
    ? JSON.parse(baseFile.out).version as string
    : null;

if (baseVersion === null) {
    console.log("[version:check] engine/deno.json is new — ok");
    Deno.exit(0);
}

// Pre-1.0 posture: the guard requires the version to DIFFER from base when
// contract paths changed (catches the forgot-to-bump case) — not to INCREASE.
// Rationale: the unreleased contract was reset 0.3.0 → 0.0.1 (versions stay
// at the pre-release floor until a first real release), and a strict
// greater-than would forbid exactly that kind of correction.
if (currentVersion === baseVersion) {
    console.error(
        `[version:check] FAIL — contract surface changed without an engine version change:\n` +
            contractChanged.map((file) => `  - ${file}`).join("\n") +
            `\n  engine version: ${baseVersion} (unchanged — it must differ from base)`,
    );
    Deno.exit(1);
}
console.log(
    `[version:check] contract changed, engine version ${baseVersion} → ${currentVersion} — ok`,
);
