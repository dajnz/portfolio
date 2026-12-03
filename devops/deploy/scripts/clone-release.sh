#!/usr/bin/env bash
# clone-release.sh <repo> <dest> <ref>
#
# Checks out the given git ref (branch, tag or commit SHA) into a dedicated
# release directory. Branches and tags are fetched shallowly. GitHub rejects
# fetching a raw commit SHA ("couldn't find remote ref"), so that case falls
# back to a full fetch of the branches and tags followed by a detached
# checkout. The checkout is assembled in a temporary sibling and moved into
# place only on success, so a failed clone never leaves a half-initialized
# release directory.
set -euo pipefail

if [ "$#" -ne 3 ]; then
    echo "usage: clone-release.sh <repo> <dest> <ref>" >&2
    exit 2
fi

repo="$1"
dest="$2"
ref="$3"

tmp="${dest}.tmp.$$"
cleanup() {
    rm -rf "$tmp"
}
trap cleanup EXIT

rm -rf "$tmp"
git init --quiet "$tmp"
git -C "$tmp" remote add origin "$repo"

if git -C "$tmp" fetch --depth 1 --quiet origin "$ref" 2>/dev/null; then
    git -C "$tmp" checkout --quiet --detach FETCH_HEAD
else
    git -C "$tmp" fetch --quiet origin \
        '+refs/heads/*:refs/remotes/origin/*' \
        '+refs/tags/*:refs/tags/*'
    git -C "$tmp" checkout --quiet --detach "$ref"
fi

rm -rf "$dest"
mv "$tmp" "$dest"

echo "cloned $repo at $ref -> $dest"
