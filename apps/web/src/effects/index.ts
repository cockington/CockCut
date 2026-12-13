import { generateUUID } from "@/utils/id";
import { buildDefaultParamValues } from "@/params/registry";
import { effectsRegistry } from "./registry";
import type { ParamValues } from "@/params";
import type {
	CompositorEffectRenderer,
	Effect,
	EffectCategory,
	EffectDefinition,
	EffectPass,
} from "@/effects/types";
import { VISUAL_ELEMENT_TYPES } from "@/timeline";

export { effectsRegistry } from "./registry";
export { registerDefaultEffects } from "./definitions";

/** In the order of the panel. */
export const EFFECT_CATEGORIES: readonly {
	id: EffectCategory;
	name: string;
}[] = [
	{ id: "basic", name: "Basic" },
	{ id: "openclose", name: "Opening & Closing" },
	{ id: "motion", name: "Motion" },
	{ id: "party", name: "Party" },
	{ id: "lens", name: "Lens" },
	{ id: "glitch", name: "Glitch" },
	{ id: "retro", name: "Retro" },
	{ id: "light", name: "Light" },
	{ id: "bling", name: "Bling" },
	{ id: "love", name: "Love" },
	{ id: "nature", name: "Nature" },
	{ id: "distortion", name: "Distortion" },
	{ id: "split", name: "Split" },
	{ id: "art", name: "Art" },
	{ id: "color", name: "Color" },
	{ id: "frame", name: "Frames" },
	{ id: "screen", name: "Screens & Cameras" },
	{ id: "holiday", name: "Celebration" },
	{ id: "spooky", name: "Spooky" },
];

/** Every word has to match something; an empty query matches everything. */
export function searchEffects({ query }: { query: string }): EffectDefinition[] {
	const words = query.toLowerCase().split(/\s+/).filter(Boolean);
	return effectsRegistry.getAll().filter(({ name, category, keywords }) => {
		const text = [
			name,
			EFFECT_CATEGORIES.find(({ id }) => id === category)?.name,
			...keywords,
		]
			.join(" ")
			.toLowerCase();
		return words.every((word) => text.includes(word));
	});
}

export function isCompositorEffect(
	definition: EffectDefinition,
): definition is EffectDefinition & { renderer: CompositorEffectRenderer } {
	return "passes" in definition.renderer;
}

/** Nothing for the effects that don't run in the compositor. */
export function resolveEffectPasses({
	definition,
	effectParams,
	width,
	height,
}: {
	definition: EffectDefinition;
	effectParams: ParamValues;
	width: number;
	height: number;
}): EffectPass[] {
	if (!isCompositorEffect(definition)) return [];
	if (definition.renderer.buildPasses) {
		return definition.renderer.buildPasses({ effectParams, width, height });
	}
	return definition.renderer.passes.map((pass) => ({
		shader: pass.shader,
		uniforms: pass.uniforms({ effectParams, width, height }),
	}));
}

export const EFFECT_TARGET_ELEMENT_TYPES = VISUAL_ELEMENT_TYPES;

export function buildDefaultEffectInstance({
	effectType,
}: {
	effectType: string;
}): Effect {
	const definition = effectsRegistry.get(effectType);
	const params: ParamValues = buildDefaultParamValues(definition.params);

	return {
		id: generateUUID(),
		type: effectType,
		params,
		enabled: true,
	};
}
