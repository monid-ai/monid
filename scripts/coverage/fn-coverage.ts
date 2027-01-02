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

type FnNode = ts.ArrowFunction | ts.FunctionExpression | ts.FunctionDeclaration;

const isFn = (node: ts.Node): node is FnNode =>
    ts.isArrowFunction(node) || ts.isFunctionExpression(node) ||
    ts.isFunctionDeclaration(node);

/** The functions a factory can return: the ones a test can call. */
function returnedFns({ body }: FnNode): FnNode[] {
    if (!body) return [];
    const own: ts.Node[] = []; // everything outside nested functions
    const collect = (node: ts.Node) => {
        own.push(node);
        if (!ts.isFunctionLike(node)) node.forEachChild(collect);
    };
    collect(body);
    let checker: ts.TypeChecker | undefined;
    const resolve = (node: ts.Node | undefined): FnNode[] => {
        if (!node) return [];
        if (isFn(node)) return [node];
        if (ts.isParenthesizedExpression(node)) return resolve(node.expression);
        if (ts.isConditionalExpression(node)) {
            return [...resolve(node.whenTrue), ...resolve(node.whenFalse)];
        }
        if (!ts.isIdentifier(node)) return [];
        // Only factories returning a local name need symbol resolution.
        // Separate branches can each declare a hook with the same name.
        if (!checker) {
            const file = body.getSourceFile();
            const options = {
                noLib: true,
                allowJs: true,
                noResolve: true,
                types: [],
            };
            checker = ts.createProgram([file.fileName], options, {
                ...ts.createCompilerHost(options),
                getSourceFile: (name) =>
                    name === file.fileName ? file : undefined,
            }).getTypeChecker();
        }
        const local = checker.getSymbolAtLocation(node)?.valueDeclaration;
        if (local && ts.isVariableDeclaration(local)) {
            return resolve(local.initializer);
        }
        return local && ts.isFunctionDeclaration(local) ? [local] : [];
    };
    const returned = ts.isBlock(body)
        ? own.filter(ts.isReturnStatement).map((node) => node.expression)
        : [body];
    const fns = new Set(returned.flatMap(resolve));
    // Returned another way, such as from a call: count every inner function.
    return fns.size > 0 ? [...fns] : own.filter(isFn);
}

/**
 * Where each measured function body starts, and its statements and concise
 * arrow bodies as [start, end], all as offsets in the fn source.
 */
function layoutOf({ src, kind }: FnEntry) {
    const file = ts.createSourceFile(
        "fn.js",
        `(${src})`,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.JS,
    );
    const [root] = file.statements;
    const outer = ts.isExpressionStatement(root) &&
            ts.isParenthesizedExpression(root.expression) &&
            isFn(root.expression.expression)
        ? [root.expression.expression]
        : [];
    // Linking alone runs a factory's own body; only what it returns counts.
    const fns = kind === FnEntryKind.FACTORY
        ? outer.flatMap(returnedFns)
        : outer;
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
    const bodies = fns.flatMap((fn) => fn.body ?? []);
    bodies.forEach(visit);
    return { bodies: bodies.map(start), statements };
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
        const { bodies, statements } = layoutOf(entry);
        const missed = statements.filter(([start]) => !reached(start));
        return {
            provenance: entry.provenance,
            ran: bodies.some(reached),
            statements: statements.length,
            missed: missed.map(([start, end]) => entry.src.slice(start, end)),
        };
    });
}
