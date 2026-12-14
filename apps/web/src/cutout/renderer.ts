import { createCanvasSurface } from "@/services/renderer/canvas-utils";
import { compileProgram, createTexture } from "@/transitions/renderer";
import { VERTEX_SHADER } from "@/transitions/shaders/prelude";
import { getOutlineNumber } from "./outlines";
import { hexToRgb, startsEmpty } from "./settings";
import {
	BLUR_SHADER,
	CUT_SHADER,
	MATTE_SHADER,
	OUTLINE_SHADER,
	SEED_SHADER,
	SPREAD_SHADER,
} from "./shaders";
import type { BrushStroke, Cutout, CutoutOutline } from "./types";

const PROGRAMS = {
	matte: MATTE_SHADER,
	blur: BLUR_SHADER,
	cut: CUT_SHADER,
	seed: SEED_SHADER,
	spread: SPREAD_SHADER,
	outline: OUTLINE_SHADER,
};
type ProgramName = keyof typeof PROGRAMS;

/** The search for the nearest edge doesn't have to be as fine as the picture. */
const MAX_SEED_SIZE = 1600;
/** Parts of the shorter side of the picture. */
const MAX_EDGE = 0.02;
const MAX_OUTLINE = 0.05;
const MAX_BRUSH_SIZE = 1024;

interface Target {
	texture: WebGLTexture;
	frame: WebGLFramebuffer;
}

interface GlState {
	canvas: OffscreenCanvas;
	gl: WebGL2RenderingContext;
	programs: Map<ProgramName, WebGLProgram>;
	image: WebGLTexture;
	matte: WebGLTexture;
	brush: WebGLTexture;
	/** Passes read from one and write to the other. */
	masks: [Target, Target];
	seeds: [Target, Target];
	/** What `brush` holds. */
	strokes: BrushStroke[] | null;
	brushRatio: number;
}

type Uniform = number | boolean | number[] | { texture: WebGLTexture };

/** Draws strokes one over the other: white keeps, black takes away. */
export function drawStrokes({
	context,
	strokes,
	width,
	height,
}: {
	context: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
	strokes: BrushStroke[];
	width: number;
	height: number;
}): void {
	const unit = Math.min(width, height);
	context.lineCap = "round";
	context.lineJoin = "round";
	for (const { mode, size, softness, points } of strokes) {
		const soft = softness * size * unit * 0.35;
		context.filter = soft > 0.3 ? `blur(${soft.toFixed(2)}px)` : "none";
		context.strokeStyle = mode === "keep" ? "#fff" : "#000";
		context.lineWidth = Math.max(1, size * unit - soft);
		context.beginPath();
		for (let i = 0; i + 1 < points.length; i += 2) {
			const [x, y] = [points[i] * width, points[i + 1] * height];
			if (i === 0) context.moveTo(x, y);
			context.lineTo(x, y);
		}
		context.stroke();
	}
	context.filter = "none";
}

/**
 * Cuts pictures out. Like the grades and effects, it runs next to the wgpu
 * compositor, so it works with the published `opencut-wasm` package.
 */
export class CutoutRenderer {
	private state: GlState | null = null;

	/** The returned canvas is reused by the next call: copy it in the same task. */
	cut({
		source,
		matte,
		cutout,
		width,
		height,
	}: {
		source: CanvasImageSource;
		/** Only there if the cutout has one and it could be read. */
		matte: CanvasImageSource | null;
		cutout: Cutout;
		width: number;
		height: number;
	}): OffscreenCanvas {
		const state = this.ensureState();
		const { gl, image, masks } = state;
		const { key, grow = 0, feather = 0 } = cutout;
		upload({ gl, texture: image, source, width, height });
		gl.generateMipmap(gl.TEXTURE_2D);
		if (matte) upload({ gl, texture: state.matte, source: matte });
		this.paint({ state, cutout, ratio: width / height });

		const keyUniforms = {
			u_hasKey: key !== undefined,
			u_key: hexToRgb(key?.color ?? "#000000"),
			u_keyAmounts: [key?.strength ?? 0, key?.softness ?? 0, key?.spill ?? 0],
		};
		for (const { texture } of masks)
			resizeTexture({ gl, texture, width, height });
		this.run({
			state,
			name: "matte",
			to: masks[0],
			width,
			height,
			uniforms: {
				u_image: { texture: image },
				u_matte: { texture: state.matte },
				u_hasMatte: matte !== null,
				u_isEmpty: startsEmpty(cutout),
				...keyUniforms,
			},
		});
		const isBlurred = grow !== 0 || feather !== 0;
		if (isBlurred) {
			const reach =
				Math.min(width, height) *
				MAX_EDGE *
				Math.max(Math.abs(grow), feather, 0.15);
			for (const [from, to, step] of [
				[0, 1, [reach / width, 0]],
				[1, 0, [0, reach / height]],
			] as const) {
				this.run({
					state,
					name: "blur",
					to: masks[to],
					width,
					height,
					uniforms: {
						u_matte: { texture: masks[from].texture },
						u_step: [...step],
					},
				});
			}
		}
		return this.run({
			state,
			name: "cut",
			to: null,
			width,
			height,
			uniforms: {
				u_image: { texture: image },
				u_matte: { texture: masks[0].texture },
				u_brush: { texture: state.brush },
				u_isInverted: cutout.isInverted === true,
				u_isBlurred: isBlurred,
				u_grow: grow,
				u_feather: feather,
				...keyUniforms,
			},
		});
	}

