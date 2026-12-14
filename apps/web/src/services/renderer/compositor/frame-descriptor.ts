import { drawCssBackground } from "@/gradients";
import { hasGrade } from "@/color/grade";
import { getGradedSize, getGradeKey, gradeRenderer } from "@/color/renderer";
import type { Grade } from "@/color/types";
import { cutoutRenderer, getCutoutKey } from "@/cutout/renderer";
import { applyLooks, getLooksKey } from "@/effects/looks/renderer";
import { getMaskDefinition } from "@/masks";
import { incrementCounter } from "@/diagnostics/render-perf";
import type { AnyBaseNode } from "../nodes/base-node";
import type { CanvasRenderer } from "../canvas-renderer";
import { createCanvasSurface } from "../canvas-utils";
import { BlurBackgroundNode } from "../nodes/blur-background-node";
import { ColorNode } from "../nodes/color-node";
import { EffectLayerNode } from "../nodes/effect-layer-node";
import {
	GraphicNode,
	type ResolvedGraphicNodeState,
} from "../nodes/graphic-node";
import { ImageNode } from "../nodes/image-node";
import { RootNode, type SceneTransition } from "../nodes/root-node";
import { StickerNode } from "../nodes/sticker-node";
import { getTextAnimationDefinition } from "@/text-styles/animations";
import { renderTextToContext, TextNode } from "../nodes/text-node";
import { VideoNode } from "../nodes/video-node";
import type { ResolvedVisualSourceNodeState } from "../nodes/visual-node";
import type {
	CompositorItemDescriptor,
	FrameAnimationDescriptor,
	FrameDescriptor,
	FrameItemDescriptor,
	FrameTransitionDescriptor,
	LayerMaskDescriptor,
	QuadTransformDescriptor,
	TextureCanvasDrawFn,
	TextureUploadDescriptor,
} from "./types";
import { DEFAULT_GRAPHIC_SOURCE_SIZE } from "@/graphics";
import { TICKS_PER_SECOND } from "@/wasm";

/** The GPU may not take more. */
const MAX_LOOK_SIZE = 4096;
/** How often the grain of a graded picture changes. */
const GRAIN_FPS = 24;
let hasWarnedAboutGrades = false;
let hasWarnedAboutCutouts = false;

export async function buildFrameDescriptor({
	node,
	renderer,
	time,
}: {
	node: AnyBaseNode;
	renderer: CanvasRenderer;
	time: number;
}): Promise<{
	frame: FrameDescriptor;
	textures: TextureUploadDescriptor[];
	transition: FrameTransitionDescriptor | null;
	animations: FrameAnimationDescriptor[];
}> {
	const [activeTransition, ...otherTransitions] =
		node instanceof RootNode ? node.getTransitionsAt({ time }) : [];
	if (node instanceof RootNode && activeTransition) {
		return buildTransitionFrameDescriptor({
			node,
			renderer,
			time,
			transition: activeTransition,
			otherTransitions,
		});
	}

	const items: FrameItemDescriptor[] = [];
	const textures = new Map<string, TextureUploadDescriptor>();
	const animations: FrameAnimationDescriptor[] = [];

	await collectNode({
		node,
		renderer,
		time,
		path: "root",
		items,
		textures,
		animations,
	});

	incrementCounter({ name: "frameItems", by: items.length });
	incrementCounter({ name: "frameTextures", by: textures.size });

	return {
		frame: createFrame({
			renderer,
			items,
			isTransparent:
				node instanceof RootNode && node.params.isTransparent === true,
		}),
		textures: [...textures.values()],
		transition: null,
		animations,
	};
}

function createFrame({
	renderer,
	items,
	isTransparent,
}: {
	renderer: CanvasRenderer;
	items: FrameItemDescriptor[];
	isTransparent: boolean;
}): FrameDescriptor {
	return {
		width: renderer.width,
		height: renderer.height,
		clear: {
			color: [0, 0, 0, isTransparent ? 0 : 1],
		},
		items,
	};
}

/**
 * Splits the scene around a transition. Each side gets the backdrop plus its own
 * clip; whatever sits above that clip stays in `frame`, so titles and overlays
 * don't move with the transition.
 *
 * Only one transition can play at a time. If tracks overlap theirs, the others
 * switch clips at the cut.
 */
