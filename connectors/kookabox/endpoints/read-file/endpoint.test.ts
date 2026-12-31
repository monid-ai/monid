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

const input = { pathParams, body: { path: "a" } };
const path = `/boxes/${ID}/exec`;
/** Checks the whole command too: one read into a copy, then its sizes. */
const read = (body: Record<string, Json>, res: Record<string, Json>) =>
    run(
        "read-file",
        { pathParams, body },
        answer("POST", path, 200, { exit_code: 0, timed_out: false, ...res }, {
            command: 'case "$MONID_PATH" in /*) ;; ' +
                '*) MONID_PATH="/workspace/$MONID_PATH";; esac; ' +
                'if [ ! -f "$MONID_PATH" ] || [ ! -r "$MONID_PATH" ]; then ' +
                'echo "There is no readable file at this path." >&2; ' +
                "exit 1; fi; " +
                "MONID_TMP=$(mktemp -p /dev/shm 2>/dev/null || mktemp) " +
                "|| exit 1; trap 'rm -f \"$MONID_TMP\"' EXIT; " +
                'head -c $((MONID_MAX + 1)) "$MONID_PATH" > "$MONID_TMP" ' +
                '|| exit 1; echo "$MONID_MAX $(stat -c %s "$MONID_TMP") ' +
                '$(stat -Lc %s "$MONID_PATH")" >&2; ' +
                'head -c "$MONID_MAX" "$MONID_TMP"' +
                (body.encoding === "base64" ? " | base64 -w0" : ""),
            env: {
                MONID_PATH: body.path,
                MONID_MAX: String(body.max_bytes ?? 100_000),
            },
        }),
    );

Deno.test("kookabox#read-file: content and size", async () => {
    const result = await read(
        { path: "a.json" },
        { stdout: '{"a": 1}', stderr: "100000 8 8\n" },
    );
    assertEquals(result.output, {
        found: true,
        content: '{"a": 1}',
        size: 8,
        truncated: false,
    });
    assertEquals(result.usage, FREE);
});

Deno.test("kookabox#read-file: the start of a longer file, and none at all", async () => {
    const part = await read(
        { path: "b", encoding: "base64", max_bytes: 3 },
        { stdout: "AP8Q", stderr: "3 4 9\n" },
    );
    assertEquals(part.output, {
        found: true,
        content: "AP8Q",
        size: 9,
        truncated: true,
    });
    // a file in /proc: Linux says 0 bytes, and there is more
    const proc = await read(
        { path: "/proc/version", max_bytes: 3 },
        { stdout: "Lin", stderr: "3 4 0\n" },
    );
    assertEquals(proc.output, {
        found: true,
        content: "Lin",
        size: null,
        truncated: true,
    });
    // KookaBox cut the output itself
    const cut = await read(
        { path: "b", max_bytes: 1_000_000 },
        { stdout: "x", stderr: "1000000 1000000 1000000\n", truncated: true },
    );
    assertEquals((cut.output as { truncated: boolean }).truncated, true);
    const message = "There is no readable file at this path.";
    const none = await read(
        { path: "c" },
        { exit_code: 1, stdout: "", stderr: message + "\n" },
    );
    assertEquals(none.output, { found: false, message });
});

Deno.test("kookabox#read-file: provider error", () =>
    assertProviderError("read-file", input, "POST", path));

Deno.test("kookabox#read-file: a failure inside a 200 is an error", () =>
    assertLateFailure("read-file", input));

Deno.test("kookabox#read-file: another workspace's box", () =>
    assertGated("read-file", input));

Deno.test("kookabox#read-file: at most a million bytes", async () => {
    await assertInvalid("read-file", {
        pathParams,
        body: { path: "a", max_bytes: 1_000_001 },
    });
    const result = await read(
        { path: "a", max_bytes: 1_000_000 },
        { stdout: "", stderr: "1000000 0 0\n" },
    );
    assertEquals(result.httpStatus, 200);
});

liveMissingBox("read-file", { body: input.body });
