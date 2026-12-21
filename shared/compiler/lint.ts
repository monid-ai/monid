import ts from "typescript";

/**
 * Closed-term lint: a fn source may reference nothing beyond its own
 * parameters/locals and a small whitelist of pure globals. Free identifiers
 * (module imports, captured closure variables) are compile errors — the engine
 * reinstantiates sources in an empty scope, so capture would silently break.
 *
 * Names resolve lexically (a declaration binds only inside its own scope), and
 * the routes from a whitelisted global to `Function`/module loading
 * (`.constructor`, `.prototype`, `.__proto__`, also as an object or
 * destructuring key, and `import()`) are compile errors.
 */
const GLOBAL_WHITELIST = new Set([
    "undefined",
    "NaN",
    "Infinity",
    "JSON",
    "Math",
    "Object",
    "Array",
    "String",
    "Number",
    "Boolean",
    "Error",
    "TypeError",
    "RangeError",
    // pure URL-escaping primitives (lifecycle fns build wire paths)
    "encodeURIComponent",
    "decodeURIComponent",
    // async lifecycle fns may name it (e.g. Promise.all over utils.http calls)
    "Promise",
]);

const FORBIDDEN_MEMBERS = new Set(["constructor", "prototype", "__proto__"]);

export function lintClosedTerm(canonicalSrc: string, label: string): void {
    const source = ts.createSourceFile(
        "fn.ts",
        `const __fn = (${canonicalSrc});`,
        ts.ScriptTarget.ES2022,
        true,
    );

    const scopes = new Map<ts.Node, Set<string>>();
    const references: ts.Identifier[] = [];
    const violations: string[] = [];

    const isFnScope = (node: ts.Node) =>
        ts.isFunctionLike(node) || ts.isSourceFile(node) ||
        ts.isClassStaticBlockDeclaration(node);
    const isBlockScope = (node: ts.Node) =>
        ts.isBlock(node) || ts.isCaseBlock(node) || ts.isCatchClause(node) ||
        ts.isIterationStatement(node, false) || ts.isSourceFile(node);
    const enclosing = (node: ts.Node, test: (n: ts.Node) => boolean) => {
        let current = node.parent;
        while (!test(current)) current = current.parent;
        return current;
    };
    // A `var` binds in its function's body: parameter initializers run
    // before the body, so `(x = fetch) => { var fetch; }` reads the global.
    const varScope = (node: ts.Node) => {
        const fn = enclosing(node, isFnScope);
        const body = (fn as { body?: ts.Node }).body;
        return body !== undefined && ts.isBlock(body) ? body : fn;
    };
    const bind = (scope: ts.Node, name: ts.BindingName | undefined) => {
        if (!name) return;
        if (ts.isIdentifier(name)) {
            const names = scopes.get(scope) ?? new Set<string>();
            scopes.set(scope, names.add(name.text));
        } else {
            for (const element of name.elements) {
                if (ts.isBindingElement(element)) bind(scope, element.name);
            }
        }
    };

    const isDeclarationName = (node: ts.Identifier): boolean => {
        const parent = node.parent;
        if (
            (ts.isVariableDeclaration(parent) || ts.isParameter(parent) ||
                ts.isBindingElement(parent) ||
                ts.isFunctionDeclaration(parent) ||
                ts.isFunctionExpression(parent) ||
                ts.isClassDeclaration(parent) ||
                ts.isClassExpression(parent)) && parent.name === node
        ) return true;
        return false;
    };

    const isNonReferencePosition = (node: ts.Identifier): boolean => {
        const parent = node.parent;
        // obj.prop — `prop` is not a reference
        if (ts.isPropertyAccessExpression(parent) && parent.name === node) {
            return true;
        }
        // { key: value } — `key` is not a reference (shorthand IS one)
        if (ts.isPropertyAssignment(parent) && parent.name === node) {
            return true;
        }
        if (
            (ts.isMethodDeclaration(parent) || ts.isGetAccessor(parent) ||
                ts.isSetAccessor(parent)) && parent.name === node
        ) return true;
        // ({ apiKey: renamed }) => — the propertyName side of a binding element
        if (ts.isBindingElement(parent) && parent.propertyName === node) {
            return true;
        }
        return false;
    };

    const forbidden = (name: string | undefined) =>
        name !== undefined && FORBIDDEN_MEMBERS.has(name);

    // The key of an object-destructuring element or an object-literal member.
    // Object literals count too: `({ constructor: F } = Object)` is an
    // assignment pattern, and TypeScript parses it as an object literal.
    // Array elements and rest elements only name a local, so they have no key.
    const keyOf = (node: ts.Node): ts.Node | undefined =>
        ts.isBindingElement(node)
            ? ts.isObjectBindingPattern(node.parent) && !node.dotDotDotToken
                ? node.propertyName ?? node.name
                : undefined
            : ts.isPropertyAssignment(node) ||
                    ts.isShorthandPropertyAssignment(node) ||
                    ts.isMethodDeclaration(node) ||
                    ts.isGetAccessor(node) || ts.isSetAccessor(node)
            ? node.name
            : undefined;
    // The static text of a key: `k`, `"k"`, and `["k"]`.
    const keyText = (key: ts.Node | undefined): string | undefined =>
        key === undefined
            ? undefined
            : ts.isIdentifier(key) || ts.isStringLiteralLike(key)
            ? key.text
            : ts.isComputedPropertyName(key) &&
                    ts.isStringLiteralLike(key.expression)
            ? key.expression.text
            : undefined;

    const walk = (node: ts.Node) => {
        if (ts.isVariableDeclaration(node)) {
            bind(
                ts.isCatchClause(node.parent)
                    ? node.parent
                    : ts.getCombinedNodeFlags(node) & ts.NodeFlags.BlockScoped
                    ? enclosing(node, isBlockScope)
                    : varScope(node),
                node.name,
            );
        } else if (ts.isParameter(node)) {
            bind(node.parent, node.name);
        } else if (
            ts.isFunctionDeclaration(node) || ts.isClassDeclaration(node)
        ) {
            bind(enclosing(node, isBlockScope), node.name);
        } else if (
            ts.isFunctionExpression(node) || ts.isClassExpression(node)
        ) {
            bind(node, node.name);
        } else if (
            ts.isPropertyAccessExpression(node) && forbidden(node.name.text)
        ) {
            violations.push(`.${node.name.text}`);
        } else if (
            ts.isElementAccessExpression(node) &&
            ts.isStringLiteralLike(node.argumentExpression) &&
            forbidden(node.argumentExpression.text)
        ) {
            violations.push(`["${node.argumentExpression.text}"]`);
        } else if (forbidden(keyText(keyOf(node)))) {
            violations.push(`{ ${keyText(keyOf(node))} }`);
        } else if (
            (ts.isCallExpression(node) &&
                node.expression.kind === ts.SyntaxKind.ImportKeyword) ||
            (ts.isMetaProperty(node) &&
                node.keywordToken === ts.SyntaxKind.ImportKeyword)
        ) {
            violations.push("import");
        }
        if (
            ts.isIdentifier(node) && !isDeclarationName(node) &&
            !isNonReferencePosition(node)
        ) {
            references.push(node);
        }
        ts.forEachChild(node, walk);
    };
    walk(source);

    if (violations.length > 0) {
        throw new Error(
            `${label}: fn reaches for the Function constructor or module loader (${
                [...new Set(violations)].join(", ")
            }) — not allowed in a closed term.`,
        );
    }

    const isBound = (id: ts.Identifier) => {
        let child: ts.Node = id;
        for (
            let n: ts.Node | undefined = id.parent;
            n;
            child = n, n = n.parent
        ) {
            // A computed member name (`{ [k](p) {} }`) is evaluated outside
            // the member, so the member's own parameters don't bind it.
            if (ts.isComputedPropertyName(child)) continue;
            if (scopes.get(n)?.has(id.text)) return true;
        }
        return false;
    };
    const free = [
        ...new Set(
            references.filter((id) =>
                !GLOBAL_WHITELIST.has(id.text) && !isBound(id)
            ).map((id) => id.text),
        ),
    ];
    if (free.length > 0) {
        throw new Error(
            `${label}: fn is not a closed term — free identifier(s): ${
                free.join(", ")
            }. ` +
                `Fns may reference only their own parameters/locals` +
                ` (and ${[...GLOBAL_WHITELIST].join("/")}).`,
        );
    }
}