async function buildTransitionFrameDescriptor({
	node,
	renderer,
	time,
	transition,
	otherTransitions,
}: {
	node: RootNode;
	renderer: CanvasRenderer;
	time: number;
	transition: SceneTransition;
	otherTransitions: SceneTransition[];
}): Promise<{
	frame: FrameDescriptor;
	textures: TextureUploadDescriptor[];
	transition: FrameTransitionDescriptor;
	animations: FrameAnimationDescriptor[];
}> {
	const { fromClipId, toClipId, startTime, endTime, type } = transition;
	const isTransparent = node.params.isTransparent === true;
	const clipIds = node.children.map((child) =>
		child instanceof VideoNode ||
		child instanceof ImageNode ||
		child instanceof BlurBackgroundNode
			? child.params.placement?.clipId
			: undefined,
	);
	const hiddenClipIds = new Set(
		otherTransitions.map((other) =>
			time < other.cutTime ? other.toClipId : other.fromClipId,
		),
	);
	const lastClipIndex = Math.max(
		clipIds.lastIndexOf(fromClipId),
		clipIds.lastIndexOf(toClipId),
	);

	const fromItems: FrameItemDescriptor[] = [];
	const toItems: FrameItemDescriptor[] = [];
	const aboveItems: FrameItemDescriptor[] = [];
	const textures = new Map<string, TextureUploadDescriptor>();
	const animations: FrameAnimationDescriptor[] = [];

	for (let index = 0; index < node.children.length; index++) {
		const clipId = clipIds[index];
		if (clipId && hiddenClipIds.has(clipId)) continue;
		const items: FrameItemDescriptor[] = [];
		await collectNode({
			node: node.children[index],
			renderer,
			time,
			path: `root:${index}`,
			items,
			textures,
			animations,
		});
		if (index > lastClipIndex) {
			aboveItems.push(...items);
			continue;
		}
		if (clipIds[index] !== toClipId) fromItems.push(...items);
		if (clipIds[index] !== fromClipId) toItems.push(...items);
	}

	incrementCounter({
		name: "frameItems",
		by: fromItems.length + toItems.length + aboveItems.length,
	});
	incrementCounter({ name: "frameTextures", by: textures.size });

	return {
		frame: createFrame({ renderer, items: aboveItems, isTransparent }),
		textures: [...textures.values()],
		transition: {
			type,
			progress: (time - startTime) / (endTime - startTime),
			from: createFrame({ renderer, items: fromItems, isTransparent }),
			to: createFrame({ renderer, items: toItems, isTransparent }),
		},
		animations,
	};
}

