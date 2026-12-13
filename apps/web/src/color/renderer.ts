import { compileProgram, createTexture } from "@/transitions/renderer";
import { VERTEX_SHADER } from "@/transitions/shaders/prelude";
import { getGradeDetails, type GradeDetails } from "./grade";
import { bakeLut, LUT_SIZE } from "./lut";
import { GRADE_SHADER } from "./shader";
import type { Grade } from "./types";

/** Enough for every grade on screen plus the last few steps of a slider. */
const MAX_TABLES = 24;
const MAX_OUTPUT_SIZE = 4096;

interface BakedGrade {
	table: WebGLTexture;
	details: GradeDetails;
}

interface GlState {
	canvas: OffscreenCanvas;
	gl: WebGL2RenderingContext;
	program: WebGLProgram;
	uniforms: Map<string, WebGLUniformLocation | null>;
	image: WebGLTexture;
	baked: Map<Grade, BakedGrade>;
}

/** Huge photos come out smaller, but still sharper than any screen or export. */
export function getGradedSize({
	width,
	height,
}: {
	width: number;
	height: number;
}): { width: number; height: number } {
	const scale = Math.min(1, MAX_OUTPUT_SIZE / Math.max(width, height));
	return {
		width: Math.max(1, Math.round(width * scale)),
		height: Math.max(1, Math.round(height * scale)),
	};
}

/**
 * Changes the colours of a picture. Like the transitions, it runs next to the
 * wgpu compositor, so it works with the published `opencut-wasm` package.
 */
export class GradeRenderer {
	private state: GlState | null = null;
	private readonly lutSize: number;

	constructor({ lutSize = LUT_SIZE }: { lutSize?: number } = {}) {
		this.lutSize = lutSize;
	}

	/** The returned canvas is reused by the next call: copy it in the same task. */
	render({
		source,
		grade,
		width,
		height,
		seed = 0,
	}: {
		source: TexImageSource;
		/** Baked once per object, so don't change it in place. */
		grade: Grade;
		width: number;
		height: number;
		/** Picks the pattern of the grain. */
		seed?: number;
	}): OffscreenCanvas {
		const state = this.ensureState();
		const { gl, canvas, program, uniforms, image } = state;
		const { table, details } = this.getBaked({ state, grade });

		if (canvas.width !== width || canvas.height !== height) {
			canvas.width = width;
			canvas.height = height;
		}
		gl.viewport(0, 0, width, height);
		gl.useProgram(program);
		gl.activeTexture(gl.TEXTURE1);
		gl.bindTexture(gl.TEXTURE_3D, table);
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_2D, image);
		gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
		gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
		gl.generateMipmap(gl.TEXTURE_2D);

		const set = (name: string, ...values: number[]) => {
			if (!uniforms.has(name)) {
				uniforms.set(name, gl.getUniformLocation(program, name));
			}
			const location = uniforms.get(name) ?? null;
			if (values.length === 1) gl.uniform1f(location, values[0]);
			else if (values.length === 2) gl.uniform2fv(location, values);
			else gl.uniform3fv(location, values);
		};
		const { light, ...amounts } = details;
		set("u_size", width, height);
		set("u_lutSize", this.lutSize);
		set("u_seed", seed);
		set("u_lightColor", ...light.color);
		set("u_light", light.x, light.y, light.size);
		for (const [name, amount] of Object.entries(amounts)) {
			set(`u_${name}`, amount);
		}
		gl.drawArrays(gl.TRIANGLES, 0, 3);
		return canvas;
	}

	private getBaked({
		state: { gl, baked },
		grade,
	}: {
		state: GlState;
		grade: Grade;
	}): BakedGrade {
		const cached = baked.get(grade);
		if (cached) {
			// Moves it to the end, away from the next one to go.
			baked.delete(grade);
			baked.set(grade, cached);
			return cached;
		}
		for (const [oldest, { table }] of baked) {
			if (baked.size < MAX_TABLES) break;
			gl.deleteTexture(table);
			baked.delete(oldest);
		}

		const table = gl.createTexture();
		const size = this.lutSize;
		gl.activeTexture(gl.TEXTURE1);
		gl.bindTexture(gl.TEXTURE_3D, table);
		gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
		gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
		gl.texImage3D(
			gl.TEXTURE_3D,
			0,
			gl.RGBA16F,
			size,
			size,
			size,
			0,
			gl.RGBA,
			gl.FLOAT,
			bakeLut({ grade, size }),
		);
		for (const parameter of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) {
			gl.texParameteri(gl.TEXTURE_3D, parameter, gl.LINEAR);
		}
		for (const parameter of [
			gl.TEXTURE_WRAP_S,
			gl.TEXTURE_WRAP_T,
			gl.TEXTURE_WRAP_R,
		]) {
			gl.texParameteri(gl.TEXTURE_3D, parameter, gl.CLAMP_TO_EDGE);
		}
		const entry = { table, details: getGradeDetails({ grade }) };
		baked.set(grade, entry);
		return entry;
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

		const program = compileProgram({
			gl,
			name: "color grade",
			vertex: VERTEX_SHADER,
			fragment: GRADE_SHADER,
		});
		gl.useProgram(program);
		gl.uniform1i(gl.getUniformLocation(program, "u_image"), 0);
		gl.uniform1i(gl.getUniformLocation(program, "u_lut"), 1);
		const image = createTexture({ gl });
		gl.texParameteri(
			gl.TEXTURE_2D,
			gl.TEXTURE_MIN_FILTER,
			gl.LINEAR_MIPMAP_LINEAR,
		);
		this.state = {
			canvas,
			gl,
			program,
			uniforms: new Map(),
			image,
			baked: new Map(),
		};
		return this.state;
	}
}

export const gradeRenderer = new GradeRenderer();

const gradeKeys = new WeakMap<Grade, string>();
let gradeCount = 0;

/** Tells graded pictures apart, to know which ones have to be drawn again. */
export function getGradeKey({
	grade,
	seed,
}: {
	grade: Grade;
	seed: number;
}): string {
	let key = gradeKeys.get(grade);
	if (key === undefined) {
		gradeCount += 1;
		key = `grade:${gradeCount}`;
		gradeKeys.set(grade, key);
	}
	return getGradeDetails({ grade }).grain > 0 ? `${key}:${seed}` : key;
}
