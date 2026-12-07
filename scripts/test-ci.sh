#!/usr/bin/env bash
set -euo pipefail

# Deno isolates test modules. Give each one a private in-memory copy of
# the same freshly compiled test catalog, including its fixed metadata.
bundle=$(mktemp)
trap 'rm -f "$bundle"' EXIT
MONID_TEST_BUNDLE= deno run --allow-read --allow-env --allow-write="$bundle" - "$bundle" <<'DENO'
import { testBundle } from "./shared/testing/runner.ts";
await Deno.writeTextFile(Deno.args[0], JSON.stringify(await testBundle()));
DENO
MONID_TEST_BUNDLE="$bundle" deno task test "$@"
