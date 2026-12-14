import ts from "typescript";

/**
 * Closed-term lint: a fn source may reference nothing beyond its own
 * parameters/locals and a small whitelist of pure globals. Free identifiers
 * (module imports, captured closure variables) are compile errors — the engine
 * reinstantiates sources in an empty scope, so capture would silently break.
 *
 * Uses lexical scope tracking (function/static-block scopes for `var`/params,
 * block scopes for `let`/`const`/`class`/`catch`/loops/case blocks) and rejects
 * selected prototype-chain property patterns (`.constructor`, `.__proto__`,
 * `.prototype`, `getPrototypeOf`, `setPrototypeOf`, unresolved or forbidden
 * destructuring keys, and unresolved computed access on whitelisted globals or
 * functions). Static lint checks determinism and authoring invariants rather than
 * providing runtime sandboxing or containment.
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
    constStrings: Map<string, string>;
}

function staticString(
    expr: ts.Expression,
    resolveConst?: (name: string) => string | undefined,
): string | undefined {
    if (
        ts.isStringLiteral(expr) || ts.isNoSubstitutionTemplateLiteral(expr)
    ) {
        return expr.text;
    }
    if (ts.isIdentifier(expr) && resolveConst) {
        return resolveConst(expr.text);
    }
    if (ts.isTemplateExpression(expr)) {
        let out = expr.head.text;
        for (const span of expr.templateSpans) {
            const part = staticString(span.expression, resolveConst);
            if (part === undefined) return undefined;
            out += part + span.literal.text;
        }
        return out;
    }
    if (ts.isParenthesizedExpression(expr)) {
        return staticString(expr.expression, resolveConst);
    }
    if (
        ts.isBinaryExpression(expr) &&
        expr.operatorToken.kind === ts.SyntaxKind.PlusToken
    ) {
        const left = staticString(expr.left, resolveConst);
        const right = staticString(expr.right, resolveConst);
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
        ts.isCaseBlock(node) ||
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
        constStrings: new Map<string, string>(),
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

    const resolveConstString = (name: string): string | undefined => {
        for (let i = scopes.length - 1; i >= 0; i--) {
            if (scopes[i].constStrings.has(name)) {
                return scopes[i].constStrings.get(name);
            }
            if (scopes[i].bindings.has(name)) return undefined;
        }
        return undefined;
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

    /** Pre-collect `var` declarations within the current function/static block
     *  (stopping at nested function/static-block boundaries) so hoisted `var`s
     *  stay scoped to their enclosing function or class static block. */
    const hoistVarsInFunction = (node: ts.Node, fnBindings: Set<string>) => {
        ts.forEachChild(node, (child) => {
            if (
                isFunctionLike(child) ||
                ts.isClassStaticBlockDeclaration(child)
            ) return;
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

    /** Pre-collect block-scoped declarations directly owned by a block/loop/caseBlock
     *  (stopping at nested blocks, functions, and class static blocks) so forward
     *  refs and const-string aliases inside the same block work independently of
     *  declaration order while never leaking out of the block. */
    const collectBlockDecls = (
        node: ts.Node,
        blockBindings: Set<string>,
        constInits: Array<[string, ts.Expression]>,
    ) => {
        ts.forEachChild(node, (child) => {
            if (
                isFunctionLike(child) ||
                ts.isClassStaticBlockDeclaration(child)
            ) {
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
                const isConst = (child.flags & ts.NodeFlags.Const) !== 0;
                const isBlockScoped = isConst ||
                    (child.flags & ts.NodeFlags.Let) !== 0;
                if (isBlockScoped) {
                    for (const decl of child.declarations) {
                        collectBinding(decl.name, blockBindings);
                        if (
                            isConst && ts.isIdentifier(decl.name) &&
                            decl.initializer
                        ) {
                            constInits.push([decl.name.text, decl.initializer]);
                        }
                    }
                }
            }
            if (!isBlockScopeNode(child)) {
                collectBlockDecls(child, blockBindings, constInits);
            }
        });
    };

    const populateConstStrings = (
        constStrings: Map<string, string>,
        constInits: Array<[string, ts.Expression]>,
    ) => {
        let changed = true;
        while (changed) {
            changed = false;
            for (const [name, init] of constInits) {
                if (constStrings.has(name)) continue;
                const val = staticString(init, resolveConstString);
                if (val !== undefined) {
                    constStrings.set(name, val);
                    changed = true;
                }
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
        if (
            (ts.isLabeledStatement(parent) ||
                ts.isBreakOrContinueStatement(parent)) &&
            parent.label === node
        ) return true;
        return false;
    };

    const checkAssignmentTarget = (expr: ts.Expression) => {
        if (ts.isParenthesizedExpression(expr)) {
            checkAssignmentTarget(expr.expression);
            return;
        }
        if (ts.isArrayLiteralExpression(expr)) {
            for (const el of expr.elements) {
                if (ts.isSpreadElement(el)) checkAssignmentTarget(el.expression);
                else checkAssignmentTarget(el);
            }
            return;
        }
        if (ts.isObjectLiteralExpression(expr)) {
            for (const prop of expr.properties) {
                if (ts.isSpreadAssignment(prop)) {
                    checkAssignmentTarget(prop.expression);
                } else if (ts.isShorthandPropertyAssignment(prop)) {
                    if (FORBIDDEN_PROPERTIES.has(prop.name.text)) {
                        forbidden.push(`{ ${prop.name.text} }`);
                    }
                } else if (ts.isPropertyAssignment(prop)) {
                    if (
                        ts.isIdentifier(prop.name) ||
                        ts.isStringLiteral(prop.name) ||
                        ts.isNoSubstitutionTemplateLiteral(prop.name)
                    ) {
                        if (FORBIDDEN_PROPERTIES.has(prop.name.text)) {
                            forbidden.push(`{ ${prop.name.text} }`);
                        }
                    } else if (ts.isComputedPropertyName(prop.name)) {
                        const resolved = staticString(
                            prop.name.expression,
                            resolveConstString,
                        );
                        if (
                            resolved === undefined ||
                            FORBIDDEN_PROPERTIES.has(resolved)
                        ) {
                            forbidden.push(
                                resolved === undefined
                                    ? "{ [computed] }"
                                    : `{ [${JSON.stringify(resolved)}] }`,
                            );
                        }
                    }
                    checkAssignmentTarget(prop.initializer);
                }
            }
        }
    };

    const checkForbiddenAccess = (node: ts.Node) => {
        if (
            ts.isPropertyAccessExpression(node) &&
            FORBIDDEN_PROPERTIES.has(node.name.text)
        ) {
            forbidden.push(`.${node.name.text}`);
        } else if (ts.isElementAccessExpression(node)) {
            const prop = staticString(
                node.argumentExpression,
                resolveConstString,
            );
            if (prop !== undefined && FORBIDDEN_PROPERTIES.has(prop)) {
                forbidden.push(`[${JSON.stringify(prop)}]`);
            } else if (
                prop === undefined &&
                !ts.isNumericLiteral(node.argumentExpression)
            ) {
                let target: ts.Expression = node.expression;
                while (ts.isParenthesizedExpression(target)) {
                    target = target.expression;
                }
                if (
                    (ts.isIdentifier(target) &&
                        GLOBAL_WHITELIST.has(target.text) &&
                        !isDeclared(target.text)) ||
                    isFunctionLike(target)
                ) {
                    forbidden.push("[computed]");
                }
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
                    const resolved = staticString(
                        node.propertyName.expression,
                        resolveConstString,
                    );
                    if (resolved === undefined) {
                        forbidden.push("{ [computed] }");
                    } else {
                        propName = resolved;
                    }
                }
            } else if (ts.isIdentifier(node.name)) {
                propName = node.name.text;
            }
            if (propName !== undefined && FORBIDDEN_PROPERTIES.has(propName)) {
                forbidden.push(`{ ${propName} }`);
            }
        } else if (
            ts.isBinaryExpression(node) &&
            node.operatorToken.kind === ts.SyntaxKind.EqualsToken
        ) {
            checkAssignmentTarget(node.left);
        } else if (
            (ts.isForInStatement(node) || ts.isForOfStatement(node)) &&
            !ts.isVariableDeclarationList(node.initializer)
        ) {
            checkAssignmentTarget(node.initializer);
        }
    };

    const walk = (node: ts.Node) => {
        checkForbiddenAccess(node);

        if (isFunctionLike(node)) {
            if (ts.isFunctionDeclaration(node) && node.name) {
                currentScope().bindings.add(node.name.text);
            }
            // Computed method/accessor names evaluate in the enclosing scope
            if (
                (ts.isMethodDeclaration(node) ||
                    ts.isGetAccessorDeclaration(node) ||
                    ts.isSetAccessorDeclaration(node)) &&
                node.name && ts.isComputedPropertyName(node.name)
            ) {
                walk(node.name);
            }

            const paramBindings = new Set<string>();
            if (ts.isFunctionExpression(node) && node.name) {
                paramBindings.add(node.name.text);
            }
            for (const param of node.parameters) {
                collectBinding(param.name, paramBindings);
            }

            scopes.push({
                kind: "function",
                bindings: paramBindings,
                constStrings: new Map<string, string>(),
            });
            try {
                for (const param of node.parameters) {
                    walk(param);
                }
                if (node.body) {
                    const bodyBindings = new Set<string>();
                    const bodyConstInits: Array<[string, ts.Expression]> = [];
                    const bodyConstStrings = new Map<string, string>();
                    hoistVarsInFunction(node.body, bodyBindings);
                    if (ts.isBlock(node.body)) {
                        collectBlockDecls(
                            node.body,
                            bodyBindings,
                            bodyConstInits,
                        );
                    }
                    scopes.push({
                        kind: "function",
                        bindings: bodyBindings,
                        constStrings: bodyConstStrings,
                    });
                    try {
                        populateConstStrings(bodyConstStrings, bodyConstInits);
                        walk(node.body);
                    } finally {
                        scopes.pop();
                    }
                }
            } finally {
                scopes.pop();
            }
            return;
        }

        if (ts.isClassStaticBlockDeclaration(node)) {
            const staticBindings = new Set<string>();
            const staticConstInits: Array<[string, ts.Expression]> = [];
            const staticConstStrings = new Map<string, string>();
            hoistVarsInFunction(node.body, staticBindings);
            collectBlockDecls(node.body, staticBindings, staticConstInits);
            scopes.push({
                kind: "function",
                bindings: staticBindings,
                constStrings: staticConstStrings,
            });
            try {
                populateConstStrings(staticConstStrings, staticConstInits);
                ts.forEachChild(node, walk);
            } finally {
                scopes.pop();
            }
            return;
        }

        if (isBlockScopeNode(node)) {
            const blockBindings = new Set<string>();
            const blockConstInits: Array<[string, ts.Expression]> = [];
            const blockConstStrings = new Map<string, string>();
            if (ts.isCatchClause(node) && node.variableDeclaration) {
                collectBinding(
                    node.variableDeclaration.name,
                    blockBindings,
                );
            }
            collectBlockDecls(node, blockBindings, blockConstInits);
            scopes.push({
                kind: "block",
                bindings: blockBindings,
                constStrings: blockConstStrings,
            });
            try {
                populateConstStrings(blockConstStrings, blockConstInits);
                ts.forEachChild(node, walk);
            } finally {
                scopes.pop();
            }
            return;
        }

        if (ts.isClassExpression(node) && node.name) {
            const classBindings = new Set<string>([node.name.text]);
            scopes.push({
                kind: "block",
                bindings: classBindings,
                constStrings: new Map<string, string>(),
            });
            try {
                ts.forEachChild(node, walk);
            } finally {
                scopes.pop();
            }
            return;
        }

        // Top-level source bindings & const string alias tracking
        if (ts.isVariableDeclarationList(node)) {
            const isConst = (node.flags & ts.NodeFlags.Const) !== 0;
            const isBlockScoped = isConst ||
                (node.flags & ts.NodeFlags.Let) !== 0;
            const target = isBlockScoped ? currentScope() : currentFnScope();
            for (const decl of node.declarations) {
                collectBinding(decl.name, target.bindings);
                if (
                    isConst && ts.isIdentifier(decl.name) && decl.initializer
                ) {
                    const val = staticString(
                        decl.initializer,
                        resolveConstString,
                    );
                    if (val !== undefined) {
                        target.constStrings.set(decl.name.text, val);
                    }
                }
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
