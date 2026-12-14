import ts from "typescript";

/**
 * Closed-term lint: a fn source may reference nothing beyond its own
 * parameters/locals and a small whitelist of pure globals. Free identifiers
 * (module imports, captured closure variables) are compile errors — the engine
 * reinstantiates sources in an empty scope, so capture would silently break.
 *
 * Uses lexical scope tracking (function scopes for `var`/params/functions,
 * block scopes for `let`/`const`/`class`/`catch`/loops) and blocks
 * prototype-chain escapes (`.constructor`, `.__proto__`, `.prototype`,
 * `getPrototypeOf`, `setPrototypeOf`) so decoy inner declarations or
 * prototype walks cannot reach host globals (`Function`, `globalThis`, `Deno`).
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

const FORBIDDEN_PROPERTIES = new Set([
    "constructor",
    "__proto__",
    "prototype",
    "getPrototypeOf",
    "setPrototypeOf",
]);

interface Scope {
    kind: "function" | "block";
    bindings: Set<string>;
}

function staticString(expr: ts.Expression): string | undefined {
    if (
        ts.isStringLiteral(expr) || ts.isNoSubstitutionTemplateLiteral(expr)
    ) {
        return expr.text;
    }
    if (ts.isTemplateExpression(expr)) {
        let out = expr.head.text;
        for (const span of expr.templateSpans) {
            const part = staticString(span.expression);
            if (part === undefined) return undefined;
            out += part + span.literal.text;
        }
        return out;
    }
    if (ts.isParenthesizedExpression(expr)) {
        return staticString(expr.expression);
    }
    if (
        ts.isBinaryExpression(expr) &&
        expr.operatorToken.kind === ts.SyntaxKind.PlusToken
    ) {
        const left = staticString(expr.left);
        const right = staticString(expr.right);
        return left !== undefined && right !== undefined
            ? left + right
            : undefined;
    }
    return undefined;
}

function isFunctionLike(
    node: ts.Node,
): node is ts.FunctionLikeDeclaration {
    return (
        ts.isFunctionDeclaration(node) ||
        ts.isFunctionExpression(node) ||
        ts.isArrowFunction(node) ||
        ts.isMethodDeclaration(node) ||
        ts.isGetAccessorDeclaration(node) ||
        ts.isSetAccessorDeclaration(node) ||
        ts.isConstructorDeclaration(node)
    );
}

function isBlockScopeNode(node: ts.Node): boolean {
    return (
        ts.isBlock(node) ||
        ts.isForStatement(node) ||
        ts.isForInStatement(node) ||
        ts.isForOfStatement(node) ||
        ts.isSwitchStatement(node) ||
        ts.isCatchClause(node)
    );
}

export function lintClosedTerm(canonicalSrc: string, label: string): void {
    const source = ts.createSourceFile(
        "fn.ts",
        `const __fn = (${canonicalSrc});`,
        ts.ScriptTarget.ES2022,
        true,
    );

    const scopes: Scope[] = [{
        kind: "function",
        bindings: new Set<string>(["__fn"]),
    }];
    const references: string[] = [];
    const forbidden: string[] = [];

    const currentScope = () => scopes[scopes.length - 1];
    const currentFnScope = (): Scope => {
        for (let i = scopes.length - 1; i >= 0; i--) {
            if (scopes[i].kind === "function") return scopes[i];
        }
        return scopes[0];
    };

    const isDeclared = (name: string): boolean => {
        for (let i = scopes.length - 1; i >= 0; i--) {
            if (scopes[i].bindings.has(name)) return true;
        }
        return false;
    };

    const collectBinding = (
        name: ts.BindingName | ts.PropertyName | undefined,
        target: Set<string>,
    ) => {
        if (!name) return;
        if (ts.isIdentifier(name)) {
            target.add(name.text);
        } else if (
            ts.isObjectBindingPattern(name) || ts.isArrayBindingPattern(name)
        ) {
            for (const element of name.elements) {
                if (ts.isBindingElement(element)) {
                    collectBinding(element.name, target);
                }
            }
        }
    };

    /** Pre-collect `var` declarations within the current function (stopping at
     *  nested function boundaries) so hoisted `var`s stay function-scoped. */
    const hoistVarsInFunction = (node: ts.Node, fnBindings: Set<string>) => {
        ts.forEachChild(node, (child) => {
            if (isFunctionLike(child)) return;
            if (ts.isVariableDeclarationList(child)) {
                const isBlockScoped = (child.flags & ts.NodeFlags.Let) !== 0 ||
                    (child.flags & ts.NodeFlags.Const) !== 0;
                if (!isBlockScoped) {
                    for (const decl of child.declarations) {
                        collectBinding(decl.name, fnBindings);
                    }
                }
            }
            hoistVarsInFunction(child, fnBindings);
        });
    };

    /** Pre-collect block-scoped declarations directly owned by a block/loop/switch
     *  (stopping at nested blocks and functions) so forward refs inside the same
     *  block work while never leaking out of the block. */
    const collectBlockDecls = (node: ts.Node, blockBindings: Set<string>) => {
        ts.forEachChild(node, (child) => {
            if (isFunctionLike(child)) {
                if (ts.isFunctionDeclaration(child) && child.name) {
                    blockBindings.add(child.name.text);
                }
                return;
            }
            if (ts.isClassDeclaration(child) && child.name) {
                blockBindings.add(child.name.text);
                return;
            }
            if (ts.isVariableDeclarationList(child)) {
                const isBlockScoped = (child.flags & ts.NodeFlags.Let) !== 0 ||
                    (child.flags & ts.NodeFlags.Const) !== 0;
                if (isBlockScoped) {
                    for (const decl of child.declarations) {
                        collectBinding(decl.name, blockBindings);
                    }
                }
            }
            if (!isBlockScopeNode(child)) {
                collectBlockDecls(child, blockBindings);
            }
        });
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
        if (
            (ts.isLabeledStatement(parent) ||
                ts.isBreakOrContinueStatement(parent)) &&
            parent.label === node
        ) return true;
        return false;
    };

    const checkForbiddenAccess = (node: ts.Node) => {
        if (
            ts.isPropertyAccessExpression(node) &&
            FORBIDDEN_PROPERTIES.has(node.name.text)
        ) {
            forbidden.push(`.${node.name.text}`);
        } else if (ts.isElementAccessExpression(node)) {
            const prop = staticString(node.argumentExpression);
            if (prop !== undefined && FORBIDDEN_PROPERTIES.has(prop)) {
                forbidden.push(`[${JSON.stringify(prop)}]`);
            }
        } else if (
            ts.isBindingElement(node) &&
            ts.isObjectBindingPattern(node.parent)
        ) {
            let propName: string | undefined;
            if (node.propertyName) {
                if (
                    ts.isIdentifier(node.propertyName) ||
                    ts.isStringLiteral(node.propertyName) ||
                    ts.isNoSubstitutionTemplateLiteral(node.propertyName)
                ) {
                    propName = node.propertyName.text;
                } else if (ts.isComputedPropertyName(node.propertyName)) {
                    propName = staticString(node.propertyName.expression);
                }
            } else if (ts.isIdentifier(node.name)) {
                propName = node.name.text;
            }
            if (propName !== undefined && FORBIDDEN_PROPERTIES.has(propName)) {
                forbidden.push(`{ ${propName} }`);
            }
        }
    };

    const walk = (node: ts.Node) => {
        checkForbiddenAccess(node);

        if (isFunctionLike(node)) {
            if (ts.isFunctionDeclaration(node) && node.name) {
                currentScope().bindings.add(node.name.text);
            }
            const fnBindings = new Set<string>();
            if (ts.isFunctionExpression(node) && node.name) {
                fnBindings.add(node.name.text);
            }
            for (const param of node.parameters) {
                collectBinding(param.name, fnBindings);
            }
            if (node.body) {
                hoistVarsInFunction(node.body, fnBindings);
                if (ts.isBlock(node.body)) {
                    collectBlockDecls(node.body, fnBindings);
                }
            }
            scopes.push({ kind: "function", bindings: fnBindings });
            try {
                ts.forEachChild(node, walk);
            } finally {
                scopes.pop();
            }
            return;
        }

        if (isBlockScopeNode(node)) {
            const blockBindings = new Set<string>();
            if (ts.isCatchClause(node) && node.variableDeclaration) {
                collectBinding(
                    node.variableDeclaration.name,
                    blockBindings,
                );
            }
            collectBlockDecls(node, blockBindings);
            scopes.push({ kind: "block", bindings: blockBindings });
            try {
                ts.forEachChild(node, walk);
            } finally {
                scopes.pop();
            }
            return;
        }

        if (ts.isClassExpression(node) && node.name) {
            const classBindings = new Set<string>([node.name.text]);
            scopes.push({ kind: "block", bindings: classBindings });
            try {
                ts.forEachChild(node, walk);
            } finally {
                scopes.pop();
            }
            return;
        }

        // Top-level source bindings (e.g. `const __fn = ...`)
        if (ts.isVariableDeclarationList(node)) {
            const isBlockScoped = (node.flags & ts.NodeFlags.Let) !== 0 ||
                (node.flags & ts.NodeFlags.Const) !== 0;
            const target = isBlockScoped
                ? currentScope().bindings
                : currentFnScope().bindings;
            for (const decl of node.declarations) {
                collectBinding(decl.name, target);
            }
        }

        if (
            ts.isIdentifier(node) && !isDeclarationName(node) &&
            !isNonReferencePosition(node) && !isDeclared(node.text)
        ) {
            references.push(node.text);
        }

        ts.forEachChild(node, walk);
    };
    walk(source);

    if (forbidden.length > 0) {
        throw new Error(
            `${label}: fn accesses forbidden prototype property (${
                [...new Set(forbidden)].join(", ")
            })`,
        );
    }

    const free = [...new Set(references)].filter(
        (name) => !GLOBAL_WHITELIST.has(name),
    );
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
