import { describe, expect, test } from "bun:test";
import {
	searchTransitions,
	TRANSITION_CATEGORIES,
	TRANSITIONS,
} from "@/transitions";

describe("transition catalog", () => {
	test("types and names are unique", () => {
		for (const key of ["type", "name"] as const) {
			const values = TRANSITIONS.map((transition) => transition[key]);
			expect(new Set(values).size).toBe(values.length);
		}
	});

	// Saved projects refer to transitions by type.
	test("the first transitions keep their types", () => {
		const types = TRANSITIONS.map(({ type }) => type);
		expect(types).toEqual(
			expect.arrayContaining([
				"mix",
				"black-fade",
				"blur",
				"wipe",
				"pull-in",
				"pull-out",
				"whip-left",
				"whip-right",
				"whip-up",
				"whip-down",
				"spin",
				"shake",
				"floodlight",
				"glare",
				"white-flash",
				"film-burn",
				"tv-scrub",
				"glitch",
				"rgb-split",
				"paper-ball",
				"tearing-paper",
				"clouds",
				"iris",
			]),
		);
	});

	test("every category has transitions", () => {
		for (const { id } of TRANSITION_CATEGORIES) {
			expect(TRANSITIONS.some(({ category }) => category === id)).toBe(true);
		}
	});

	test("search matches names and keywords, in any word order", () => {
		const find = (query: string) =>
			searchTransitions({ query }).map(({ type }) => type);
		expect(find("split BANANA")).toEqual(["banana-split"]);
		expect(find("peel silly")).toContain("banana-split");
		expect(find("  ")).toHaveLength(TRANSITIONS.length);
		expect(find("zzzz")).toEqual([]);
	});
});
