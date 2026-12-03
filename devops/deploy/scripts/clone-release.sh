#!/usr/bin/env bash
# clone-release.sh <repo> <dest> <ref>
#
# Checks out the given git ref (branch, tag or commit SHA) into a dedicated
# release directory. Branches and tags are fetched shallowly. GitHub rejects
# fetching a raw commit SHA ("couldn't find remote ref"), so that case falls
# back to a full fetch of the branches and tags followed by a detached
# checkout. Any pre-existing directory at <dest> is removed first.
set -euo pipefail

if [ "$#" -ne 3 ]; then
    echo "usage: clone-release.sh <repo> <dest> <ref>" >&2
    exit 2
fi

repo="$1"
dest="$2"
ref="$3"

rm -rf "$dest"
git init --quiet "$dest"
git -C "$dest" remote add origin "$repo"

if git -C "$dest" fetch --depth 1 --quiet origin "$ref" 2>/dev/null; then
    git -C "$dest" checkout --quiet --detach FETCH_HEAD
else
    git -C "$dest" fetch --quiet origin \
        '+refs/heads/*:refs/remotes/origin/*' \
        '+refs/tags/*:refs/tags/*'
    git -C "$dest" checkout --quiet --detach "$ref"
fi

echo "cloned $repo at $ref -> $dest"
