#!/usr/bin/env bash
set -euo pipefail

# Compile the current checkout's test catalog into the file $1.
MONID_TEST_BUNDLE= deno run --allow-read --allow-env --allow-write="$1" - "$1" <<'DENO'
import { testBundle } from "./shared/testing/runner.ts";
await Deno.writeTextFile(Deno.args[0], JSON.stringify(await testBundle()));
DENO
