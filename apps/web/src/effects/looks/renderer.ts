import { INTENSITY_TO_SIGMA_DIVISOR } from "@/effects/definitions/blur";
import { effectsRegistry } from "@/effects/registry";
import type { ActiveLook } from "@/effects/types";
import { createCanvasSurface } from "@/services/renderer/canvas-utils";
import { compileProgram, createTexture } from "@/transitions/renderer";
import { VERTEX_SHADER } from "@/transitions/shaders/prelude";
import { getLookKnobs } from "./define";
import { buildLookShader } from "./shader";
import { drawLetterAtlas, drawSpriteAtlas } from "./sprites";

interface CompiledLook {
	program: WebGLProgram;
	uniforms: Record<UniformName, WebGLUniformLocation | null>;
}

const UNIFORM_NAMES = [
	"u_resolution",
	"u_time",
	"u_strength",
	"u_size",
	"u_hue",
] as const;
type UniformName = (typeof UNIFORM_NAMES)[number];

interface GlState {
	canvas: OffscreenCanvas;
	gl: WebGL2RenderingContext;
	image: WebGLTexture;
	programs: Map<string, CompiledLook>;
}

/**
 * Blur is the compositor's, except when another effect has to come after it.
 * The radius of `haze()` is twice the sigma that the compositor would use.
 */
const BLUR_SHADER = `
vec3 effect(vec2 uv) { return haze(uv, u_strength * ${2 / INTENSITY_TO_SIGMA_DIVISOR / 1080}); }`;

function getShader({ type }: { type: string }): string {
	if (type === "blur") return BLUR_SHADER;
	const { renderer } = effectsRegistry.get(type);
	if (!("shader" in renderer)) throw new Error(`'${type}' has no shader`);
	return renderer.shader;
}

/**
 * Runs the effects of `looks/catalog`. Like the transitions, it sits next to the
 * wgpu compositor, so it works with the published `opencut-wasm` package.
 */
export class LookEffectRenderer {
	private state: GlState | null = null;

	/** The returned canvas is reused by the next call: copy it in the same task. */
	render({
		source,
		look: { type, params, time, left },
		hasAlpha,
		width,
		height,
	}: {
		source: TexImageSource;
		look: ActiveLook;
		/** Whether the picture may be see-through. Costs twice as much. */
		hasAlpha: boolean;
		width: number;
		height: number;
	}): OffscreenCanvas {
		const state = this.ensureState();
		const { gl, canvas, image } = state;
		const { program, uniforms } = this.getProgram({ state, type, hasAlpha });

		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_2D, image);
		gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
		gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
		gl.generateMipmap(gl.TEXTURE_2D);

		// Only now: the source may be this very canvas, with the effect before.
		if (canvas.width !== width || canvas.height !== height) {
			canvas.width = width;
			canvas.height = height;
		}
		const { strength, speed, size, hue } = getLookKnobs({ params });
		gl.viewport(0, 0, width, height);
		gl.useProgram(program);
		gl.uniform2f(uniforms.u_resolution, width, height);
		gl.uniform2f(uniforms.u_time, time * speed, left * speed);
		gl.uniform1f(
			uniforms.u_strength,
			type === "blur" ? Number(params.intensity) : strength,
		);
		gl.uniform1f(uniforms.u_size, size);
		gl.uniform1f(uniforms.u_hue, hue);
		gl.drawArrays(gl.TRIANGLES, 0, 3);
		return canvas;
	}

	private ensureState(): GlState {
		if (this.state && !this.state.gl.isContextLost()) return this.state;

		const canvas = new OffscreenCanvas(1, 1);
		const gl = canvas.getContext("webgl2", {
			alpha: true,
			antialias: false,
			preserveDrawingBuffer: true,
		});
		if (!gl) throw new Error("WebGL2 is not available");
		const buffer = gl.createBuffer();
		gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
		gl.bufferData(
			gl.ARRAY_BUFFER,
			new Float32Array([-1, -1, 3, -1, -1, 3]),
			gl.STATIC_DRAW,
		);
		gl.enableVertexAttribArray(0);
		gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

		gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
		for (const [unit, atlas] of [
			[gl.TEXTURE1, drawSpriteAtlas()],
			[gl.TEXTURE2, drawLetterAtlas()],
		] as const) {
			gl.activeTexture(unit);
			createMipmappedTexture({ gl });
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas);
			gl.generateMipmap(gl.TEXTURE_2D);
		}
		gl.activeTexture(gl.TEXTURE0);

		this.state = {
			canvas,
			gl,
			image: createMipmappedTexture({ gl }),
			programs: new Map(),
		};
		return this.state;
	}

	private getProgram({
		state: { gl, programs },
		type,
		hasAlpha,
	}: {
		state: GlState;
		type: string;
		hasAlpha: boolean;
	}): CompiledLook {
		const key = `${type}:${hasAlpha}`;
		const cached = programs.get(key);
		if (cached) return cached;

		const program = compileProgram({
			gl,
			name: type,
			vertex: VERTEX_SHADER,
			fragment: buildLookShader({ shader: getShader({ type }), hasAlpha }),
		});
		gl.useProgram(program);
		gl.uniform1i(gl.getUniformLocation(program, "u_image"), 0);
		gl.uniform1i(gl.getUniformLocation(program, "u_sprites"), 1);
		gl.uniform1i(gl.getUniformLocation(program, "u_letters"), 2);
		const compiled = {
			program,
			uniforms: Object.fromEntries(
				UNIFORM_NAMES.map((name) => [name, gl.getUniformLocation(program, name)]),
			) as CompiledLook["uniforms"],
		};
		programs.set(key, compiled);
		return compiled;
	}
}

function createMipmappedTexture({
	gl,
}: {
	gl: WebGL2RenderingContext;
}): WebGLTexture {
	const texture = createTexture({ gl });
	gl.texParameteri(
		gl.TEXTURE_2D,
		gl.TEXTURE_MIN_FILTER,
		gl.LINEAR_MIPMAP_LINEAR,
	);
	return texture;
}

export const lookEffectRenderer = new LookEffectRenderer();

let hasWarnedAboutLooks = false;

/** Runs effects one after the other. Skips the ones that can't be drawn. */
export function applyLooks({
	source,
	looks,
	hasAlpha,
	width,
	height,
}: {
	source: CanvasImageSource;
	looks: ActiveLook[];
	hasAlpha: boolean;
	width: number;
	height: number;
}): CanvasImageSource {
	let picture: TexImageSource;
	if (source instanceof SVGImageElement || source instanceof HTMLImageElement) {
		// Photos can be larger than the GPU takes, and drawings have no pixels.
		const { canvas, context } = createCanvasSurface({ width, height });
		context.drawImage(source, 0, 0, width, height);
		picture = canvas;
	} else {
		picture = source;
	}
	for (const look of looks) {
		try {
			picture = lookEffectRenderer.render({
				source: picture,
				look,
				hasAlpha,
				width,
				height,
			});
		} catch (error) {
			if (!hasWarnedAboutLooks) {
				hasWarnedAboutLooks = true;
				console.warn("Effect could not be rendered:", error);
			}
		}
	}
	return picture;
}

/** Changes whenever the looks would draw something else. */
export function getLooksKey({ looks }: { looks: ActiveLook[] }): string {
	return JSON.stringify(
		looks.map(({ type, params, time, left }) => {
			const { renderer } = effectsRegistry.get(type);
			const isAnimated = "isAnimated" in renderer && renderer.isAnimated;
			return isAnimated ? [type, params, time, left] : [type, params];
		}),
	);
}
