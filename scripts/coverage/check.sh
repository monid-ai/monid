#!/usr/bin/env bash
set -uo pipefail

# Coverage of what a pull request adds or changes, as markdown on stdout.
#
#   bash scripts/test-ci.sh --coverage=<dir> --clean \
#       --coverage-raw-data-only --preload=scripts/coverage/mark-fns.ts
#   bash scripts/coverage/check.sh <dir> origin/main
#
# Fails when engine/ and shared/ lines or connector fn statements are under
# FAIL_UNDER, when a new connector fn never ran, or when no test loads a
# changed engine/ or shared/ file. scripts/ is reported only.
FAIL_UNDER=80
coverage=$1
base_ref=$2

base=$(git merge-base "$base_ref" HEAD) || exit 1
work=$(mktemp -d)
trap 'git worktree remove --force "$work/base" 2>/dev/null; rm -rf "$work"' EXIT

{
    git worktree add --quiet --detach "$work/base" "$base" &&
        bash scripts/test-bundle.sh "$work/head.json" &&
        # This checkout's script, run in the base checkout.
        script=$PWD/scripts/test-bundle.sh &&
        (cd "$work/base" && bash "$script" "$work/base.json") &&
        deno coverage "$coverage" --lcov --exclude=/connector-fns/ \
            --output="$work/lcov" &&
        # The working tree, as in the bundle and in diff-cover. A renamed file
        # counts as added.
        git diff --name-only --no-renames --diff-filter=AM "$base" -- \
            'engine/*.ts' 'shared/*.ts' ':!shared/testing/' ':!*.test.ts' \
            >"$work/changed"
} >&2 || exit 1

status=0
diff_cover() {
    pipx run diff-cover==12.0.0 "$work/lcov" --compare-branch="$base" \
        --exclude '**/*.test.ts' 'shared/testing/**' \
        --format "markdown:$work/diff.md" "$@" >&2
    local code=$?
    cat "$work/diff.md" || code=1
    echo
    return $code
}

echo "# Coverage of this change"
echo
echo "## engine/ and shared/ (minimum $FAIL_UNDER% of changed lines)"
echo
diff_cover --include 'engine/**' 'shared/**' --fail-under=$FAIL_UNDER || status=1
echo "## scripts/ (reported only)"
echo
diff_cover --include 'scripts/**' || status=1
deno run --allow-read --allow-env scripts/coverage/check.ts \
    --coverage "$coverage" --lcov "$work/lcov" --changed "$work/changed" \
    --bundle "$work/head.json" --base-bundle "$work/base.json" \
    --fail-under $FAIL_UNDER || status=1
exit $status
