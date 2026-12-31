import { assertEquals } from "@std/assert";
import type { Json } from "@shared/core";
import {
    answer,
    assertGated,
    assertInvalid,
    assertLateFailure,
    assertProviderError,
    FREE,
    ID,
    liveMissingBox,
    pathParams,
    run,
} from "../../test-support.ts";

const input = { pathParams, body: { path: "a", content: "" } };
const path = `/boxes/${ID}/exec`;
const DONE = { exit_code: 0, stdout: "10\n", stderr: "", timed_out: false };

const write = (body: Record<string, Json>, sent: string, res: Json) =>
    run(
        "write-file",
        { pathParams, body },
        answer("POST", path, 200, res, {
            command: 'set -e; case "$MONID_PATH" in /*) ;; ' +
                '*) MONID_PATH="/workspace/$MONID_PATH";; esac; ' +
                'mkdir -p "$(dirname "$MONID_PATH")"; ' + sent +
                ' "$MONID_PATH"; stat -Lc %s "$MONID_PATH"',
            env: { MONID_PATH: body.path },
        }),
    );

Deno.test("kookabox#write-file: the content is one quoted word, the path a variable", async () => {
    const result = await write(
        { path: "a.txt", content: "it's $(id)" },
        `printf %s 'it'\\''s $(id)' >`,
        DONE,
    );
    assertEquals(result.output, { written: true, size: 10 });
    assertEquals(result.usage, FREE);
});

Deno.test("kookabox#write-file: base64 is decoded before the file is touched", async () => {
    const result = await write(
        { path: "/etc/x", content: "AP8Q", encoding: "base64", append: true },
        `MONID_TMP=$(mktemp); trap 'rm -f "$MONID_TMP"' EXIT; ` +
            `printf %s 'AP8Q' | base64 -d > "$MONID_TMP"; ` +
            `cat "$MONID_TMP" >>`,
        { ...DONE, exit_code: 1, stderr: "base64: invalid input" },
    );
    assertEquals(result.output, {
        written: false,
        message: "base64: invalid input",
    });
});

Deno.test("kookabox#write-file: provider error", () =>
    assertProviderError("write-file", input, "POST", path));

Deno.test("kookabox#write-file: a failure inside a 200 is an error", () =>
    assertLateFailure("write-file", input));

Deno.test("kookabox#write-file: another workspace's box", () =>
    assertGated("write-file", input));

Deno.test("kookabox#write-file: at most 30,000 characters", async () => {
    const long = (length: number) => ({
        path: "a",
        content: "x".repeat(length),
    });
    await assertInvalid("write-file", { pathParams, body: long(30_001) });
    const result = await run(
        "write-file",
        { pathParams, body: long(30_000) },
        answer("POST", path, 200, { ...DONE, stdout: "30000\n" }),
    );
    assertEquals(result.output, { written: true, size: 30_000 });
});

liveMissingBox("write-file", { body: input.body });
