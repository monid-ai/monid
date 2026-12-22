import { assertEquals, assertThrows } from "@std/assert";
import { type FnEntry, FnEntryKind } from "@shared/core";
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

Deno.test("fnCoverage fails when the source offset moved", () => {
    const src = "()=>1";
    const moved = record(src, [src, 1]);
    moved.functions[0].ranges[0].startOffset += 3;
    assertThrows(() => fnCoverage([entry(src)], [moved]), Error, "offset");
});
