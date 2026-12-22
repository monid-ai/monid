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

/** The function literal that `node` is or, for a block body, returns. */
function literal(
    node: ts.Node | undefined,
): ts.ArrowFunction | ts.FunctionExpression | undefined {
    while (node && ts.isParenthesizedExpression(node)) node = node.expression;
    if (node && ts.isBlock(node)) {
        const last = node.statements.at(-1);
        return last && ts.isReturnStatement(last)
            ? literal(last.expression)
            : undefined;
    }
    return node && (ts.isArrowFunction(node) || ts.isFunctionExpression(node))
        ? node
        : undefined;
}

/**
 * Where the fn's body starts, and its statements and concise arrow bodies as
 * [start, end], all as offsets in the fn source.
 */
function layoutOf({ src, kind, provenance }: FnEntry) {
    const file = ts.createSourceFile(
        "fn.js",
        `(${src})`,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.JS,
    );
    const [root] = file.statements;
    const outer = literal(
        ts.isExpressionStatement(root) ? root.expression : undefined,
    );
    // Linking alone runs a factory's own body; only the fn it returns counts.
    const fn = kind === FnEntryKind.FACTORY ? literal(outer?.body) : outer;
    if (!fn) {
        throw new Error(
            `${provenance}: expected a function literal` +
                (kind === FnEntryKind.FACTORY ? " that returns one" : ""),
        );
    }
    // -1: the "(" added above
    const start = (node: ts.Node) => node.getStart(file) - 1;
    const statements: [number, number][] = [];
    const visit = (node: ts.Node) => {
        const concise = ts.isArrowFunction(node.parent) &&
            node.parent.body === node && !ts.isBlock(node);
        const statement = ts.isStatement(node) && !ts.isBlock(node) &&
            !ts.isFunctionDeclaration(node);
        if (concise || statement) {
            statements.push([start(node), node.end - 1]);
        }
        node.forEachChild(visit);
    };
    visit(fn.body);
    return { body: start(fn.body), statements };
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
        const reached = (start: number) => {
            const at = start + SRC_OFFSET;
            return records.some((ranges) =>
                (ranges.find((range) =>
                    range.startOffset <= at && at < range.endOffset
                )?.count ?? 0) > 0
            );
        };
        const { body, statements } = layoutOf(entry);
        const missed = statements.filter(([start]) => !reached(start));
        return {
            provenance: entry.provenance,
            ran: reached(body),
            statements: statements.length,
            missed: missed.map(([start, end]) => entry.src.slice(start, end)),
        };
    });
}
