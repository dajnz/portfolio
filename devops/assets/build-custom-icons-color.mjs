#!/usr/bin/env node
// Builds the colored custom icon subset from drop-in SVG files.
//
// The mono `custom` set (devops/assets/build-custom-icons.mjs) normalizes
// every color to `currentColor`, so its glyphs follow the text color and
// dark mode. That pipeline rejects artwork whose identity is color (brand
// marks) and everything built from gradients/patterns/clip paths. This
// script is the counterpart: every file in resources/icons/custom-color/
// becomes one icon in the `custom-color` set
// (resources/js/iconSubsets/custom-color.json, registered statically in
// resources/js/iconRegistry.ts) and keeps its colors.
//
// Conventions (enforced here, so the build fails loudly instead of
// shipping a broken glyph):
//   - a self-contained SVG (no external href/url references),
//   - a 100x100 viewBox ("0 0 100 100"),
//   - a lowercase [a-z0-9-]+ file name (the icon id).
// defs (gradients, clip paths, masks, filters) are kept as-is. Element ids
// are namespaced per icon, so two icons that both use e.g. `clip0` never
// collide when they render on the same page.
//
// Workflow: drop an SVG into resources/icons/custom-color/, run
// `make custom-icons-color` (pnpm run icons:custom-color), commit the
// updated resources/js/iconSubsets/custom-color.json together with the SVG.

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { IconSet, SVG, cleanupSVG, parseSVG } from '@iconify/tools';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const sourceDir = join(root, 'resources/icons/custom-color');
const outputFile = join(root, 'resources/js/iconSubsets/custom-color.json');
const prefix = 'custom-color';
const width = 100;
const height = 100;
const allowedShapes = ['path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon'];
// Matches `url(#some-id)` with optional quotes around the reference.
const urlReferencePattern = /url\(\s*['"]?([^'")]+)['"]?\s*\)/g;

function fail(message) {
    console.error(`\nColored custom icon build failed:\n${message}`);
    process.exit(1);
}

function iconNameFromFile(file) {
    // The icon id is the file name (minus the .svg extension) verbatim —
    // `custom-color:{name}` must match what the file is called.
    const name = file.slice(0, -4);

    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name)) {
        fail(
            `"${file}" has an invalid icon name "${name}".\n`
            + 'Use a lowercase name with letters, digits and dashes only '
            + '(the id will be "custom-color:' + name + '").',
        );
    }

    return name;
}

function parseSvgFile(file) {
    let svg;

    try {
        svg = new SVG(readFileSync(join(sourceDir, file), 'utf8'));
    } catch (error) {
        fail(`"${file}" is not a valid SVG file (${error.message}).`);
    }

    return svg;
}

function assertConventionalViewBox(file, svg) {
    const viewBox = svg.viewBox;

    if (
        viewBox.left !== 0
        || viewBox.top !== 0
        || viewBox.width !== width
        || viewBox.height !== height
    ) {
        fail(
            `"${file}" does not match the "0 0 100 100" viewBox convention `
            + `(got ${viewBox.left} ${viewBox.top} ${viewBox.width}x${viewBox.height}). `
            + 'Design the icon on a 100x100 canvas and export it without cropping.',
        );
    }
}

function cleanSvgMarkup(file, svg) {
    try {
        // Converts inline styles to attributes and drops editor junk; used
        // defs (gradients, clip paths, masks, filters) survive untouched.
        cleanupSVG(svg);
    } catch (error) {
        fail(
            `"${file}" cannot be cleaned up (${error.message}). `
            + 'Export a self-contained SVG with standard elements only — '
            + 'no embedded HTML, scripts, raster images or text nodes.',
        );
    }
}

function assertSelfContained(file, svg) {
    try {
        parseSVG(svg, ({ node }) => {
            for (const [attr, value] of Object.entries(node.attribs)) {
                if (typeof value !== 'string') {
                    continue;
                }

                for (const [, reference] of value.matchAll(urlReferencePattern)) {
                    const target = reference.trim();

                    if (!target.startsWith('#')) {
                        throw new Error(
                            `${attr}="${value}" references "${target}" instead of a local id`,
                        );
                    }
                }

                if (attr === 'href' && !value.startsWith('#')) {
                    throw new Error(
                        `href="${value}" points outside the SVG — inline the artwork instead`,
                    );
                }
            }
        });
    } catch (error) {
        fail(
            `"${file}" is not self-contained (${error.message}). `
            + 'The colored set is offline-only, so every reference must point '
            + 'to an element inside the same file.',
        );
    }
}

