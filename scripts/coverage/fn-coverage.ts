import { createHash } from "node:crypto";
import ts from "typescript";
import { type FnEntry, FnEntryKind } from "@shared/core";

/** Host-less file URL prefix of a marked fn; no such file exists. */
export const FN_URL = "file:///connector-fns/";

// The wrapper engine/link.ts evaluates a fn source in.
const OPEN = '"use strict"; return (';
const CLOSE = ");";
/** Where a fn source starts in the script V8 builds for `new Function`. */
const SRC_OFFSET = "(function anonymous(\n) {\n".length + OPEN.length;

const fnUrl = (src: string) =>
    FN_URL + createHash("sha256").update(src).digest("hex");

/** Name a `new Function` body that link.ts built; leave any other as is. */
export function markFn(body: string): string {
    if (!body.startsWith(OPEN) || !body.endsWith(CLOSE)) return body;
    const src = body.slice(OPEN.length, -CLOSE.length);
    return `${body}\n//# sourceURL=${fnUrl(src)}`;
}

/** One script record of `deno test --coverage` (V8 precise coverage). */
export interface ScriptCoverage {
    url: string;
    functions: {
        ranges: { startOffset: number; endOffset: number; count: number }[];
    }[];
}

/** One fn's result over the whole test run. */
export interface FnCoverage {
    provenance: string;
    /** False when no test called the fn. */
    ran: boolean;
    statements: number;
    /** Source text of each statement no test reached. */
    missed: string[];
}

/** Statements and concise arrow bodies, as [start, end] in the fn source. */
function statementsOf({ src, kind }: FnEntry): [number, number][] {
    const file = ts.createSourceFile(
        "fn.js",
        `(${src})`,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.JS,
    );
    // Linking alone runs a factory's outer body; only the inner fn counts.
    const minDepth = kind === FnEntryKind.FACTORY ? 2 : 1;
    const found: [number, number][] = [];
    const visit = (node: ts.Node, depth: number) => {
        const concise = ts.isArrowFunction(node.parent) &&
            node.parent.body === node && !ts.isBlock(node);
        const statement = ts.isStatement(node) && !ts.isBlock(node) &&
            !ts.isFunctionDeclaration(node);
        if (depth >= minDepth && (concise || statement)) {
            // -1: the "(" added above
            found.push([node.getStart(file) - 1, node.end - 1]);
        }
        const inner = ts.isFunctionLike(node) ? depth + 1 : depth;
        node.forEachChild((child) => visit(child, inner));
    };
    file.statements.forEach((node) => visit(node, 0));
    return found;
}

/** Coverage of each entry, summed over every script record of the run. */
export function fnCoverage(
    entries: FnEntry[],
    scripts: ScriptCoverage[],
): FnCoverage[] {
    const byUrl = Map.groupBy(scripts, (script) => script.url);
    return entries.map((entry) => {
        const records = (byUrl.get(fnUrl(entry.src)) ?? []).map((script) =>
            script.functions.flatMap((fn) => fn.ranges)
                // innermost range first: it holds the count of an offset
                .sort((a, b) =>
                    (a.endOffset - a.startOffset) -
                    (b.endOffset - b.startOffset)
                )
        );
        for (const ranges of records) {
            // Offsets would silently point at the wrong text.
            if (!ranges.some((range) => range.startOffset === SRC_OFFSET)) {
                throw new Error(
                    `${entry.provenance}: fn source is not at offset ` +
                        `${SRC_OFFSET}; engine/link.ts or V8 changed the wrapper`,
                );
            }
        }
        const statements = statementsOf(entry);
        const missed = statements.filter(([start]) => {
            const at = start + SRC_OFFSET;
            return !records.some((ranges) =>
                (ranges.find((range) =>
                    range.startOffset <= at && at < range.endOffset
                )?.count ?? 0) > 0
            );
        });
        return {
            provenance: entry.provenance,
            ran: missed.length < statements.length || statements.length === 0,
            statements: statements.length,
            missed: missed.map(([start, end]) => entry.src.slice(start, end)),
        };
    });
}
