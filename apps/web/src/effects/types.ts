import type { ParamDefinition, ParamValues } from "@/params";

export interface Effect {
	id: string;
	type: string;
	params: ParamValues;
	enabled: boolean;
}

export type EffectUniformValue = number | number[];

export interface EffectPass {
	shader: string;
	uniforms: Record<string, EffectUniformValue>;
}

export interface EffectPassTemplate {
	shader: string;
	uniforms(params: {
		effectParams: ParamValues;
		width: number;
		height: number;
	}): Record<string, EffectUniformValue>;
}

/** Drawn by the compositor itself, with the shaders built into it. */
export interface CompositorEffectRenderer {
	passes: EffectPassTemplate[];
	buildPasses?: (params: {
		effectParams: ParamValues;
		width: number;
		height: number;
	}) => EffectPass[];
}

/** Drawn next to the compositor with a shader of its own; see `looks`. */
export interface ShaderEffectRenderer {
	shader: string;
	isAnimated: boolean;
}

export type EffectRendererConfig =
	| CompositorEffectRenderer
	| ShaderEffectRenderer;

export type EffectCategory =
	| "basic"
	| "openclose"
	| "motion"
	| "party"
	| "lens"
	| "glitch"
	| "retro"
	| "light"
	| "bling"
	| "love"
	| "nature"
	| "distortion"
	| "split"
	| "art"
	| "color"
	| "frame"
	| "screen"
	| "holiday"
	| "spooky";

export interface EffectDefinition {
	type: string;
	name: string;
	category: EffectCategory;
	keywords: string[];
	params: ParamDefinition[];
	/** The moment its thumbnail shows. */
	stillSeconds?: number;
	renderer: EffectRendererConfig;
}

/** An effect at one moment, ready to be drawn. */
export interface ActiveLook {
	type: string;
	params: ParamValues;
	/** Seconds since the effect started, and until it ends. */
	time: number;
	left: number;
}
