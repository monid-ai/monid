import { assertEquals, assertThrows } from "@std/assert";
import { type FnEntry, FnEntryKind } from "@shared/core";
import { instantiate } from "@monid/connector-engine";
import {
    FN_URL,
    fnCoverage,
    markFn,
    type ScriptCoverage,
} from "./fn-coverage.ts";

const PREFIX = '(function anonymous(\n) {\n"use strict"; return (';

const entry = (src: string, kind: FnEntryKind = FnEntryKind.FN): FnEntry => ({
    api: "0.1.0",
    kind,
    src,
    provenance: "connectors/x/endpoint.ts#usage.estimate",
});

/** A V8 record of `src`: the root range, then [text, count] ranges. */
function record(src: string, ...parts: [string, number][]): ScriptCoverage {
    const range = (text: string, count: number) => {
        const startOffset = PREFIX.length + src.indexOf(text);
        return { startOffset, endOffset: startOffset + text.length, count };
    };
    const marked = markFn(`"use strict"; return (${src});`);
    return {
        url: marked.split("sourceURL=")[1],
        functions: parts.map(([text, count]) => ({
            ranges: [range(text, count)],
        })),
    };
}

Deno.test("markFn names a linked fn and leaves other sources alone", () => {
    const body = '"use strict"; return (()=>1);';
    assertEquals(markFn(body).startsWith(`${body}\n//# sourceURL=`), true);
    assertEquals(markFn(body).includes(FN_URL), true);
    assertEquals(markFn("return 1"), "return 1");
});

Deno.test("markFn names the source engine/link.ts evaluates", () => {
    const bodies: string[] = [];
    const real = globalThis.Function;
    globalThis.Function = new Proxy(real, {
        construct: (target, args) => {
            bodies.push(String(args[0]));
            return Reflect.construct(target, args);
        },
    });
    try {
        const src = "()=>1";
        instantiate(entry(src), { $fn: { key: "x" } }, "test");
    } finally {
        globalThis.Function = real;
    }
    assertEquals(bodies.map((body) => markFn(body) !== body), [true]);
});

Deno.test("fnCoverage lists the statements no run reached", () => {
    const src = "({data})=>{if(data){return 1;}return 2;}";
    const first = record(src, [src, 1], ["{return 1;}", 0]);
    const [once] = fnCoverage([entry(src)], [first]);
    assertEquals(once, {
        provenance: "connectors/x/endpoint.ts#usage.estimate",
        ran: true,
        statements: 3,
        missed: ["return 1;"],
    });
    // another test module reaches the other branch
    const second = record(src, [src, 1], ["return 2;", 0]);
    assertEquals(fnCoverage([entry(src)], [first, second])[0].missed, []);
});

Deno.test("fnCoverage: a fn that was linked but never called did not run", () => {
    const src = "({data})=>data.a";
    assertEquals(
        fnCoverage([entry(src)], [record(src, [src, 0])])[0].ran,
        false,
    );
    assertEquals(fnCoverage([entry(src)], [])[0].ran, false);
});

Deno.test("fnCoverage: linking a factory is not a run of its fn", () => {
    const inner = "({data})=>data[field]";
    const src = `(field)=>${inner}`;
    const factory = entry(src, FnEntryKind.FACTORY);
    const linked = record(src, [src, 1], [inner, 0]);
    assertEquals(fnCoverage([factory], [linked])[0].ran, false);
    const called = record(src, [src, 1], [inner, 1]);
    assertEquals(fnCoverage([factory], [called])[0], {
        provenance: factory.provenance,
        ran: true,
        statements: 1,
        missed: [],
    });
});

Deno.test("fnCoverage: only the fn a factory returns counts", () => {
    const hook = "({data})=>data[key]";
    const helper = "()=>{const a=1;const b=2;return a+b;}";
    const setup = `const make=${helper};const key=name+make();`;
    for (
        const src of [
            `(name)=>{${setup}return ${hook};}`,
            `(name)=>{${setup}const hook=${hook};return hook;}`,
            `(name)=>{${setup}if(key){return (${hook});}return make;}`,
            `(name)=>{${setup}return key?${hook}:null;}`,
        ]
    ) {
        const result = (count: number) =>
            fnCoverage([entry(src, FnEntryKind.FACTORY)], [
                record(src, [src, 1], [helper, 0], [hook, count]),
            ])[0];
        assertEquals(result(0).ran, false, src);
        assertEquals(result(1).ran, true, src);
    }
    const src = `(name)=>{${setup}const hook=${hook};return hook;}`;
    const linked = record(src, [src, 1], [helper, 1], [hook, 0]);
    assertEquals(
        fnCoverage([entry(src, FnEntryKind.FACTORY)], [linked])[0],
        {
            provenance: "connectors/x/endpoint.ts#usage.estimate",
            ran: false,
            statements: 1,
            missed: ["data[key]"],
        },
    );
});

Deno.test("fnCoverage: a factory that returns a call still gets a result", () => {
    const hook = "({data})=>data.a";
    const src = `(wrap)=>wrap(${hook})`;
    const linked = record(src, [src, 1], [hook, 0]);
    assertEquals(
        fnCoverage([entry(src, FnEntryKind.FACTORY)], [linked])[0].missed,
        ["data.a"],
    );
});

Deno.test("fnCoverage: an empty fn ran only when a test called it", () => {
    for (const src of ["async()=>{}", "function(){}"]) {
        const ran = (count: number) =>
            fnCoverage([entry(src)], [record(src, [src, count])])[0].ran;
        assertEquals(ran(1), true);
        assertEquals(ran(0), false);
        assertEquals(fnCoverage([entry(src)], [])[0].ran, false);
    }
});

Deno.test("fnCoverage fails when the source offset moved", () => {
    const src = "()=>1";
    const moved = record(src, [src, 1]);
    moved.functions[0].ranges[0].startOffset += 3;
    assertThrows(() => fnCoverage([entry(src)], [moved]), Error, "offset");
});

Deno.test("fnCoverage resolves same-named factory hooks in their own blocks", () => {
    const src =
        "(flag)=>{if(flag){const hook=()=>1;return hook;}const hook=()=>2;return hook;}";
    const factory = entry(src, FnEntryKind.FACTORY);
    const second = record(src, [src, 1], ["()=>1", 0], ["()=>2", 1]);
    assertEquals(fnCoverage([factory], [second])[0], {
        provenance: factory.provenance,
        ran: true,
        statements: 2,
        missed: ["1"],
    });
    const first = record(src, [src, 1], ["()=>1", 1], ["()=>2", 0]);
    assertEquals(fnCoverage([factory], [first])[0].missed, ["2"]);
});
