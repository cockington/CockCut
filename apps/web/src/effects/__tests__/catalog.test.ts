import { beforeAll, describe, expect, test } from "bun:test";
import {
	buildDefaultEffectInstance,
	EFFECT_CATEGORIES,
	effectsRegistry,
	isCompositorEffect,
	registerDefaultEffects,
	resolveEffectPasses,
	searchEffects,
} from "@/effects";
import { getLookKnobs } from "@/effects/looks/define";
import { buildLookShader } from "@/effects/looks/shader";
import { getLooksKey } from "@/effects/looks/renderer";
import type { EffectDefinition } from "@/effects/types";

let effects: EffectDefinition[] = [];

beforeAll(() => {
	registerDefaultEffects();
	effects = effectsRegistry.getAll();
});

describe("effects catalog", () => {
	test("has distinct types and names", () => {
		expect(effects.length).toBeGreaterThan(600);
		expect(new Set(effects.map(({ type }) => type)).size).toBe(effects.length);
		expect(new Set(effects.map(({ name }) => name)).size).toBe(effects.length);
	});

	test("fills every category of the panel", () => {
		const shown = new Set(EFFECT_CATEGORIES.map(({ id }) => id));
		expect(effects.every(({ category }) => shown.has(category))).toBe(true);
		for (const id of shown) {
			expect(effects.some(({ category }) => category === id)).toBe(true);
		}
	});

	test("has a complete shader for each effect", () => {
		for (const { type, renderer } of effects) {
			if (!("shader" in renderer)) continue;
			const shader = buildLookShader({
				shader: renderer.shader,
				hasAlpha: true,
			});
			expect(shader.match(/vec3 effect\(vec2 uv\)/g), type).toHaveLength(1);
			expect(shader, type).not.toMatch(/undefined|NaN|\[object/);
		}
	});

	test("keeps blur in the compositor", () => {
		const blur = effectsRegistry.get("blur");
		expect(isCompositorEffect(blur)).toBe(true);
		const size = { width: 1920, height: 1080 };
		const passes = (intensity: number) =>
			resolveEffectPasses({
				definition: blur,
				effectParams: { intensity },
				...size,
			});
		expect(passes(15)).toHaveLength(2);
		expect(passes(0)).toHaveLength(0);
	});
});

describe("searchEffects", () => {
	test("finds by name, keyword and category", () => {
		const types = (query: string) =>
			searchEffects({ query }).map(({ type }) => type);
		expect(types("")).toHaveLength(effects.length);
		expect(types("floating hearts")).toContain("hearts-up");
		expect(types("CLUB beams")).toContain("disco-lights");
		expect(types("no such effect")).toHaveLength(0);
	});
});

describe("sliders", () => {
	test("start at what the shader was made for", () => {
		for (const { type } of effects) {
			if (type === "blur") continue;
			const { params } = buildDefaultEffectInstance({ effectType: type });
			const { strength, speed, size, hue } = getLookKnobs({ params });
			// 2 is a full opacity for the effects that have that slider instead.
			expect([1, 2], type).toContain(strength);
			expect([speed, size, hue], type).toEqual([1, 1, 0]);
		}
	});
});

describe("getLooksKey", () => {
	test("only follows the time of moving effects", () => {
		const key = (type: string, time: number) =>
			getLooksKey({ looks: [{ type, params: {}, time, left: 1 }] });
		expect(key("mono", 0)).toBe(key("mono", 1));
		expect(key("hearts-up", 0)).not.toBe(key("hearts-up", 1));
	});
});
