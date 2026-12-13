import type { FrameRate } from "opencut-wasm";
import type { AnyBaseNode } from "./nodes/base-node";
import { createCanvasSurface } from "./canvas-utils";
import {
	buildFrameDescriptor,
	fullCanvasTransform,
} from "./compositor/frame-descriptor";
import type {
	FrameDescriptor,
	FrameTransitionDescriptor,
} from "./compositor/types";
import { transitionRenderer } from "@/transitions/renderer";
import { wasmCompositor } from "./compositor/wasm-compositor";
import { resolveRenderTree } from "./resolve";
import {
	measureSpanAsync,
	measureSpanSync,
	onRenderPerfFrameComplete,
} from "@/diagnostics/render-perf";

const TRANSITION_TEXTURE_ID = "transition:output";
let transitionFrameCount = 0;
let hasWarnedAboutTransitions = false;

export type CanvasRendererParams = {
	width: number;
	height: number;
	fps: FrameRate;
};

export class CanvasRenderer {
	canvas: OffscreenCanvas;
	context: OffscreenCanvasRenderingContext2D;
	width: number;
	height: number;
	fps: FrameRate;

	constructor({ width, height, fps }: CanvasRendererParams) {
		this.width = width;
		this.height = height;
		this.fps = fps;

		const surface = createCanvasSurface({ width, height });
		this.canvas = surface.canvas;
		this.context = surface.context;
	}

	getOutputCanvas(): HTMLCanvasElement {
		wasmCompositor.ensureInitialized({
			width: this.width,
			height: this.height,
		});
		return wasmCompositor.getCanvas();
	}

	/** False once a resize, thumbnail, snapshot or export has replaced our picture. */
	isShowing(): boolean {
		return wasmCompositor.shownBy === this;
	}

	setSize({ width, height }: { width: number; height: number }) {
		this.width = width;
		this.height = height;

		const surface = createCanvasSurface({ width, height });
		this.canvas = surface.canvas;
		this.context = surface.context;
	}

	async render({ node, time }: { node: AnyBaseNode; time: number }) {
		await measureSpanAsync({
			name: "resolve",
			fn: () => resolveRenderTree({ node, renderer: this, time }),
		});
		const { frame, textures, transition } = await measureSpanAsync({
			name: "buildFrame",
			fn: () => buildFrameDescriptor({ node, renderer: this, time }),
		});
		wasmCompositor.ensureInitialized({
			width: this.width,
			height: this.height,
		});
		measureSpanSync({
			name: "syncTextures",
			fn: () =>
				wasmCompositor.syncTextures({
					textures,
					keepIds: transition ? [TRANSITION_TEXTURE_ID] : [],
				}),
		});
		const finalFrame = transition
			? measureSpanSync({
					name: "transition",
					fn: () => this.renderTransition({ frame, transition }),
				})
			: frame;
		measureSpanSync({
			name: "renderFrame",
			fn: () => wasmCompositor.render(finalFrame),
		});
		wasmCompositor.shownBy = this;
	}

	/**
	 * Runs without awaiting: both sides are drawn to the visible output canvas,
	 * and only the last draw of a task reaches the screen.
	 */
	private renderTransition({
		frame,
		transition,
	}: {
		frame: FrameDescriptor;
		transition: FrameTransitionDescriptor;
	}): FrameDescriptor {
		const { width, height } = this;
		const { type, progress, from, to } = transition;
		try {
			wasmCompositor.render(from);
			transitionRenderer.setSource({
				side: "from",
				source: wasmCompositor.getCanvas(),
			});
			wasmCompositor.render(to);
			transitionRenderer.setSource({
				side: "to",
				source: wasmCompositor.getCanvas(),
			});
			const output = transitionRenderer.render({
				type,
				progress,
				width,
				height,
			});
			transitionFrameCount += 1;
			wasmCompositor.syncTexture({
				kind: "rendered",
				id: TRANSITION_TEXTURE_ID,
				contentHash: `transition:${transitionFrameCount}`,
				width,
				height,
				draw: (ctx) => ctx.drawImage(output, 0, 0),
			});
		} catch (error) {
			// No WebGL2, or a project using a transition this build doesn't have:
			// fall back to a plain cut rather than losing the frame.
			if (!hasWarnedAboutTransitions) {
				hasWarnedAboutTransitions = true;
				console.warn("Transition could not be rendered:", error);
			}
			const { items } = progress < 0.5 ? from : to;
			return { ...frame, items: [...items, ...frame.items] };
		}
		return {
			...frame,
			items: [
				{
					type: "layer",
					textureId: TRANSITION_TEXTURE_ID,
					transform: fullCanvasTransform(this),
					opacity: 1,
					blendMode: "normal",
					effectPassGroups: [],
					mask: null,
				},
				...frame.items,
			],
		};
	}

	async renderToCanvas({
		node,
		time,
		targetCanvas,
	}: {
		node: AnyBaseNode;
		time: number;
		targetCanvas: HTMLCanvasElement;
	}) {
		await this.render({ node, time });

		const ctx = targetCanvas.getContext("2d");
		if (!ctx) {
			throw new Error("Failed to get target canvas context");
		}

		measureSpanSync({
			name: "drawImage",
			fn: () =>
				ctx.drawImage(
					wasmCompositor.getCanvas(),
					0,
					0,
					targetCanvas.width,
					targetCanvas.height,
				),
		});
		onRenderPerfFrameComplete();
	}
}
