import type { EffectCategory, EffectDefinition } from "@/effects/types";
import type { NumberParamDefinition, ParamValues } from "@/params";

/**
 * `[name, search words, shader, seconds]`, keyed by the saved type. The last one
 * is the moment shown by the thumbnail.
 */
export type CatalogEntry = [
	name: string,
	keywords: string,
	shader: string,
	stillSeconds?: number,
];

/** How long the thumbnails play before starting over. */
export const PREVIEW_SECONDS = 3;
const DEFAULT_STILL_SECONDS = 1.3;

/** What a shader gets to know about its sliders. */
export interface LookKnobs {
	strength: number;
	speed: number;
	size: number;
	hue: number;
}

function slider({
	key,
	label,
	value,
}: {
	key: keyof LookKnobs;
	label: string;
	value: number;
}): NumberParamDefinition {
	return {
		key,
		label,
		type: "number",
		default: value,
		min: 0,
		max: 100,
		step: 1,
	};
}

/** Every effect gets the sliders that make a difference to it. */
function getSliders({ shader }: { shader: string }): NumberParamDefinition[] {
	return [
		slider(
			shader.includes("AMT")
				? { key: "strength", label: "Strength", value: 50 }
				: { key: "strength", label: "Opacity", value: 100 },
		),
		...(/\b(TIME|LEFT)\b/.test(shader)
			? [slider({ key: "speed", label: "Speed", value: 50 })]
			: []),
		...(/\bSIZE\b/.test(shader)
			? [slider({ key: "size", label: "Size", value: 50 })]
			: []),
		...(shader.includes("hued(")
			? [slider({ key: "hue", label: "Color", value: 0 })]
			: []),
	];
}

/** Turns the saved 0 to 100 of each slider into what the shader works with. */
export function getLookKnobs({ params }: { params: ParamValues }): LookKnobs {
	const read = (key: keyof LookKnobs, fallback: number) => {
		const value = params[key];
		return typeof value === "number" ? value : fallback;
	};
	return {
		strength: read("strength", 50) / 50,
		speed: 2 ** ((read("speed", 50) - 50) / 25),
		size: 2 ** ((read("size", 50) - 50) / 50),
		hue: read("hue", 0) / 100,
	};
}

/** The keys are stored in projects: rename an effect, never its key. */
export function defineEffects({
	category,
	keepsShape = false,
	entries,
}: {
	category: EffectCategory;
	/** For looks that repaint the picture without adding anything around it. */
	keepsShape?: boolean;
	entries: Record<string, CatalogEntry>;
}): EffectDefinition[] {
	return Object.entries(entries).map(
		([type, [name, keywords, shader, stillSeconds = DEFAULT_STILL_SECONDS]]) => ({
			type,
			name,
			category,
			keywords: keywords.split(" "),
			params: getSliders({ shader }),
			stillSeconds,
			renderer: {
				shader: finish({ shader, keepsShape }),
				isAnimated: /\b(TIME|LEFT)\b/.test(shader),
			},
		}),
	);
}

/** Adds the fade to the original for shaders that don't use the strength. */
function finish({
	shader,
	keepsShape,
}: {
	shader: string;
	keepsShape: boolean;
}): string {
	const isFaded = !shader.includes("AMT");
	if (!isFaded && !keepsShape) return shader;
	const result = keepsShape ? "keep(look(uv))" : "look(uv)";
	return `${shader.replace("vec3 effect(vec2 uv)", "vec3 look(vec2 uv)")}
vec3 effect(vec2 uv) {
	return ${isFaded ? `mix(src(uv), ${result}, AMT * 0.5)` : result};
}`;
}