function assertHasDrawableShapes(file, svg) {
    let drawableCount = 0;
    parseSVG(svg, ({ node, parents }) => {
        if (parents.length > 0 && allowedShapes.includes(node.tag)) {
            drawableCount += 1;
        }
    });

    if (drawableCount === 0) {
        fail(`"${file}" produced an empty icon — the SVG has no drawable shapes.`);
    }
}

function namespaceIds(svg, iconName) {
    const ids = new Set();
    parseSVG(svg, ({ node }) => {
        if (typeof node.attribs.id === 'string' && node.attribs.id !== '') {
            ids.add(node.attribs.id);
        }
    });

    if (ids.size === 0) {
        return;
    }

    // `--` cannot appear in an icon name, so prefixed ids stay unique even
    // when two files reuse the same generated id (e.g. Figma's `clip0`).
    const rename = (id) => `${iconName}--${id}`;

    parseSVG(svg, ({ node }) => {
        for (const [attr, value] of Object.entries(node.attribs)) {
            if (typeof value !== 'string') {
                continue;
            }

            if (attr === 'id') {
                node.attribs[attr] = rename(value);
                continue;
            }

            if (attr === 'href' && value.startsWith('#')) {
                const target = value.slice(1);

                if (ids.has(target)) {
                    node.attribs[attr] = `#${rename(target)}`;
                }
                continue;
            }

            if (!value.includes('url(')) {
                continue;
            }

            node.attribs[attr] = value.replace(urlReferencePattern, (match, reference) => {
                const target = reference.trim();

                if (!target.startsWith('#')) {
                    return match;
                }

                const id = target.slice(1);

                return ids.has(id) ? `url(#${rename(id)})` : match;
            });
        }
    });
}

function loadIcon(file) {
    const svg = parseSvgFile(file);
    assertConventionalViewBox(file, svg);
    cleanSvgMarkup(file, svg);
    assertSelfContained(file, svg);
    assertHasDrawableShapes(file, svg);
    namespaceIds(svg, iconNameFromFile(file));

    return svg;
}

function main() {
    mkdirSync(sourceDir, { recursive: true });

    const files = readdirSync(sourceDir)
        .filter((file) => file.endsWith('.svg'))
        .sort();
    const seen = new Set();
    const iconSet = new IconSet({ prefix, width, height, icons: {} });

    for (const file of files) {
        const name = iconNameFromFile(file);

        if (seen.has(name)) {
            fail(`Duplicate icon id "${prefix}:${name}" (check the file names).`);
        }

        seen.add(name);

        if (!iconSet.fromSVG(name, loadIcon(file))) {
            fail(`"${file}" failed to import into the colored icon set.`);
        }

        console.log(`${prefix}:${name}  <-  ${relative(root, join(sourceDir, file))}`);
    }

    // Export validates the set; the subset is then re-assembled into the
    // canonical per-prefix shape the other iconSubsets files use (top-level
    // width/height, per-icon body only, no lastModified stamp — the strict
    // subsets are diffable, so the output must be deterministic).
    const exported = iconSet.export();
    const icons = {};

    for (const [name, icon] of Object.entries(exported.icons)) {
        icons[name] = { body: icon.body };
    }

    const subset = { prefix, width, height, icons };
    writeFileSync(outputFile, `${JSON.stringify(subset, null, 4)}\n`);
    const size = (readFileSync(outputFile).length / 1024).toFixed(1);
    const count = Object.keys(icons).length;

    console.log(
        `${relative(root, outputFile)}  ${count} icon${count === 1 ? '' : 's'}  `
        + `${size} KB — add SVGs to ${relative(root, sourceDir)} and re-run `
        + '`make custom-icons-color`.',
    );
}

main();
