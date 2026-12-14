import type { SlowMotionSmoothing } from "@/timeline";
import { compileProgram, createTexture } from "@/transitions/renderer";
import { VERTEX_SHADER } from "@/transitions/shaders/prelude";
import {
	BRIGHTNESS_SHADER,
	COPY_SHADER,
	MOTION_SHADER,
	PICTURE_SHADER,
	REMAINDER_SHADER,
} from "./shaders";

/** Motion is looked for in a small copy; the picture itself stays full size. */
const MOTION_SIZE = 384;
const LEVELS = 6;
/** Halves evenly down to the smallest level. */
const SIZE_STEP = 2 ** (LEVELS - 1);
const STEPS_PER_LEVEL = 14;

interface Level {
	width: number;
	height: number;
	targets: [WebGLTexture, WebGLTexture];
}

interface MotionState {
	brightness: WebGLTexture;
	remainder: WebGLTexture;
	levels: Level[];
}

interface GlState {
	canvas: OffscreenCanvas;
	gl: WebGL2RenderingContext;
	framebuffer: WebGLFramebuffer;
	programs: Map<string, WebGLProgram>;
	from: WebGLTexture;
	to: WebGLTexture;
	canDrawFloats: boolean;
	motion: MotionState | null;
	/** Which two pictures are on the card, and whether their motion is known. */
	pair: string | null;
	motionPair: string | null;
}

export interface FramePair {
	/** Two pictures with the same key are the same two pictures. */
	key: string;
	from: CanvasImageSource & TexImageSource;
	to: CanvasImageSource & TexImageSource;
	width: number;
	height: number;
}

function getMotionSize({ width, height }: { width: number; height: number }) {
	const scale = Math.min(1, MOTION_SIZE / Math.max(width, height));
	const fit = (side: number) =>
		Math.max(1, Math.round((side * scale) / SIZE_STEP)) * SIZE_STEP;
	return { width: fit(width), height: fit(height) };
}

/** Makes the pictures between two frames, for slow motion. */
export class FrameInterpolator {
	private state: GlState | null = null;

	/** The returned canvas is reused by the next call: copy it in the same task. */
	render({
		pair,
		share,
		smoothing,
	}: {
		pair: FramePair;
		/** From 0, the first picture, to 1, the second. */
		share: number;
		smoothing: SlowMotionSmoothing;
	}): OffscreenCanvas {
		const state = this.ensureState();
		const { gl, canvas } = state;
		const { width, height } = pair;
		if (canvas.width !== width || canvas.height !== height) {
			canvas.width = width;
			canvas.height = height;
		}
		if (state.pair !== pair.key) {
			this.upload({ state, pair });
		}
		const moves = smoothing === "flow" && state.canDrawFloats;
		if (moves && state.motionPair !== pair.key) {
			this.findMotion({ state, pair });
		}

		gl.bindFramebuffer(gl.FRAMEBUFFER, null);
		gl.viewport(0, 0, width, height);
		const program = this.use({
			state,
			name: "picture",
			shader: PICTURE_SHADER,
			textures: {
				u_from: state.from,
				u_to: state.to,
				...(moves &&
					state.motion && {
						u_motion: state.motion.levels[0].targets[0],
						u_remainder: state.motion.remainder,
					}),
			},
		});
		gl.uniform1f(gl.getUniformLocation(program, "u_share"), share);
		gl.uniform1f(gl.getUniformLocation(program, "u_moves"), moves ? 1 : 0);
		gl.drawArrays(gl.TRIANGLES, 0, 3);
		return canvas;
	}

	private upload({ state, pair }: { state: GlState; pair: FramePair }) {
		const { gl } = state;
		gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
		gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
		gl.activeTexture(gl.TEXTURE0);
		for (const side of ["from", "to"] as const) {
			gl.bindTexture(gl.TEXTURE_2D, state[side]);
			gl.texImage2D(
				gl.TEXTURE_2D,
				0,
				gl.RGBA,
				gl.RGBA,
				gl.UNSIGNED_BYTE,
				pair[side],
			);
			gl.generateMipmap(gl.TEXTURE_2D);
		}
		state.pair = pair.key;
	}

