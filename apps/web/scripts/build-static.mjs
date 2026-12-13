// Builds the site as plain files in apps/web/out, for hosting without Node.
// Server-only routes are moved aside during the build: sound search, feedback
// and accounts need a backend, there are no blog posts, and the changelog
// entries are release notes for OpenCut.
import { spawnSync } from "node:child_process";
import {
	existsSync,
	mkdirSync,
	readdirSync,
	renameSync,
	rmSync,
} from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const parked = join(root, ".static-parked");
const serverOnly = ["api", "rss.xml", "blog/[slug]", "changelog/[version]"];

const moves = serverOnly.map((route, index) => ({
	from: join(root, "src/app", route),
	to: join(parked, String(index)),
}));

/**
 * The browser asks for preload files as `__next.a.b.txt`. Built on Windows, Next
 * writes them as `__next.a/b.txt` instead, so join those folders back up.
 */
function flattenPreloadFiles(directory) {
	for (const entry of readdirSync(directory, { withFileTypes: true })) {
		if (!entry.isDirectory() || entry.name === "_next") continue;
		const path = join(directory, entry.name);
		if (!entry.name.startsWith("__next.")) {
			flattenPreloadFiles(path);
			continue;
		}
		const files = readdirSync(path, { recursive: true, withFileTypes: true });
		for (const file of files) {
			if (!file.isFile()) continue;
			const source = join(file.parentPath, file.name);
			const suffix = relative(path, source).split(sep).join(".");
			renameSync(source, `${path}.${suffix}`);
		}
		rmSync(path, { recursive: true });
	}
}

mkdirSync(parked, { recursive: true });
let status = 1;
try {
	for (const { from, to } of moves) renameSync(from, to);
	rmSync(join(root, ".next"), { recursive: true, force: true });
	const result = spawnSync("bunx", ["next", "build"], {
		cwd: root,
		stdio: "inherit",
		shell: true,
		env: {
			...process.env,
			NODE_ENV: "production",
			STATIC_EXPORT: "1",
			NEXT_PUBLIC_STATIC_EXPORT: "1",
		},
	});
	status = result.status ?? 1;
	if (status === 0) flattenPreloadFiles(join(root, "out"));
} finally {
	for (const { from, to } of moves) {
		if (existsSync(to)) renameSync(to, from);
	}
	rmSync(parked, { recursive: true, force: true });
}
process.exit(status);