	/** Draws around what can be seen of a picture. The same goes for its canvas. */
	outline({
		source,
		outline,
		width,
		height,
	}: {
		source: CanvasImageSource;
		outline: CutoutOutline;
		width: number;
		height: number;
	}): OffscreenCanvas {
		const state = this.ensureState();
		const { gl, image, seeds } = state;
		upload({ gl, texture: image, source, width, height });
		gl.generateMipmap(gl.TEXTURE_2D);

		const scale = Math.min(1, MAX_SEED_SIZE / Math.max(width, height));
		const seedWidth = Math.max(1, Math.round(width * scale));
		const seedHeight = Math.max(1, Math.round(height * scale));
		for (const { texture } of seeds) {
			resizeTexture({ gl, texture, width: seedWidth, height: seedHeight });
		}
		const size = { width: seedWidth, height: seedHeight };
		this.run({
			state,
			name: "seed",
			to: seeds[0],
			...size,
			uniforms: { u_image: { texture: image } },
		});
		const unit = Math.min(width, height) * MAX_OUTLINE;
		const lineWidth = Math.max(1, outline.width * unit);
		const distance = outline.distance * unit;
		// The furthest anything is drawn, with room for glows.
		const furthest = (distance + lineWidth * 4 + 8) * scale;
		let from = 0;
		for (
			let jump = 2 ** Math.ceil(Math.log2(Math.max(2, furthest)));
			jump >= 1;
			jump /= 2
		) {
			this.run({
				state,
				name: "spread",
				to: seeds[1 - from],
				...size,
				uniforms: { u_seeds: { texture: seeds[from].texture }, u_jump: jump },
			});
			from = 1 - from;
		}
		return this.run({
			state,
			name: "outline",
			to: null,
			width,
			height,
			uniforms: {
				u_image: { texture: image },
				u_seeds: { texture: seeds[from].texture },
				u_style: getOutlineNumber(outline.style),
				u_color: hexToRgb(outline.color),
				u_width: lineWidth,
				u_distance: distance,
				u_opacity: outline.opacity,
			},
		});
	}

	private paint({
		state,
		cutout: { strokes = [] },
		ratio,
	}: {
		state: GlState;
		cutout: Cutout;
		ratio: number;
	}): void {
		if (state.strokes === strokes && state.brushRatio === ratio) return;
		if (strokes.length === 0 && state.strokes?.length === 0) return;
		const width = Math.max(1, Math.round(MAX_BRUSH_SIZE * Math.min(1, ratio)));
		const height = Math.max(1, Math.round(MAX_BRUSH_SIZE / Math.max(1, ratio)));
		const { canvas, context } = createCanvasSurface(
			strokes.length > 0 ? { width, height } : { width: 1, height: 1 },
		);
		drawStrokes({ context, strokes, width, height });
		upload({ gl: state.gl, texture: state.brush, source: canvas });
		state.strokes = strokes;
		state.brushRatio = ratio;
	}

