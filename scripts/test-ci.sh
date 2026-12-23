#!/usr/bin/env bash
set -euo pipefail

# Deno isolates test modules. Give each one a private in-memory copy of
# the same freshly compiled test catalog, including its fixed metadata.
bundle=$(mktemp)
trap 'rm -f "$bundle"' EXIT
bash scripts/test-bundle.sh "$bundle"
MONID_TEST_BUNDLE="$bundle" deno task test "$@"
