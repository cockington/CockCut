import type { MediaTime } from "@/wasm";

/**
 * A transition is stored on the *incoming* clip and plays across the cut it
 * shares with the clip right before it, centred on that cut.
 */
export interface ElementTransition {
	type: string;
	duration: MediaTime;
}

export type TransitionCategory =
	| "basic"
	| "camera"
	| "blur"
	| "light"
	| "glitch"
	| "distortion"
	| "slide"
	| "split"
	| "space"
	| "mask"
	| "effects"
	| "fun";

export interface TransitionDefinition {
	type: string;
	name: string;
	category: TransitionCategory;
	keywords: string[];
	defaultDurationSeconds: number;
	/**
	 * GLSL ES 3.00 body defining `vec4 transition(vec2 uv, float p)`.
	 * See `shaders/prelude.ts` for the helpers and uniforms in scope.
	 */
	shader: string;
}