	private run({
		state: { gl, canvas, programs },
		name,
		to,
		width,
		height,
		uniforms,
	}: {
		state: GlState;
		name: ProgramName;
		/** Null for the canvas. */
		to: Target | null;
		width: number;
		height: number;
		uniforms: Record<string, Uniform>;
	}): OffscreenCanvas {
		let program = programs.get(name);
		if (!program) {
			program = compileProgram({
				gl,
				name: `cutout ${name}`,
				vertex: VERTEX_SHADER,
				fragment: PROGRAMS[name],
			});
			programs.set(name, program);
		}
		if (!to && (canvas.width !== width || canvas.height !== height)) {
			canvas.width = width;
			canvas.height = height;
		}
		gl.bindFramebuffer(gl.FRAMEBUFFER, to?.frame ?? null);
		gl.viewport(0, 0, width, height);
		gl.useProgram(program);
		const all: Record<string, Uniform> = {
			...uniforms,
			u_size: [width, height],
		};
		let unit = 0;
		for (const [uniform, value] of Object.entries(all)) {
			const location = gl.getUniformLocation(program, uniform);
			if (!location) continue;
			if (Array.isArray(value)) {
				if (value.length === 2) gl.uniform2fv(location, value);
				else gl.uniform3fv(location, value);
			} else if (typeof value === "object") {
				gl.activeTexture(gl.TEXTURE0 + unit);
				gl.bindTexture(gl.TEXTURE_2D, value.texture);
				gl.uniform1i(location, unit);
				unit += 1;
			} else if (typeof value === "boolean" || uniform === "u_style") {
				gl.uniform1i(location, Number(value));
			} else {
				gl.uniform1f(location, value);
			}
		}
		gl.drawArrays(gl.TRIANGLES, 0, 3);
		gl.activeTexture(gl.TEXTURE0);
		gl.bindFramebuffer(gl.FRAMEBUFFER, null);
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
		gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
		gl.bufferData(
			gl.ARRAY_BUFFER,
			new Float32Array([-1, -1, 3, -1, -1, 3]),
			gl.STATIC_DRAW,
		);
		gl.enableVertexAttribArray(0);
		gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

		const image = createTexture({ gl });
		gl.texParameteri(
			gl.TEXTURE_2D,
			gl.TEXTURE_MIN_FILTER,
			gl.LINEAR_MIPMAP_LINEAR,
		);
		const createTarget = ({ isExact }: { isExact: boolean }): Target => {
			const texture = createTexture({ gl });
			resizeTexture({ gl, texture, width: 1, height: 1 });
			if (isExact) {
				gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
				gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
			}
			const frame = gl.createFramebuffer();
			gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
			gl.framebufferTexture2D(
				gl.FRAMEBUFFER,
				gl.COLOR_ATTACHMENT0,
				gl.TEXTURE_2D,
				texture,
				0,
			);
			gl.bindFramebuffer(gl.FRAMEBUFFER, null);
			return { texture, frame };
		};
		this.state = {
			canvas,
			gl,
			programs: new Map(),
			image,
			matte: createTexture({ gl }),
			brush: createTexture({ gl }),
			masks: [
				createTarget({ isExact: false }),
				createTarget({ isExact: false }),
			],
			// Places can't be mixed: halfway between two is neither.
			seeds: [createTarget({ isExact: true }), createTarget({ isExact: true })],
			strokes: null,
			brushRatio: 0,
		};
		return this.state;
	}
}

function upload({
	gl,
	texture,
	source,
	width,
	height,
}: {
	gl: WebGL2RenderingContext;
	texture: WebGLTexture;
	source: CanvasImageSource;
	/** The most that is needed of a photo. */
	width?: number;
	height?: number;
}): void {
	let picture = source;
	if (
		width &&
		height &&
		(source instanceof HTMLImageElement || source instanceof SVGImageElement)
	) {
		// Photos can be larger than the GPU takes, and drawings have no pixels.
		const { canvas, context } = createCanvasSurface({ width, height });
		context.drawImage(source, 0, 0, width, height);
		picture = canvas;
	}
	gl.activeTexture(gl.TEXTURE0);
	gl.bindTexture(gl.TEXTURE_2D, texture);
	gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
	gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
	gl.texImage2D(
		gl.TEXTURE_2D,
		0,
		gl.RGBA,
		gl.RGBA,
		gl.UNSIGNED_BYTE,
		picture as TexImageSource,
	);
}

function resizeTexture({
	gl,
	texture,
	width,
	height,
}: {
	gl: WebGL2RenderingContext;
	texture: WebGLTexture;
	width: number;
	height: number;
}): void {
	gl.activeTexture(gl.TEXTURE0);
	gl.bindTexture(gl.TEXTURE_2D, texture);
	gl.texImage2D(
		gl.TEXTURE_2D,
		0,
		gl.RGBA,
		width,
		height,
		0,
		gl.RGBA,
		gl.UNSIGNED_BYTE,
		null,
	);
}

export const cutoutRenderer = new CutoutRenderer();

const keys = new WeakMap<Cutout, string>();
let keyCount = 0;

/** Tells cutouts apart, to know which pictures have to be drawn again. */
export function getCutoutKey(cutout: Cutout): string {
	let key = keys.get(cutout);
	if (key === undefined) {
		keyCount += 1;
		key = `cutout:${keyCount}`;
		keys.set(cutout, key);
	}
	return key;
}
