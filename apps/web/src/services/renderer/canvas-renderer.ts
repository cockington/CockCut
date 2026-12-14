import type { FrameRate } from "opencut-wasm";
import type { AnyBaseNode } from "./nodes/base-node";
import { createCanvasSurface } from "./canvas-utils";
import {
	buildFrameDescriptor,
	fullCanvasTransform,
} from "./compositor/frame-descriptor";
import type {
	CompositorFrameDescriptor,
	CompositorItemDescriptor,
	FrameAnimationDescriptor,
	FrameDescriptor,
	FrameTransitionDescriptor,
} from "./compositor/types";
import {
	clipAnimationRenderer,
	getAnimationKey,
	getShaderProgress,
} from "@/clip-animations/renderer";
import { gradeRenderer } from "@/color/renderer";
import { lookEffectRenderer } from "@/effects/looks/renderer";
import { alphaMerger, transitionRenderer } from "@/transitions/renderer";
import { scaleSceneFrame } from "./compositor/scale-frame";
import { wasmCompositor } from "./compositor/wasm-compositor";
import { resolveRenderTree } from "./resolve";
import {
	measureSpanAsync,
	measureSpanSync,
	onRenderPerfFrameComplete,
} from "@/diagnostics/render-perf";

const TRANSITION_TEXTURE_ID = "transition:output";
let blendedFrameCount = 0;
let hasWarnedAboutTransitions = false;
let hasWarnedAboutAnimations = false;
let hasWarnedAboutLayers = false;

export type CanvasRendererParams = {
	width: number;
	height: number;
	fps: FrameRate;
	/** Left out: the same as the scene. */
	outputSize?: { width: number; height: number };
};

export class CanvasRenderer {
	canvas: OffscreenCanvas;
	context: OffscreenCanvasRenderingContext2D;
	/** The size the scene is laid out in. */
	width: number;
	height: number;
	/** The size it is drawn in. */
	outputWidth: number;
	outputHeight: number;
	fps: FrameRate;

	constructor({ width, height, fps, outputSize }: CanvasRendererParams) {
		this.width = width;
		this.height = height;
		this.outputWidth = outputSize?.width ?? width;
		this.outputHeight = outputSize?.height ?? height;
		this.fps = fps;

		const surface = createCanvasSurface({ width, height });
		this.canvas = surface.canvas;
		this.context = surface.context;
	}

