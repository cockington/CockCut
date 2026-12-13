import { mock } from "bun:test";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * `opencut-wasm` is built for bundlers, which import `.wasm` files as modules.
 * Bun doesn't, so instantiate the binary by hand before any test loads it.
 */
const packageDir = dirname(fileURLToPath(import.meta.resolve("opencut-wasm")));
const bindings = await import(join(packageDir, "opencut_wasm_bg.js"));
const { instance } = await WebAssembly.instantiate(
	readFileSync(join(packageDir, "opencut_wasm_bg.wasm")),
	{ "./opencut_wasm_bg.js": bindings },
);
bindings.__wbg_set_wasm(instance.exports);
const start = instance.exports.__wbindgen_start;
if (typeof start === "function") start();

mock.module("opencut-wasm", () => ({ ...bindings }));
