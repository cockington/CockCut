import { getTransitionDefinition } from "./definitions";
import {
	FRAGMENT_MAIN,
	FRAGMENT_PRELUDE,
	VERTEX_SHADER,
} from "./shaders/prelude";
import { FRAGMENT_TOOLKIT } from "./shaders/toolkit";

type Side = "from" | "to";

interface CompiledShader {
	program: WebGLProgram;
	progress: WebGLUniformLocation | null;
	resolution: WebGLUniformLocation | null;
}

interface GlState {
	canvas: OffscreenCanvas;
	gl: WebGL2RenderingContext;
	textures: Record<Side, WebGLTexture>;
	programs: Map<string, CompiledShader>;
}

/**
 * Blends two full frames with a shader. It sits next to the wgpu compositor
 * rather than inside it so that adding a look needs no Rust build and works with
 * the published `opencut-wasm` package.
 */
export class FrameBlender {
	private state: GlState | null = null;
	private readonly buildShader: (args: { key: string }) => string;
	private readonly hasAlpha: boolean;

	constructor({
		buildShader,
		hasAlpha = false,
	}: {
		/** The fragment shader for a key, asked for once per key. */
		buildShader: (args: { key: string }) => string;
		/** Whether the shader outputs transparency, as premultiplied alpha. */
		hasAlpha?: boolean;
	}) {
		this.buildShader = buildShader;
		this.hasAlpha = hasAlpha;
	}

	/** Copies `source` right away, so the caller may reuse its canvas. */
	setSource({ side, source }: { side: Side; source: TexImageSource }): void {
		const { gl, textures } = this.ensureState();
		gl.bindTexture(gl.TEXTURE_2D, textures[side]);
		gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
	}

	/** The returned canvas is reused by the next call: copy it in the same task. */
	render({
		key,
		progress,
		width,
		height,
	}: {
		key: string;
		progress: number;
		width: number;
		height: number;
	}): OffscreenCanvas {
		const state = this.ensureState();
		const { gl, canvas, textures } = state;
		const { program, ...uniforms } = this.getProgram({ state, key });

		if (canvas.width !== width || canvas.height !== height) {
			canvas.width = width;
			canvas.height = height;
		}
		gl.viewport(0, 0, width, height);
		gl.useProgram(program);
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_2D, textures.from);
		gl.activeTexture(gl.TEXTURE1);
		gl.bindTexture(gl.TEXTURE_2D, textures.to);
		gl.activeTexture(gl.TEXTURE0);
		gl.uniform1f(uniforms.progress, progress);
		gl.uniform2f(uniforms.resolution, width, height);
		gl.drawArrays(gl.TRIANGLES, 0, 3);
		return canvas;
	}

	private ensureState(): GlState {
		if (this.state && !this.state.gl.isContextLost()) return this.state;

		const canvas = new OffscreenCanvas(1, 1);
		const gl = canvas.getContext("webgl2", {
			alpha: this.hasAlpha,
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

		this.state = {
			canvas,
			gl,
			textures: { from: createTexture({ gl }), to: createTexture({ gl }) },
			programs: new Map(),
		};
		return this.state;
	}

	private getProgram({
		state: { gl, programs },
		key,
	}: {
		state: GlState;
		key: string;
	}): CompiledShader {
		const cached = programs.get(key);
		if (cached) return cached;

		const program = compileProgram({
			gl,
			name: key,
			vertex: VERTEX_SHADER,
			fragment: this.buildShader({ key }),
		});
		gl.useProgram(program);
		gl.uniform1i(gl.getUniformLocation(program, "u_from"), 0);
		gl.uniform1i(gl.getUniformLocation(program, "u_to"), 1);

		const compiled = {
			program,
			progress: gl.getUniformLocation(program, "u_progress"),
			resolution: gl.getUniformLocation(program, "u_resolution"),
		};
		programs.set(key, compiled);
		return compiled;
	}
}

export function compileProgram({
	gl,
	name,
	vertex,
	fragment,
}: {
	gl: WebGL2RenderingContext;
	name: string;
	vertex: string;
	fragment: string;
}): WebGLProgram {
	const program = gl.createProgram();
	gl.attachShader(
		program,
		compileShader({ gl, kind: gl.VERTEX_SHADER, source: vertex }),
	);
	gl.attachShader(
		program,
		compileShader({ gl, kind: gl.FRAGMENT_SHADER, source: fragment }),
	);
	gl.bindAttribLocation(program, 0, "a_position");
	gl.linkProgram(program);
	if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
		throw new Error(
			`Shader '${name}' failed to link: ${gl.getProgramInfoLog(program)}`,
		);
	}
	return program;
}

export function createTexture({
	gl,
}: {
	gl: WebGL2RenderingContext;
}): WebGLTexture {
	const texture = gl.createTexture();
	gl.bindTexture(gl.TEXTURE_2D, texture);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
	return texture;
}

function compileShader({
	gl,
	kind,
	source,
}: {
	gl: WebGL2RenderingContext;
	kind: number;
	source: string;
}): WebGLShader {
	const shader = gl.createShader(kind);
	if (!shader) throw new Error("Could not create a shader");
	gl.shaderSource(shader, source);
	gl.compileShader(shader);
	if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
		throw new Error(`Shader failed to compile: ${gl.getShaderInfoLog(shader)}`);
	}
	return shader;
}

function buildTransitionShader({ key }: { key: string }): string {
	const definition = getTransitionDefinition({ type: key });
	if (!definition) throw new Error(`Unknown transition '${key}'`);
	return (
		FRAGMENT_PRELUDE + FRAGMENT_TOOLKIT + definition.shader + FRAGMENT_MAIN
	);
}

export const createTransitionRenderer = () =>
	new FrameBlender({ buildShader: buildTransitionShader });

export const transitionRenderer = createTransitionRenderer();

/** Turns the same picture over black ("from") and over white ("to") into one with alpha. */
export const alphaMerger = new FrameBlender({
	hasAlpha: true,
	buildShader: () => `#version 300 es
precision highp float;
in vec2 v_uv;
out vec4 outColor;
uniform sampler2D u_from;
uniform sampler2D u_to;
void main() {
	vec3 dark = texture(u_from, v_uv).rgb;
	vec3 light = texture(u_to, v_uv).rgb;
	float alpha = 1.0 - clamp(dot(light - dark, vec3(1.0 / 3.0)), 0.0, 1.0);
	outColor = vec4(dark, max(alpha, max(dark.r, max(dark.g, dark.b))));
}`,
});