	private findMotion({ state, pair }: { state: GlState; pair: FramePair }) {
		const { gl } = state;
		const { brightness, remainder, levels } = this.ensureMotion({
			state,
			pair,
		});
		const size = levels[0];

		const program = this.use({
			state,
			name: "brightness",
			shader: BRIGHTNESS_SHADER,
			textures: { u_from: state.from, u_to: state.to },
		});
		gl.uniform1f(
			gl.getUniformLocation(program, "u_lod"),
			Math.max(0, Math.log2(pair.width / size.width)),
		);
		this.drawInto({ state, target: brightness, size });
		gl.bindTexture(gl.TEXTURE_2D, brightness);
		gl.generateMipmap(gl.TEXTURE_2D);

		for (let index = levels.length - 1; index >= 0; index--) {
			const level = levels[index];
			if (index === levels.length - 1) {
				gl.bindFramebuffer(gl.FRAMEBUFFER, state.framebuffer);
				this.attach({ state, target: level.targets[0] });
				gl.clearColor(0, 0, 0, 0);
				gl.clear(gl.COLOR_BUFFER_BIT);
			} else {
				this.use({
					state,
					name: "copy",
					shader: COPY_SHADER,
					textures: { u_motion: levels[index + 1].targets[0] },
				});
				this.drawInto({ state, target: level.targets[0], size: level });
			}
			// Even, so the result ends up where it began.
			for (let step = 0; step < STEPS_PER_LEVEL; step++) {
				const motion = this.use({
					state,
					name: "motion",
					shader: MOTION_SHADER,
					textures: {
						u_brightness: brightness,
						u_motion: level.targets[step % 2],
					},
				});
				gl.uniform2f(
					gl.getUniformLocation(motion, "u_size"),
					level.width,
					level.height,
				);
				gl.uniform1f(gl.getUniformLocation(motion, "u_lod"), index);
				this.drawInto({
					state,
					target: level.targets[(step + 1) % 2],
					size: level,
				});
			}
		}

		this.use({
			state,
			name: "remainder",
			shader: REMAINDER_SHADER,
			textures: { u_brightness: brightness, u_motion: levels[0].targets[0] },
		});
		this.drawInto({ state, target: remainder, size });
		gl.bindTexture(gl.TEXTURE_2D, remainder);
		gl.generateMipmap(gl.TEXTURE_2D);
		state.motionPair = pair.key;
	}

	private ensureMotion({
		state,
		pair,
	}: {
		state: GlState;
		pair: FramePair;
	}): MotionState {
		const { gl } = state;
		const { width, height } = getMotionSize(pair);
		const known = state.motion;
		if (known?.levels[0].width === width && known.levels[0].height === height) {
			return known;
		}
		if (known) {
			for (const texture of [
				known.brightness,
				known.remainder,
				...known.levels.flatMap((level) => level.targets),
			]) {
				gl.deleteTexture(texture);
			}
		}
		const create = (level: { width: number; height: number }, mips = false) => {
			const texture = createTexture({ gl });
			const count = mips
				? Math.floor(Math.log2(Math.max(level.width, level.height))) + 1
				: 1;
			gl.texStorage2D(
				gl.TEXTURE_2D,
				count,
				gl.RGBA16F,
				level.width,
				level.height,
			);
			if (mips) {
				gl.texParameteri(
					gl.TEXTURE_2D,
					gl.TEXTURE_MIN_FILTER,
					gl.LINEAR_MIPMAP_LINEAR,
				);
			}
			return texture;
		};
		gl.activeTexture(gl.TEXTURE0);
		state.motion = {
			brightness: create({ width, height }, true),
			remainder: create({ width, height }, true),
			levels: Array.from({ length: LEVELS }, (_, index) => {
				const level = { width: width >> index, height: height >> index };
				return { ...level, targets: [create(level), create(level)] };
			}),
		};
		return state.motion;
	}

	private attach({ state, target }: { state: GlState; target: WebGLTexture }) {
		const { gl } = state;
		gl.framebufferTexture2D(
			gl.FRAMEBUFFER,
			gl.COLOR_ATTACHMENT0,
			gl.TEXTURE_2D,
			target,
			0,
		);
	}

	private drawInto({
		state,
		target,
		size,
	}: {
		state: GlState;
		target: WebGLTexture;
		size: { width: number; height: number };
	}) {
		const { gl } = state;
		gl.bindFramebuffer(gl.FRAMEBUFFER, state.framebuffer);
		this.attach({ state, target });
		gl.viewport(0, 0, size.width, size.height);
		gl.drawArrays(gl.TRIANGLES, 0, 3);
	}

	private use({
		state: { gl, programs },
		name,
		shader,
		textures,
	}: {
		state: GlState;
		name: string;
		shader: string;
		textures: Record<string, WebGLTexture>;
	}): WebGLProgram {
		let program = programs.get(name);
		if (!program) {
			program = compileProgram({
				gl,
				name: `frame interpolation ${name}`,
				vertex: VERTEX_SHADER,
				fragment: shader,
			});
			programs.set(name, program);
		}
		gl.useProgram(program);
		for (const [unit, [uniform, texture]] of Object.entries(
			textures,
		).entries()) {
			gl.activeTexture(gl.TEXTURE0 + unit);
			gl.bindTexture(gl.TEXTURE_2D, texture);
			gl.uniform1i(gl.getUniformLocation(program, uniform), unit);
		}
		gl.activeTexture(gl.TEXTURE0);
		return program;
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

		const createPicture = () => {
			const texture = createTexture({ gl });
			gl.texParameteri(
				gl.TEXTURE_2D,
				gl.TEXTURE_MIN_FILTER,
				gl.LINEAR_MIPMAP_LINEAR,
			);
			return texture;
		};
		this.state = {
			canvas,
			gl,
			framebuffer: gl.createFramebuffer(),
			programs: new Map(),
			from: createPicture(),
			to: createPicture(),
			canDrawFloats: gl.getExtension("EXT_color_buffer_float") !== null,
			motion: null,
			pair: null,
			motionPair: null,
		};
		return this.state;
	}
}
