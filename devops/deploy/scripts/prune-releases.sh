#!/usr/bin/env bash
# prune-releases.sh <releases_root> <days>
#
# Deletes the immediate children of <releases_root> modified more than <days>
# days ago. Release checkouts are only read while a deploy runs — the stack
# runs from images and the rendered compose file lives outside the checkout —
# so an unused checkout is disposable; a later deploy re-clones it when its
# manifest is missing. Age-based (not count-based) retention keeps the nested
# directory a branch ref creates (releases/<branch>/<name>) intact as one unit.
set -euo pipefail

if [ "$#" -ne 2 ]; then
    echo "usage: prune-releases.sh <releases_root> <days>" >&2
    exit 2
fi

releases_root="$1"
days="$2"

case "$releases_root" in
    ''|/)
        echo "ERROR: refusing to prune '$releases_root'" >&2
        exit 2
        ;;
esac

case "$days" in
    0|''|*[!0-9]*)
        echo "ERROR: days must be a positive integer (got '$days')" >&2
        exit 2
        ;;
esac

if [ ! -d "$releases_root" ]; then
    echo "ERROR: releases root not found: $releases_root" >&2
    exit 2
fi

removed=0
while IFS= read -r -d '' release; do
    rm -rf -- "$release"
    echo "removed $release"
    removed=$((removed + 1))
done < <(find "$releases_root" -mindepth 1 -maxdepth 1 -type d \
    -mtime "+$days" -print0)

if [ "$removed" -eq 0 ]; then
    echo "nothing to prune (no releases older than $days days)"
fi