async function collectNode({
	node,
	renderer,
	time,
	path,
	items,
	textures,
	animations,
}: {
	node: AnyBaseNode;
	renderer: CanvasRenderer;
	time: number;
	path: string;
	items: FrameItemDescriptor[];
	textures: Map<string, TextureUploadDescriptor>;
	animations: FrameAnimationDescriptor[];
}): Promise<void> {
	if (node instanceof RootNode) {
		for (let index = 0; index < node.children.length; index++) {
			await collectNode({
				node: node.children[index],
				renderer,
				time,
				path: `${path}:${index}`,
				items,
				textures,
				animations,
			});
		}
		return;
	}

	if (node instanceof ColorNode) {
		const textureId = `${path}:color`;
		const { width, height } = renderer;
		textures.set(textureId, {
			kind: "rendered",
			id: textureId,
			contentHash: `color:${node.params.color}:${width}x${height}`,
			width,
			height,
			isCanvasSized: true,
			draw: (ctx) => {
				if (/gradient\(/i.test(node.params.color)) {
					drawCssBackground({ ctx, width, height, css: node.params.color });
				} else {
					ctx.fillStyle = node.params.color;
					ctx.fillRect(0, 0, width, height);
				}
			},
		});
		items.push({
			type: "layer",
			textureId,
			transform: fullCanvasTransform(renderer),
			opacity: 1,
			blendMode: "normal",
			effectPassGroups: [],
			mask: null,
		});
		return;
	}

	if (node instanceof EffectLayerNode) {
		if (node.resolved?.grade) {
			items.push({
				type: "sceneGrade",
				textureId: `${path}:grade`,
				grade: node.resolved.grade,
				seed: getGrainSeed({ time }),
			});
			return;
		}
		if (node.resolved?.look) {
			items.push({
				type: "sceneLook",
				textureId: `${path}:look`,
				look: node.resolved.look,
			});
			return;
		}
		if (!node.resolved || node.resolved.passes.length === 0) {
			return;
		}
		items.push({
			type: "sceneEffect",
			effectPassGroups: [node.resolved.passes],
		});
		return;
	}

	if (node instanceof BlurBackgroundNode) {
		if (!node.resolved) {
			return;
		}
		const textureId = `${path}:blur-background`;
		const { width, height } = renderer;
		const { backdropSource, passes } = node.resolved;
		// The source reference plus the frame's timestamp identify the picture,
		// which lets us skip redraws on frozen frames.
		const { grade } = node.params;
		const seed = getGrainSeed({ time });
		const gradeKey = hasGrade(grade) ? getGradeKey({ grade, seed }) : "";
		const contentHash = `blur:${gradeKey}:${identityKey(backdropSource.source)}:${backdropSource.sourceTimestamp ?? ""}:${backdropSource.width}x${backdropSource.height}:${width}x${height}`;
		textures.set(textureId, {
			kind: "rendered",
			id: textureId,
			contentHash,
			width,
			height,
			isCanvasSized: true,
			draw: (ctx) => {
				const coverScale = Math.max(
					width / backdropSource.width,
					height / backdropSource.height,
				);
				const scaledWidth = backdropSource.width * coverScale;
				const scaledHeight = backdropSource.height * coverScale;
				const offsetX = (width - scaledWidth) / 2;
				const offsetY = (height - scaledHeight) / 2;
				const picture = hasGrade(grade)
					? gradePicture({ ...backdropSource, grade, seed })
					: backdropSource.source;
				ctx.drawImage(
					picture,
					offsetX,
					offsetY,
					scaledWidth,
					scaledHeight,
				);
			},
		});
		items.push({
			type: "layer",
			textureId,
			transform: fullCanvasTransform(renderer),
			opacity: 1,
			blendMode: "normal",
			effectPassGroups: [passes],
			mask: null,
		});
		return;
	}

	if (
		node instanceof VideoNode ||
		node instanceof ImageNode ||
		node instanceof StickerNode ||
		node instanceof GraphicNode
	) {
		await collectVisualSourceNode({
			node,
			renderer,
			time,
			path,
			items,
			textures,
			animations,
		});
		return;
	}

	if (node instanceof TextNode) {
		collectTextNode({
			node,
			renderer,
			path,
			items,
			textures,
			animations,
		});
	}
}

async function collectVisualSourceNode({
	node,
	renderer,
	time,
	path,
	items,
	textures,
	animations,
}: {
	node: VideoNode | ImageNode | StickerNode | GraphicNode;
	renderer: CanvasRenderer;
	time: number;
	path: string;
	items: FrameItemDescriptor[];
	textures: Map<string, TextureUploadDescriptor>;
	animations: FrameAnimationDescriptor[];
}) {
	if (!node.resolved) {
		return;
	}

	const source =
		node instanceof GraphicNode
			? node.getSource({ resolvedParams: node.resolved.resolvedParams })
			: node.resolved.source;
	if (!source) {
		return;
	}

	const sourceWidth =
		node instanceof GraphicNode
			? DEFAULT_GRAPHIC_SOURCE_SIZE
			: (node.resolved as ResolvedVisualSourceNodeState).sourceWidth;
	const sourceHeight =
		node instanceof GraphicNode
			? DEFAULT_GRAPHIC_SOURCE_SIZE
			: (node.resolved as ResolvedVisualSourceNodeState).sourceHeight;

	const textureId = `${path}:source`;
	const sourceTimestamp =
		node instanceof GraphicNode
			? undefined
			: (node.resolved as ResolvedVisualSourceNodeState).sourceTimestamp;
	const grade =
		node instanceof VideoNode || node instanceof ImageNode
			? node.params.grade
			: undefined;
	const cutout =
		node instanceof VideoNode || node instanceof ImageNode
			? node.params.cutout
			: undefined;
	const { looks } = node.resolved;
	if (looks.length > 0 || hasGrade(grade) || cutout) {
		const seed = getGrainSeed({ time });
		const pictureSize = getGradedSize({
			width: sourceWidth,
			height: sourceHeight,
		});
		const size =
			looks.length > 0
				? getLookSize({
						renderer,
						resolved: node.resolved,
						sourceWidth,
						sourceHeight,
					})
				: pictureSize;
		const matte =
			(node.resolved as ResolvedVisualSourceNodeState).matte ?? null;
		const contentHash = [
			looks.length > 0 ? `looks:${getLooksKey({ looks })}` : "",
			hasGrade(grade) ? getGradeKey({ grade, seed }) : "",
			cutout
				? `${getCutoutKey(cutout.settings)}:${matte ? `${identityKey(matte.source)}:${matte.timestamp ?? ""}` : ""}`
				: "",
			`${identityKey(source)}:${sourceTimestamp ?? ""}`,
		].join(":");
		textures.set(textureId, {
			kind: "rendered",
			id: textureId,
			contentHash,
			...size,
			draw: (ctx) => {
				let picture = source;
				if (cutout) {
					picture = cutPicture({
						source: picture,
						...pictureSize,
						cutout: cutout.settings,
						matte: matte?.source ?? null,
					});
				}
				if (hasGrade(grade)) {
					picture = gradePicture({
						source: picture,
						...pictureSize,
						grade,
						seed,
					});
				}
				const outline = cutout?.settings.outline;
				if (outline) {
					picture = outlinePicture({
						source: picture,
						...pictureSize,
						outline,
					});
				}
				if (looks.length > 0) {
					picture = applyLooks({
						source: picture,
						looks,
						hasAlpha: !(node instanceof VideoNode) || cutout !== undefined,
						...size,
					});
				}
				ctx.drawImage(picture, 0, 0, size.width, size.height);
			},
		});
	} else {
		textures.set(textureId, {
			kind: "external",
			id: textureId,
			source,
			width: sourceWidth,
			height: sourceHeight,
			sourceTimestamp,
		});
	}

	const transform = computeVisualTransform({
		renderer,
		resolved: node.resolved,
		sourceWidth,
		sourceHeight,
	});
	const { mask, strokeLayer } = buildMaskArtifacts({
		node,
		renderer,
		path,
		transform,
		textures,
	});

	const clipItems: CompositorItemDescriptor[] = [
		{
			type: "layer",
			textureId,
			transform,
			opacity: node.resolved.opacity,
			blendMode: node.params.blendMode ?? "normal",
			effectPassGroups: node.resolved.effectPasses,
			mask,
		},
		...(strokeLayer ? [strokeLayer] : []),
	];
	const { clipAnimation } = node.resolved;
	if (!clipAnimation) {
		items.push(...clipItems);
		return;
	}

	const animatedTextureId = `${path}:animated`;
	animations.push({
		...clipAnimation,
		textureId: animatedTextureId,
		items: clipItems,
	});
	items.push({
		type: "layer",
		textureId: animatedTextureId,
		transform: fullCanvasTransform(renderer),
		opacity: 1,
		blendMode: node.params.blendMode ?? "normal",
		effectPassGroups: [],
		mask: null,
	});
}

function collectTextNode({
	node,
	renderer,
	path,
	items,
	textures,
	animations,
}: {
	node: TextNode;
	renderer: CanvasRenderer;
	path: string;
	items: FrameItemDescriptor[];
	textures: Map<string, TextureUploadDescriptor>;
	animations: FrameAnimationDescriptor[];
}) {
	if (!node.resolved) {
		return;
	}

	const textureId = `${path}:text`;
	const { width, height } = renderer;
	const { looks } = node.resolved;
	// Text output is fully determined by node.params + node.resolved. Both are
	// plain data we can stringify cheaply; the resolved measured layout is the
	// expensive part of text setup, so stringifying it here is orders of
	// magnitude cheaper than re-rasterizing when nothing changed.
	const contentHash = `text:${width}x${height}:${JSON.stringify({
		params: node.params,
		resolved: { ...node.resolved, looks: getLooksKey({ looks }) },
	})}`;
	textures.set(textureId, {
		kind: "rendered",
		id: textureId,
		contentHash,
		width,
		height,
		isCanvasSized: true,
		draw: (ctx) => {
			if (!looks.length) {
				renderTextToContext({ node, ctx });
				return;
			}
			const size = { width: renderer.outputWidth, height: renderer.outputHeight };
			const plain = createCanvasSurface(size);
			plain.context.scale(size.width / width, size.height / height);
			renderTextToContext({ node, ctx: plain.context });
			ctx.drawImage(
				applyLooks({ source: plain.canvas, looks, hasAlpha: true, ...size }),
				0,
				0,
				width,
				height,
			);
		},
	});
	const layer: FrameItemDescriptor = {
		type: "layer",
		textureId,
		transform: fullCanvasTransform(renderer),
		opacity: node.resolved.opacity,
		blendMode: node.params.blendMode ?? "normal",
		effectPassGroups: node.resolved.effectPasses,
		mask: null,
	};

	for (const { side, type, clock } of node.resolved.textAnimations) {
		const overlay = getTextAnimationDefinition({ side, type })?.overlay;
		if (!overlay) continue;
		const animatedTextureId = `${path}:animated`;
		animations.push({
			side: overlay.side,
			type: overlay.type,
			progress: overlay.side === "in" ? clock.progress : 1 - clock.progress,
			textureId: animatedTextureId,
			items: [layer],
		});
		items.push({
			...layer,
			textureId: animatedTextureId,
			opacity: 1,
			effectPassGroups: [],
		});
		return;
	}
	items.push(layer);
}

/**
 * As large as the clip is shown, so that the details of an effect don't depend
 * on the file. Rounded up in steps, or zooming would resize it on every frame.
 */
function getLookSize({
	renderer,
	resolved,
	sourceWidth,
	sourceHeight,
}: {
	renderer: CanvasRenderer;
	resolved: ResolvedVisualSourceNodeState | ResolvedGraphicNodeState;
	sourceWidth: number;
	sourceHeight: number;
}): { width: number; height: number } {
	const { scaleX, scaleY } = resolved.transform;
	const zoom = Math.max(Math.abs(scaleX), Math.abs(scaleY), 1 / 16);
	const steppedZoom = 2 ** (Math.ceil(Math.log2(zoom) * 2 - 1e-6) / 2);
	const scale = Math.min(
		Math.min(
			renderer.outputWidth / sourceWidth,
			renderer.outputHeight / sourceHeight,
		) * steppedZoom,
		MAX_LOOK_SIZE / Math.max(sourceWidth, sourceHeight),
	);
	return {
		width: Math.max(1, Math.round(sourceWidth * scale)),
		height: Math.max(1, Math.round(sourceHeight * scale)),
	};
}

function computeVisualTransform({
	renderer,
	resolved,
	sourceWidth,
	sourceHeight,
}: {
	renderer: CanvasRenderer;
	resolved: ResolvedVisualSourceNodeState | ResolvedGraphicNodeState;
	sourceWidth: number;
	sourceHeight: number;
}): QuadTransformDescriptor {
	const containScale = Math.min(
		renderer.width / sourceWidth,
		renderer.height / sourceHeight,
	);
	const scaledWidth = sourceWidth * containScale * resolved.transform.scaleX;
	const scaledHeight = sourceHeight * containScale * resolved.transform.scaleY;
	const absWidth = Math.abs(scaledWidth);
	const absHeight = Math.abs(scaledHeight);

	return {
		centerX: renderer.width / 2 + resolved.transform.position.x,
		centerY: renderer.height / 2 + resolved.transform.position.y,
		width: absWidth,
		height: absHeight,
		rotationDegrees: resolved.transform.rotate,
		flipX: scaledWidth < 0,
		flipY: scaledHeight < 0,
	};
}

export function fullCanvasTransform(
	renderer: Pick<CanvasRenderer, "width" | "height">,
): QuadTransformDescriptor {
	return {
		centerX: renderer.width / 2,
		centerY: renderer.height / 2,
		width: renderer.width,
		height: renderer.height,
		rotationDegrees: 0,
		flipX: false,
		flipY: false,
	};
}

function buildMaskArtifacts({
	node,
	renderer,
	path,
	transform,
	textures,
}: {
	node: VideoNode | ImageNode | StickerNode | GraphicNode;
	renderer: CanvasRenderer;
	path: string;
	transform: QuadTransformDescriptor;
	textures: Map<string, TextureUploadDescriptor>;
}): {
	mask: LayerMaskDescriptor | null;
	strokeLayer: CompositorItemDescriptor | null;
} {
	const mask = node.params.masks?.[0];
	if (!mask) {
		return { mask: null, strokeLayer: null };
	}

	const definition = getMaskDefinition(mask.type);

	if (definition.isActive?.(mask.params) === false) {
		return { mask: null, strokeLayer: null };
	}

	const { body } = definition.renderer;
	const usesOpaqueFastPath =
		body.kind === "drawWithFeather" &&
		mask.params.feather === 0 &&
		Boolean(body.opaqueFastPath);
	// drawWithFeather renderers encode feathering analytically in their canvas output
	// (e.g. split mask uses a linear gradient instead of JFA). The descriptor feather is
	// zeroed so the GPU compositor copies the mask texture as-is and does not run a second
	// JFA feather pass on top of an already-soft texture.
	const feather = body.kind === "drawWithFeather" ? 0 : mask.params.feather;

	const maskTextureId = `${path}:mask`;
	const { width: canvasWidth, height: canvasHeight } = renderer;
	const maskContentHash = `mask:${mask.type}:${JSON.stringify(mask.params)}:${transformHash(transform)}:${canvasWidth}x${canvasHeight}:body=${body.kind}:fastPath=${usesOpaqueFastPath}`;
	const outputScale = renderer.outputWidth / canvasWidth;
	const createElementSurface = () => {
		const surface = createCanvasSurface({
			width: Math.max(1, Math.round(transform.width * outputScale)),
			height: Math.max(1, Math.round(transform.height * outputScale)),
		});
		surface.context.scale(outputScale, outputScale);
		return surface;
	};
	const drawMask: TextureCanvasDrawFn = (ctx) => {
		const { canvas: elementMaskCanvas, context: elementMaskCtx } =
			createElementSurface();

		switch (body.kind) {
			case "fillPath": {
				const path2d = body.buildPath({
					resolvedParams: mask.params,
					width: transform.width,
					height: transform.height,
				});
				elementMaskCtx.fillStyle = "white";
				elementMaskCtx.fill(path2d);
				break;
			}
			case "drawOpaque":
				body.drawOpaque({
					resolvedParams: mask.params,
					ctx: elementMaskCtx,
					width: Math.round(transform.width),
					height: Math.round(transform.height),
				});
				break;
			case "drawWithFeather":
				if (usesOpaqueFastPath && body.opaqueFastPath) {
					const path2d = body.opaqueFastPath.buildPath({
						resolvedParams: mask.params,
						width: transform.width,
						height: transform.height,
					});
					elementMaskCtx.fillStyle = "white";
					elementMaskCtx.fill(path2d);
				} else {
					body.drawWithFeather({
						resolvedParams: mask.params,
						ctx: elementMaskCtx,
						width: Math.round(transform.width),
						height: Math.round(transform.height),
						feather: mask.params.feather,
					});
				}
				break;
		}

		drawTransformedCanvas({ ctx, source: elementMaskCanvas, transform });
	};
	textures.set(maskTextureId, {
		kind: "rendered",
		id: maskTextureId,
		contentHash: maskContentHash,
		width: canvasWidth,
		height: canvasHeight,
		isCanvasSized: true,
		draw: drawMask,
	});

	const stroke = definition.renderer.stroke;
	const hasStroke = mask.params.strokeWidth > 0 && Boolean(stroke);
	let strokeLayer: CompositorItemDescriptor | null = null;
	if (hasStroke && stroke) {
		const strokeTextureId = `${path}:mask-stroke`;
		const strokeContentHash = `stroke:${mask.type}:${JSON.stringify(mask.params)}:${transformHash(transform)}:${canvasWidth}x${canvasHeight}:stroke=${stroke.kind}`;
		const drawStroke: TextureCanvasDrawFn = (ctx) => {
			const { canvas: strokeCanvas, context: strokeCtx } =
				createElementSurface();

			switch (stroke.kind) {
				case "renderStroke":
					stroke.renderStroke({
						resolvedParams: mask.params,
						ctx: strokeCtx,
						width: transform.width,
						height: transform.height,
					});
					break;
				case "strokeFromPath": {
					const strokePath = stroke.buildStrokePath({
						resolvedParams: mask.params,
						width: transform.width,
						height: transform.height,
					});
					strokeCtx.strokeStyle = mask.params.strokeColor;
					strokeCtx.lineWidth = mask.params.strokeWidth;
					strokeCtx.stroke(strokePath);
					break;
				}
			}

			drawTransformedCanvas({ ctx, source: strokeCanvas, transform });
		};
		textures.set(strokeTextureId, {
			kind: "rendered",
			id: strokeTextureId,
			contentHash: strokeContentHash,
			width: canvasWidth,
			height: canvasHeight,
			isCanvasSized: true,
			draw: drawStroke,
		});
		strokeLayer = {
			type: "layer",
			textureId: strokeTextureId,
			transform: fullCanvasTransform(renderer),
			opacity: 1,
			blendMode: "normal",
			effectPassGroups: [],
			mask: null,
		};
	}

	return {
		mask: {
			textureId: maskTextureId,
			feather,
			inverted: mask.params.inverted,
		},
		strokeLayer,
	};
}

function drawTransformedCanvas({
	ctx,
	source,
	transform,
}: {
	ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
	source: CanvasImageSource;
	transform: QuadTransformDescriptor;
}) {
	const x = transform.centerX - transform.width / 2;
	const y = transform.centerY - transform.height / 2;
	const flipX = transform.flipX ? -1 : 1;
	const flipY = transform.flipY ? -1 : 1;
	const requiresTransform =
		transform.rotationDegrees !== 0 || flipX !== 1 || flipY !== 1;

	ctx.save();
	if (requiresTransform) {
		ctx.translate(transform.centerX, transform.centerY);
		ctx.rotate((transform.rotationDegrees * Math.PI) / 180);
		ctx.scale(flipX, flipY);
		ctx.translate(-transform.centerX, -transform.centerY);
	}
	ctx.drawImage(source, x, y, transform.width, transform.height);
	ctx.restore();
}

function transformHash(transform: QuadTransformDescriptor): string {
	return `${transform.centerX}:${transform.centerY}:${transform.width}:${transform.height}:${transform.rotationDegrees}:${transform.flipX ? 1 : 0}:${transform.flipY ? 1 : 0}`;
}

function getGrainSeed({ time }: { time: number }): number {
	return Math.floor((time / TICKS_PER_SECOND) * GRAIN_FPS);
}

/** Returns the picture as it was if its colours can't be changed. */
function gradePicture({
	source,
	width,
	height,
	grade,
	seed,
}: {
	source: CanvasImageSource;
	width: number;
	height: number;
	grade: Grade;
	seed: number;
}): CanvasImageSource {
	if (source instanceof SVGImageElement) return source;
	try {
		const size = getGradedSize({ width, height });
		return gradeRenderer.render({ source, ...size, grade, seed });
	} catch (error) {
		if (!hasWarnedAboutGrades) {
			hasWarnedAboutGrades = true;
			console.warn("Colors could not be adjusted:", error);
		}
		return source;
	}
}

function cutPicture({
	source,
	...options
}: Parameters<typeof cutoutRenderer.cut>[0]): CanvasImageSource {
	try {
		return cutoutRenderer.cut({ source, ...options });
	} catch (error) {
		warnAboutCutout(error);
		return source;
	}
}

function outlinePicture({
	source,
	...options
}: Parameters<typeof cutoutRenderer.outline>[0]): CanvasImageSource {
	try {
		return cutoutRenderer.outline({ source, ...options });
	} catch (error) {
		warnAboutCutout(error);
		return source;
	}
}

function warnAboutCutout(error: unknown) {
	if (hasWarnedAboutCutouts) return;
	hasWarnedAboutCutouts = true;
	console.warn("The cutout could not be drawn:", error);
}

// Stable identity key for CanvasImageSource. Using a WeakMap → counter keeps
// hash string length bounded and avoids holding sources alive.
const identityKeys = new WeakMap<object, number>();
let nextIdentity = 1;
function identityKey(source: CanvasImageSource): string {
	if (typeof source === "object" && source !== null) {
		let key = identityKeys.get(source);
		if (key === undefined) {
			key = nextIdentity++;
			identityKeys.set(source, key);
		}
		return `@${key}`;
	}
	return "@?";
}
