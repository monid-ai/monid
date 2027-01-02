import { assertEquals, assertRejects } from "@std/assert";
import type { Json } from "@shared/core";
import {
    answer,
    assertGated,
    assertInvalid,
    assertProviderError,
    FREE,
    ID,
    liveMissingBox,
    pathParams,
    PROGRAM,
    run,
} from "../../test-support.ts";

const input = { pathParams: { ...pathParams, program_id: PROGRAM } };
const path = `/boxes/${ID}/programs/${PROGRAM}/output`;

Deno.test("kookabox#read-program: while running, then the end from its cursor", async () => {
    const running = await run("read-program", input, "read-program-running");
    assertEquals(running.output, {
        status: "running",
        exit_code: null,
        ended_by: null,
        stdout: "ready\n",
        stderr: "",
        skipped_bytes: 0,
        cursor: "6",
    });
    assertEquals(running.usage, FREE);
    const ended = await run(
        "read-program",
        { ...input, queryParams: { cursor: "6" } },
        "read-program-ended",
    );
    assertEquals(ended.output, {
        status: "ended",
        exit_code: 0,
        ended_by: "itself",
        stdout: "done\n",
        stderr: "",
        skipped_bytes: 0,
        cursor: "11",
    });
});

Deno.test("kookabox#read-program: skipped output, stderr and a broken answer", async () => {
    const read = (body: Json) =>
        run("read-program", input, answer("GET", path, 200, body));
    const result = await read(
        '{"type":"ping"}\n{"type":"skipped","bytes":7,"cursor":"7"}\n' +
            '{"type":"stderr","data":"bad","cursor":"10"}\n',
    );
    assertEquals(result.output, {
        status: "incomplete",
        exit_code: null,
        ended_by: null,
        stdout: "",
        stderr: "bad",
        skipped_bytes: 7,
        cursor: "10",
    });
    await assertRejects(() => read({ type: "ping" }));
});

Deno.test("kookabox#read-program: provider error", () =>
    assertProviderError("read-program", input, "GET", path));

Deno.test("kookabox#read-program: another workspace's box", () =>
    assertGated("read-program", input));

// the passing twins are in the first case
Deno.test("kookabox#read-program: ids and cursors that aren't ours are refused", async () => {
    await assertInvalid("read-program", {
        pathParams: { ...pathParams, program_id: "prg_../x" },
    });
    await assertInvalid("read-program", {
        ...input,
        queryParams: { cursor: "-1" },
    });
});

liveMissingBox("read-program", input);
