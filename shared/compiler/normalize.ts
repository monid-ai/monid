/**
 * Fn source NORMALIZATION — one byte-form per meaning, so cosmetic edits
 * (comments, re-wrapping, indentation) never mint new fn ids or churn doc
 * hashes. The normal form is COMPACT: a single line with no newlines or
 * indentation (author whitespace is not preserved — it is replaced).
 *
 * Pipeline: parse (TS compiler, already a dependency for the closed-term
 * lint) → strip comments → deterministic AST print → COMPACT (walk the
 * parsed AST's leaf tokens and join them on one line). Why the join is safe
 * where naive whitespace-stripping is not:
 *   - the PRINTER's output never relies on ASI (every statement is
 *     semicolon-terminated), so its newlines are pure formatting;
 *   - string/template/regex literals are single parser-disambiguated leaf
 *     tokens copied VERBATIM — semantic newlines INSIDE template strings
 *     and spaces inside regex literals survive untouched;
 *   - a space is inserted only where concatenation would merge tokens
 *     (`return x`, `a+ +b`);
 *   - a SAFETY GATE re-parses the compacted source and re-prints it — any
 *     token-structure drift (e.g. a mis-detected regex) throws at compile
 *     time instead of ever emitting a corrupted fn.
 * (Minifiers were rejected: esbuild adds a wasm/native dependency to the
 * compiler and couples byte-output to its version — design D18.)
 */
import ts from "typescript";

const WRAP_PREFIX = "const __fn = ";

const cache = new Map<string, string>();

function parseWrapped(src: string): ts.SourceFile {
    const sourceFile = ts.createSourceFile(
        "fn.ts",
        `${WRAP_PREFIX}${src};\n`,
        ts.ScriptTarget.ES2022,
        /* setParentNodes */ false,
        ts.ScriptKind.TS,
    );
    const diagnostic = (sourceFile as unknown as {
        parseDiagnostics?: { messageText: unknown }[];
    })
        .parseDiagnostics?.[0];
    if (diagnostic) {
        throw new Error(
            `fn source does not parse: ${
                ts.flattenDiagnosticMessageText(
                    diagnostic.messageText as string,
                    " ",
                )
            }`,
        );
    }
    return sourceFile;
}

/** Parse + comment-strip + canonical AST print (LF pinned, wrap removed). */
function printNormalized(src: string): string {
    const printer = ts.createPrinter({
        removeComments: true,
        newLine: ts.NewLineKind.LineFeed,
    });
    const printed = printer.printFile(parseWrapped(src)).trim();
    if (!printed.startsWith(WRAP_PREFIX) || !printed.endsWith(";")) {
        throw new Error(
            "unexpected canonical printer output shape for fn source",
        );
    }
    return printed.slice(WRAP_PREFIX.length, -1).trim();
}

const STARTS_IDENTISH = /^[\p{ID_Start}\p{ID_Continue}$_0-9]/u;
const ENDS_IDENTISH = /[\p{ID_Start}\p{ID_Continue}$_0-9]$/u;

/** Extract the wrapped function expression from `const __fn = <expr>;`. */
function unwrapExpression(sourceFile: ts.SourceFile): ts.Expression {
    if (sourceFile.statements.length !== 1) {
        throw new Error("unexpected wrapped AST shape for fn source");
    }
    const stmt = sourceFile.statements[0];
    if (!ts.isVariableStatement(stmt)) {
        throw new Error("unexpected wrapped AST shape for fn source");
    }
    const decl = stmt.declarationList.declarations[0];
    if (!decl?.initializer) {
        throw new Error("unexpected wrapped AST shape for fn source");
    }
    return decl.initializer;
}

/** Collect parser-disambiguated leaf tokens from an AST subtree in source order.
 *  Using the parsed tree rather than a standalone scanner guarantees regex
 *  literals, division operators, contextual keywords, and template tokens are
 *  always classified identically to the parser itself. */
