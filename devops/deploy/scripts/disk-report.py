#!/usr/bin/env python3
"""Print a compact disk usage report for the deploy host.

usage: disk-report.py <release_root> [registry_data_root]

Reports the root filesystem, `docker system df` categories, and the size of the
local registry and release checkouts. One record per line, so the Ansible
caller can display stdout_lines without JSON-escaping embedded newlines.
"""

import json
import os
import shutil
import subprocess
import sys

DEFAULT_REGISTRY_ROOT = "/opt/registry/data"


def readable_size(value: int) -> str:
    for unit in ("B", "kB", "MB", "GB", "TB"):
        if value < 1000 or unit == "TB":
            if unit == "B":
                return f"{value}B"
            return f"{value:.1f}{unit}"
        value /= 1000
    return f"{value:.1f}TB"


def directory_size(path: str) -> int | None:
    if not os.path.isdir(path):
        return None
    try:
        result = subprocess.run(
            ["du", "-sk", path],
            capture_output=True,
            text=True,
            check=True,
        )
    except (OSError, subprocess.CalledProcessError):
        return None
    return int(result.stdout.split()[0]) * 1024


def docker_usage() -> list[dict]:
    try:
        result = subprocess.run(
            ["docker", "system", "df", "--format", "{{json .}}"],
            capture_output=True,
            text=True,
            check=True,
        )
    except (OSError, subprocess.CalledProcessError):
        return []

    records = []
    for line in result.stdout.splitlines():
        try:
            records.append(json.loads(line))
        except json.JSONDecodeError:
            continue
    return records


def format_size(value: int | None) -> str:
    return "not present" if value is None else readable_size(value)


def main() -> int:
    if len(sys.argv) not in (2, 3):
        print(
            f"usage: {sys.argv[0]} <release_root> [registry_data_root]",
            file=sys.stderr,
        )
        return 2

    release_root = sys.argv[1]
    registry_root = (
        sys.argv[2] if len(sys.argv) == 3 else DEFAULT_REGISTRY_ROOT
    )

    total, used, free = shutil.disk_usage("/")
    print(
        f"Host disk: {readable_size(used)} used of {readable_size(total)} "
        f"({used / total * 100:.0f}%), {readable_size(free)} free"
    )

    labels = {
        "Local Volumes": "volumes",
        "Build Cache": "build cache",
    }
    records = docker_usage()
    if records:
        for record in records:
            label = labels.get(record.get("Type"), record.get("Type", "?").lower())
            print(
                f"  docker {label:<12} "
                f"total {record.get('TotalCount', '?'):>4}  "
                f"active {record.get('Active', '?'):>3}  "
                f"size {record.get('Size', '?'):>8}  "
                f"reclaimable {record.get('Reclaimable', '?')}"
            )
    else:
        print("  docker usage unavailable")

    print(f"Local registry: {format_size(directory_size(registry_root))}")
    print(
        "Release checkouts: "
        f"{format_size(directory_size(os.path.join(release_root, 'releases')))}"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
