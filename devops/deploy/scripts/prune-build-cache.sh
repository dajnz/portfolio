#!/usr/bin/env bash
# prune-build-cache.sh <max_size>
#
# Reclaims build cache down to <max_size>, keeping the most recently used
# cache. The flag name differs across Docker releases: buildx-backed prunes
# expose --max-used-space, classic builders expose --keep-storage. Fall back to
# removing all unused cache when neither is advertised.
set -euo pipefail

if [ "$#" -ne 1 ]; then
    echo "usage: prune-build-cache.sh <max_size>" >&2
    exit 2
fi

max_size="$1"
help="$(docker builder prune --help 2>&1 || true)"

if grep -q -- '--max-used-space' <<<"$help"; then
    exec docker builder prune --force --max-used-space "$max_size"
fi

if grep -q -- '--keep-storage' <<<"$help"; then
    exec docker builder prune --force --keep-storage "$max_size"
fi

exec docker builder prune --force