function collectLeafTokens(
    node: ts.Node,
    sourceFile: ts.SourceFile,
    tokens: Array<{ kind: ts.SyntaxKind; text: string }>,
): void {
    const children = node.getChildren(sourceFile);
    if (children.length === 0) {
        if (
            node.kind === ts.SyntaxKind.EndOfFileToken ||
            node.kind === ts.SyntaxKind.SyntaxList
        ) {
            return;
        }
        const text = node.getText(sourceFile);
        if (text.length > 0) tokens.push({ kind: node.kind, text });
        return;
    }
    for (const child of children) {
        collectLeafTokens(child, sourceFile, tokens);
    }
}

/** Join the parsed expression's leaf tokens on one line (see module doc for safety). */
function compact(sourceFile: ts.SourceFile): string {
    const tokens: Array<{ kind: ts.SyntaxKind; text: string }> = [];
    collectLeafTokens(unwrapExpression(sourceFile), sourceFile, tokens);
    let out = "";
    let prevText = "";
    let prevLast = "";
    let prevKind: ts.SyntaxKind | undefined;

    for (const { kind, text } of tokens) {
        const first = text[0];
        if (out.length > 0) {
            const merges =
                (ENDS_IDENTISH.test(prevText) && STARTS_IDENTISH.test(text)) ||
                (prevLast === "+" && first === "+") ||
                (prevLast === "-" && first === "-") ||
                (prevLast === "/" && (first === "/" || first === "*")) ||
                (prevKind === ts.SyntaxKind.NumericLiteral &&
                    first === "." &&
                    !/[.eExXoObB]/.test(prevText)) ||
                (prevKind === ts.SyntaxKind.NumericLiteral &&
                    prevLast === "." &&
                    STARTS_IDENTISH.test(text)) ||
                (out.endsWith("<!") && text.startsWith("--"));
            if (merges) out += " ";
        }
        out += text;
        prevText = text;
        prevLast = text[text.length - 1];
        prevKind = kind;
    }
    return out;
}

/** Structural AST equality — kind tree + leaf `text` + non-child operator/flags
 *  fields. Deliberately ignores positions/layout. */
function astEqual(a: ts.Node, b: ts.Node): boolean {
    if (a.kind !== b.kind) return false;
    if (
        (ts.isPrefixUnaryExpression(a) && ts.isPrefixUnaryExpression(b)) ||
        (ts.isPostfixUnaryExpression(a) && ts.isPostfixUnaryExpression(b))
    ) {
        if (a.operator !== b.operator) return false;
    }
    if (ts.isVariableDeclarationList(a) && ts.isVariableDeclarationList(b)) {
        const mask = ts.NodeFlags.Let | ts.NodeFlags.Const;
        if ((a.flags & mask) !== (b.flags & mask)) return false;
    }
    const aChildren: ts.Node[] = [];
    const bChildren: ts.Node[] = [];
    a.forEachChild((child) => {
        aChildren.push(child);
    });
    b.forEachChild((child) => {
        bChildren.push(child);
    });
    if (aChildren.length !== bChildren.length) return false;
    if (aChildren.length === 0) {
        const aText = (a as { text?: string }).text;
        const bText = (b as { text?: string }).text;
        if (aText !== bText) return false;
    }
    return aChildren.every((child, index) => astEqual(child, bChildren[index]));
}

export function normalizeFnSource(src: string): string {
    const hit = cache.get(src);
    if (hit !== undefined) return hit;

    const printed = printNormalized(src);
    const printedAst = parseWrapped(printed);
    const compacted = compact(printedAst);
    // SAFETY GATE, parser-authority: re-PARSE the compacted form and demand
    // structural AST equality with the printed form. Any token-merge or
    // syntax drift produces different nodes and fails HERE, loudly, instead
    // of ever emitting a semantically different fn.
    if (!astEqual(printedAst, parseWrapped(compacted))) {
        throw new Error(
            "fn source compaction altered the AST — refusing to emit",
        );
    }
    cache.set(src, compacted);
    return compacted;
}