	getOutputCanvas(): HTMLCanvasElement {
		wasmCompositor.ensureInitialized({
			width: this.outputWidth,
			height: this.outputHeight,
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
		this.outputWidth = width;
		this.outputHeight = height;

		const surface = createCanvasSurface({ width, height });
		this.canvas = surface.canvas;
		this.context = surface.context;
	}

	async render({ node, time }: { node: AnyBaseNode; time: number }) {
		await measureSpanAsync({
			name: "resolve",
			fn: () => resolveRenderTree({ node, renderer: this, time }),
		});
		const { frame, textures, transition, animations } = await measureSpanAsync({
			name: "buildFrame",
			fn: () => this.buildFrame({ node, time }),
		});
		wasmCompositor.ensureInitialized({
			width: this.outputWidth,
			height: this.outputHeight,
		});
		measureSpanSync({
			name: "syncTextures",
			fn: () =>
				wasmCompositor.syncTextures({
					textures,
					keepIds: [
						...animations.map(({ textureId }) => textureId),
						...(transition ? [TRANSITION_TEXTURE_ID] : []),
						...[frame, transition?.from, transition?.to].flatMap(
							(part) =>
								part?.items.flatMap((item) =>
									item.type === "sceneGrade" || item.type === "sceneLook"
										? [item.textureId]
										: [],
								) ?? [],
						),
					],
				}),
		});
		if (animations.length > 0) {
			measureSpanSync({
				name: "clipAnimations",
				fn: () =>
					this.renderAnimations({
						animations,
						frames: transition
							? [frame, transition.from, transition.to]
							: [frame],
					}),
			});
		}
		const finalFrame = transition
			? measureSpanSync({
					name: "transition",
					fn: () => this.renderTransition({ frame, transition }),
				})
			: frame;
		measureSpanSync({
			name: "renderFrame",
			fn: () => wasmCompositor.render(this.applyLayers(finalFrame)),
		});
		wasmCompositor.shownBy = this;
	}

	private async buildFrame({
		node,
		time,
	}: {
		node: AnyBaseNode;
		time: number;
	}) {
		const scene = await buildFrameDescriptor({ node, renderer: this, time });
		const { width, height, outputWidth, outputHeight } = this;
		if (outputWidth === width && outputHeight === height) return scene;
		return scaleSceneFrame({
			scene,
			scale: {
				x: outputWidth / width,
				y: outputHeight / height,
				width: outputWidth,
				height: outputHeight,
			},
		});
	}

	private syncBlendedTexture({
		id,
		output,
	}: {
		id: string;
		output: OffscreenCanvas;
	}) {
		blendedFrameCount += 1;
		wasmCompositor.syncTexture({
			kind: "rendered",
			id,
			contentHash: `blended:${blendedFrameCount}`,
			width: this.outputWidth,
			height: this.outputHeight,
			draw: (ctx) => ctx.drawImage(output, 0, 0),
		});
	}

	/**
	 * Adjustment and effect layers: whatever is below one is drawn, changed and
	 * put back as a single picture.
	 */
	private applyLayers(frame: FrameDescriptor): CompositorFrameDescriptor {
		const { outputWidth: width, outputHeight: height } = this;
		let items: CompositorItemDescriptor[] = [];
		for (const item of frame.items) {
			if (item.type !== "sceneGrade" && item.type !== "sceneLook") {
				items.push(item);
				continue;
			}
			const { textureId } = item;
			try {
				wasmCompositor.render({ ...frame, items });
				const picture = { source: wasmCompositor.getCanvas(), width, height };
				const output =
					item.type === "sceneGrade"
						? gradeRenderer.render({
								...picture,
								grade: item.grade,
								seed: item.seed,
							})
						: lookEffectRenderer.render({
								...picture,
								look: item.look,
								hasAlpha: frame.clear.color[3] === 0,
							});
				this.syncBlendedTexture({ id: textureId, output });
				items = [
					{
						type: "layer",
						textureId,
						transform: fullCanvasTransform({ width, height }),
						opacity: 1,
						blendMode: "normal",
						effectPassGroups: [],
						mask: null,
					},
				];
			} catch (error) {
				// Same as for transitions: show the picture as it was.
				if (!hasWarnedAboutLayers) {
					hasWarnedAboutLayers = true;
					console.warn("Layer could not be rendered:", error);
				}
			}
		}
		return { ...frame, items };
	}

	/**
	 * Fills the textures of animated clips. The compositor only makes opaque
	 * frames, so each clip is drawn over black and over white, which tells the
	 * shader how transparent it is.
	 */
	private renderAnimations({
		animations,
		frames,
	}: {
		animations: FrameAnimationDescriptor[];
		frames: FrameDescriptor[];
	}): void {
		const { outputWidth: width, outputHeight: height } = this;
		for (const { side, type, progress, textureId, items } of animations) {
			try {
				const alone = items.map((item) =>
					item.type === "layer"
						? { ...item, blendMode: "normal" as const }
						: item,
				);
				for (const [target, shade] of [
					["from", 0],
					["to", 1],
				] as const) {
					wasmCompositor.render({
						width,
						height,
						clear: { color: [shade, shade, shade, 1] },
						items: alone,
					});
					clipAnimationRenderer.setSource({
						side: target,
						source: wasmCompositor.getCanvas(),
					});
				}
				const key = getAnimationKey({ side, type });
				const output = clipAnimationRenderer.render({
					key,
					progress: getShaderProgress({ key, progress }),
					width,
					height,
				});
				this.syncBlendedTexture({ id: textureId, output });
			} catch (error) {
				// Same as for transitions: show the clip without its animation.
				if (!hasWarnedAboutAnimations) {
					hasWarnedAboutAnimations = true;
					console.warn("Clip animation could not be rendered:", error);
				}
				for (const frame of frames) {
					frame.items = frame.items.flatMap((item) =>
						item.type === "layer" && item.textureId === textureId
							? items
							: [item],
					);
				}
			}
		}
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
		const { outputWidth: width, outputHeight: height } = this;
		const { type, progress, from, to } = transition;
		try {
			const blendOver = ({ shade }: { shade: number }) => {
				for (const [side, part] of [
					["from", from],
					["to", to],
				] as const) {
					wasmCompositor.render(
						this.applyLayers({
							...part,
							clear: { color: [shade, shade, shade, 1] },
						}),
					);
					transitionRenderer.setSource({
						side,
						source: wasmCompositor.getCanvas(),
					});
				}
				return transitionRenderer.render({
					key: type,
					progress,
					width,
					height,
				});
			};
			const isTransparent = frame.clear.color[3] === 0;
			let output = blendOver({ shade: 0 });
			if (isTransparent) {
				// Transitions only know opaque pictures. Like for animations, the
				// difference between black and white behind them gives the alpha.
				alphaMerger.setSource({ side: "from", source: output });
				alphaMerger.setSource({
					side: "to",
					source: blendOver({ shade: 1 }),
				});
				output = alphaMerger.render({
					key: "merge",
					progress: 0,
					width,
					height,
				});
			}
			this.syncBlendedTexture({ id: TRANSITION_TEXTURE_ID, output });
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
					transform: fullCanvasTransform({ width, height }),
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
