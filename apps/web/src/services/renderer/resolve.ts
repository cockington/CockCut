import { GRADE_LAYER_TYPE, hasGrade } from "@/color/grade";
import { mediaTimeToSeconds, roundMediaTime, TICKS_PER_SECOND } from "@/wasm";
import type { RetimeConfig } from "@/timeline";
import { getElementLocalTime } from "@/animation";
import { getActiveClipAnimation } from "@/clip-animations";
import { getActiveTextAnimations } from "@/text-styles/timing";
import { resolveEffectParamsAtTime } from "@/animation/effect-param-channel";
import {
	buildGaussianBlurPasses,
	intensityToSigma,
} from "@/effects/definitions/blur";
import {
	effectsRegistry,
	isCompositorEffect,
	resolveEffectPasses,
} from "@/effects";
import type { ActiveLook, Effect, EffectPass } from "@/effects/types";
import { cropPicture } from "@/crop/crop-picture";
import { getMatteTime } from "@/cutout/settings";
import { frameRateToFloat } from "@/fps/utils";
import { getEffectiveRateAt, getSourceTimeAtClipTime } from "@/retime";
import {
	interpolateFrames,
	needsMoreFrames,
	type VideoFrame,
} from "@/services/frame-interpolation/service";
import {
	DEFAULT_GRAPHIC_SOURCE_SIZE,
	resolveGraphicElementParamsAtTime,
} from "@/graphics";
import {
	buildTextBackgroundFromElement,
	getTextMeasurementContext,
	measureTextElement,
} from "@/text/measure-element";
import { resolveColorAtTime, resolveOpacityAtTime } from "@/animation/values";
import { resolveTransformAtTime } from "@/rendering/animation-values";
import { videoCache } from "@/services/video-cache/service";
import type { CanvasRenderer } from "./canvas-renderer";
import type { AnyBaseNode } from "./nodes/base-node";
import {
	BlurBackgroundNode,
	type BackdropSource,
	type ResolvedBlurBackgroundNodeState,
} from "./nodes/blur-background-node";
import {
	EffectLayerNode,
	type ResolvedEffectLayerNodeState,
} from "./nodes/effect-layer-node";
import {
	GraphicNode,
	type ResolvedGraphicNodeState,
} from "./nodes/graphic-node";
import { ImageNode, loadImageSource } from "./nodes/image-node";
import { StickerNode, loadStickerSource } from "./nodes/sticker-node";
import { TextNode, type ResolvedTextNodeState } from "./nodes/text-node";
import { VideoNode } from "./nodes/video-node";
import type {
	ResolvedVisualNodeState,
	ResolvedVisualSourceNodeState,
	ClipPlacement,
	VisualNodeParams,
} from "./nodes/visual-node";

/** Keeps a clip's overhang off the very end of its file, where no frame starts. */
const SOURCE_END_MARGIN_TICKS = TICKS_PER_SECOND / 1000;

function isClipVisible({
	clipTime,
	duration,
	placement,
}: {
	clipTime: number;
	duration: number;
	placement?: ClipPlacement;
}): boolean {
	return (
		clipTime >= -(placement?.before ?? 0) &&
		clipTime < duration + (placement?.after ?? 0)
	);
}

/**
 * Source position for a clip. During a transition `clipTime` runs past the clip's
 * edges: trimmed-off footage plays if there is any, otherwise the first or last
 * frame holds.
 */
export function getClipSourceTicks({
	clipTime,
	duration,
	trimStart,
	trimEnd,
	retime,
}: {
	clipTime: number;
	duration: number;
	trimStart: number;
	trimEnd: number;
	retime?: RetimeConfig;
}): number {
	const sourceTicks = trimStart + getSourceTimeAtClipTime({ clipTime, retime });
	if (clipTime >= 0 && clipTime < duration) return sourceTicks;

	const sourceEnd =
		trimStart + getSourceTimeAtClipTime({ clipTime: duration, retime }) + trimEnd;
	return Math.max(
		0,
		Math.min(sourceTicks, sourceEnd - SOURCE_END_MARGIN_TICKS),
	);
}

/** What a video shows at a moment of its clip. */
async function getClipFrame({
	params,
	clipTime,
	context,
}: {
	params: {
		mediaId: string;
		file: File;
		placement?: ClipPlacement;
		duration: number;
		timeOffset: number;
		trimStart: number;
		trimEnd: number;
		retime?: RetimeConfig;
	};
	clipTime: number;
	context: ResolveContext;
}): Promise<VideoFrame | null> {
	const { mediaId, file, placement, retime } = params;
	const time = mediaTimeToSeconds({
		time: roundMediaTime({ time: getClipSourceTicks({ ...params, clipTime }) }),
	});
	const smoothing = retime?.smoothing;
	const frames = await videoCache.getFramesAt({
		mediaId,
		file,
		time,
		lane: placement?.decoderLane,
		withNext: smoothing !== undefined,
	});
	if (!frames) return null;
	const { current, next } = frames;
	if (
		!smoothing ||
		!next ||
		!needsMoreFrames({
			rate: getEffectiveRateAt({ clipTime, retime }),
			frameDuration: next.timestamp - current.timestamp,
			fps: frameRateToFloat(context.renderer.fps),
		})
	) {
		return current;
	}
	return interpolateFrames({
		clipKey: `${mediaId}:${params.timeOffset}:${params.trimStart}`,
		mediaId,
		from: current,
		to: next,
		time,
		smoothing,
	});
}

type ResolveContext = {
	renderer: CanvasRenderer;
	time: number;
};

export async function resolveRenderTree({
	node,
	renderer,
	time,
}: {
	node: AnyBaseNode;
	renderer: CanvasRenderer;
	time: number;
}): Promise<void> {
	await resolveNode({
		node,
		context: {
			renderer,
			time,
		},
	});
}

async function resolveNode({
	node,
	context,
}: {
	node: AnyBaseNode;
	context: ResolveContext;
}): Promise<void> {
	if (node instanceof VideoNode) {
		node.resolved = await resolveVideoNode({ node, context });
	} else if (node instanceof ImageNode) {
		node.resolved = await resolveImageNode({ node, context });
	} else if (node instanceof StickerNode) {
		node.resolved = await resolveStickerNode({ node, context });
	} else if (node instanceof GraphicNode) {
		node.resolved = resolveGraphicNode({ node, context });
	} else if (node instanceof TextNode) {
		node.resolved = resolveTextNode({ node, context });
	} else if (node instanceof BlurBackgroundNode) {
		node.resolved = await resolveBlurBackgroundNode({ node, context });
	} else if (node instanceof EffectLayerNode) {
		node.resolved = resolveEffectLayerNode({ node, context });
	}

	await Promise.all(
		node.children.map((child) => resolveNode({ node: child, context })),
	);
}

function getLookClock({
	time,
	duration,
}: {
	time: number;
	duration: number;
}): Pick<ActiveLook, "time" | "left"> {
	return {
		time: Math.max(0, time) / TICKS_PER_SECOND,
		left: Math.max(0, duration - time) / TICKS_PER_SECOND,
	};
}

/**
 * The compositor runs its own effects last, so the ones that come before an
 * effect with a shader of its own are drawn with it instead.
 */
function resolveEffects({
	effects,
	animations,
	clipTime,
	duration,
	localTime,
	width,
	height,
}: {
	effects: Effect[] | undefined;
	animations: VisualNodeParams["animations"];
	clipTime: number;
	duration: number;
	localTime: number;
	width: number;
	height: number;
}): { looks: ActiveLook[]; effectPasses: EffectPass[][] } {
	const active = (effects ?? [])
		.filter(({ enabled, type }) => enabled && effectsRegistry.has(type))
		.map((effect) => ({
			definition: effectsRegistry.get(effect.type),
			params: resolveEffectParamsAtTime({
				effectId: effect.id,
				params: effect.params,
				animations,
				localTime,
			}),
		}));
	const lookCount =
		active.findLastIndex(({ definition }) => !isCompositorEffect(definition)) +
		1;
	const clock = getLookClock({ time: clipTime, duration });
	return {
		looks: active.slice(0, lookCount).map(({ definition, params }) => ({
			type: definition.type,
			params,
			...clock,
		})),
		effectPasses: active
			.slice(lookCount)
			.map(({ definition, params }) =>
				resolveEffectPasses({ definition, effectParams: params, width, height }),
			)
			// The compositor refuses to run an effect without passes, such as a
			// blur of 0.
			.filter((passes) => passes.length > 0),
	};
}

function resolveVisualState({
	params,
	context,
	sourceWidth,
	sourceHeight,
}: {
	params: VisualNodeParams;
	context: ResolveContext;
	sourceWidth: number;
	sourceHeight: number;
}): ResolvedVisualNodeState | null {
	const clipTime = context.time - params.timeOffset;
	if (
		!isClipVisible({
			clipTime,
			duration: params.duration,
			placement: params.placement,
		})
	) {
		return null;
	}

	const localTime = getElementLocalTime({
		timelineTime: context.time,
		elementStartTime: params.timeOffset,
		elementDuration: params.duration,
	});
	const transform = resolveTransformAtTime({
		baseTransform: params.transform,
		animations: params.animations,
		localTime,
	});
	const opacity = resolveOpacityAtTime({
		baseOpacity: params.opacity,
		animations: params.animations,
		localTime,
	});
	const containScale = Math.min(
		context.renderer.outputWidth / sourceWidth,
		context.renderer.outputHeight / sourceHeight,
	);
	const effectWidth = Math.round(
		Math.abs(sourceWidth * containScale * transform.scaleX),
	);
	const effectHeight = Math.round(
		Math.abs(sourceHeight * containScale * transform.scaleY),
	);

	return {
		localTime,
		transform,
		opacity,
		clipAnimation: getActiveClipAnimation({
			clip: params,
			clipTime,
			before: params.placement?.before,
			after: params.placement?.after,
		}),
		...resolveEffects({
			effects: params.effects,
			animations: params.animations,
			clipTime,
			duration: params.duration,
			localTime,
			width: effectWidth,
			height: effectHeight,
		}),
	};
}

/** The matte that goes with a picture. Without one the clip is shown whole. */
async function resolveMatte({
	params: { cutout, crop, placement },
	seconds,
}: {
	params: VisualNodeParams;
	/** When the picture is in its own file; left out for photos. */
	seconds?: number;
}): Promise<ResolvedVisualSourceNodeState["matte"]> {
	const matte = cutout?.matte;
	if (!matte) return null;
	try {
		if (seconds === undefined) {
			return cropPicture({
				...(await loadImageSource({ url: matte.url })),
				crop,
			});
		}
		const frame = await videoCache.getFrameAt({
			mediaId: matte.id,
			file: matte.file,
			time: getMatteTime({ ...matte, seconds }),
			lane: placement?.decoderLane,
		});
		if (!frame) return null;
		const { canvas, timestamp } = frame;
		const { width, height } = canvas;
		return {
			source: cropPicture({ source: canvas, width, height, crop, timestamp })
				.source,
			timestamp,
		};
	} catch (error) {
		console.warn("The cutout could not be read:", error);
		return null;
	}
}

async function resolveVideoNode({
	node,
	context,
}: {
	node: VideoNode;
	context: ResolveContext;
}): Promise<ResolvedVisualSourceNodeState | null> {
	const clipTime = context.time - node.params.timeOffset;
	if (
		!isClipVisible({
			clipTime,
			duration: node.params.duration,
			placement: node.params.placement,
		})
	) {
		return null;
	}

	const frame = await getClipFrame({ params: node.params, clipTime, context });
	if (!frame) {
		return null;
	}

	const picture = cropPicture({
		source: frame.canvas,
		width: frame.canvas.width,
		height: frame.canvas.height,
		crop: node.params.crop,
		timestamp: frame.timestamp,
	});
	const visualState = resolveVisualState({
		params: node.params,
		context,
		sourceWidth: picture.width,
		sourceHeight: picture.height,
	});
	if (!visualState) {
		return null;
	}

	return {
		...visualState,
		source: picture.source,
		sourceWidth: picture.width,
		sourceHeight: picture.height,
		sourceTimestamp: frame.timestamp,
		matte: await resolveMatte({
			params: node.params,
			seconds: frame.timestamp,
		}),
	};
}

async function resolveImageNode({
	node,
	context,
}: {
	node: ImageNode;
	context: ResolveContext;
}): Promise<ResolvedVisualSourceNodeState | null> {
	const source = cropPicture({
		...(await loadImageSource({
			url: node.params.url,
			maxSourceSize: node.params.maxSourceSize,
		})),
		crop: node.params.crop,
	});
	const visualState = resolveVisualState({
		params: node.params,
		context,
		sourceWidth: source.width,
		sourceHeight: source.height,
	});
	if (!visualState) {
		return null;
	}

	return {
		...visualState,
		source: source.source,
		sourceWidth: source.width,
		sourceHeight: source.height,
		matte: await resolveMatte({ params: node.params }),
	};
}

async function resolveStickerNode({
	node,
	context,
}: {
	node: StickerNode;
	context: ResolveContext;
}): Promise<ResolvedVisualSourceNodeState | null> {
	const { stickerId, intrinsicWidth, intrinsicHeight, timeOffset, trimStart } =
		node.params;
	const clipTime = context.time - timeOffset;
	if (!isClipVisible({ clipTime, duration: node.params.duration })) return null;
	const { outputWidth, outputHeight } = context.renderer;
	const shownHeight =
		Math.min(
			outputHeight,
			(outputWidth * (intrinsicHeight ?? 1)) / (intrinsicWidth ?? 1),
		) * Math.abs(node.params.transform.scaleY);
	const source = await loadStickerSource({
		stickerId,
		seconds: (clipTime + trimStart) / TICKS_PER_SECOND,
		height: shownHeight,
	});
	const visualState = resolveVisualState({
		params: node.params,
		context,
		sourceWidth: intrinsicWidth ?? source.width,
		sourceHeight: intrinsicHeight ?? source.height,
	});
	if (!visualState) {
		return null;
	}

	const isAnimated = source.source instanceof OffscreenCanvas;
	return {
		...visualState,
		source: source.source,
		// A moving sticker is already drawn as large as it's needed.
		sourceWidth: isAnimated ? source.width : (intrinsicWidth ?? source.width),
		sourceHeight: isAnimated
			? source.height
			: (intrinsicHeight ?? source.height),
	};
}

function resolveGraphicNode({
	node,
	context,
}: {
	node: GraphicNode;
	context: ResolveContext;
}): ResolvedGraphicNodeState | null {
	const visualState = resolveVisualState({
		params: node.params,
		context,
		sourceWidth: DEFAULT_GRAPHIC_SOURCE_SIZE,
		sourceHeight: DEFAULT_GRAPHIC_SOURCE_SIZE,
	});
	if (!visualState) {
		return null;
	}

	return {
		...visualState,
		resolvedParams: resolveGraphicElementParamsAtTime({
			element: node.params,
			localTime: visualState.localTime,
		}),
	};
}

function resolveTextNode({
	node,
	context,
}: {
	node: TextNode;
	context: ResolveContext;
}): ResolvedTextNodeState | null {
	if (
		context.time < node.params.startTime ||
		context.time >= node.params.startTime + node.params.duration
	) {
		return null;
	}

	const localTime = getElementLocalTime({
		timelineTime: context.time,
		elementStartTime: node.params.startTime,
		elementDuration: node.params.duration,
	});
	const background = buildTextBackgroundFromElement({ element: node.params });

	return {
		transform: resolveTransformAtTime({
			baseTransform: node.params.transform,
			animations: node.params.animations,
			localTime,
		}),
		opacity: resolveOpacityAtTime({
			baseOpacity: node.params.opacity,
			animations: node.params.animations,
			localTime,
		}),
		textColor: resolveColorAtTime({
			baseColor:
				typeof node.params.params.color === "string"
					? node.params.params.color
					: "#ffffff",
			animations: node.params.animations,
			propertyPath: "color",
			localTime,
		}),
		backgroundColor: resolveColorAtTime({
			baseColor: background.color,
			animations: node.params.animations,
			propertyPath: "background.color",
			localTime,
		}),
		...resolveEffects({
			effects: node.params.effects,
			animations: node.params.animations,
			clipTime: context.time - node.params.startTime,
			duration: node.params.duration,
			localTime,
			width: context.renderer.outputWidth,
			height: context.renderer.outputHeight,
		}),
		measuredText: measureTextElement({
			element: node.params,
			canvasHeight: node.params.canvasHeight,
			localTime,
			ctx: getTextMeasurementContext(),
		}),
		textAnimations: getActiveTextAnimations({
			text: node.params,
			time: localTime,
		}),
	};
}

async function resolveBlurBackgroundNode({
	node,
	context,
}: {
	node: BlurBackgroundNode;
	context: ResolveContext;
}): Promise<ResolvedBlurBackgroundNodeState | null> {
	const clipTime = context.time - node.params.timeOffset;
	if (
		!isClipVisible({
			clipTime,
			duration: node.params.duration,
			placement: node.params.placement,
		})
	) {
		return null;
	}

	const backdropSource = await resolveBackdropSource({
		node,
		clipTime,
		context,
	});
	if (!backdropSource) {
		return null;
	}

	return {
		backdropSource,
		passes: buildGaussianBlurPasses({
			sigmaX: intensityToSigma({
				intensity: node.params.blurIntensity,
				resolution: context.renderer.outputWidth,
				reference: 1920,
			}),
			sigmaY: intensityToSigma({
				intensity: node.params.blurIntensity,
				resolution: context.renderer.outputHeight,
				reference: 1080,
			}),
		}),
	};
}

async function resolveBackdropSource({
	node,
	clipTime,
	context,
}: {
	node: BlurBackgroundNode;
	clipTime: number;
	context: ResolveContext;
}): Promise<BackdropSource | null> {
	if (node.params.mediaType === "video") {
		const frame = await getClipFrame({ params: node.params, clipTime, context });
		if (!frame) {
			return null;
		}

		return {
			...cropPicture({
				source: frame.canvas,
				width: frame.canvas.width,
				height: frame.canvas.height,
				crop: node.params.crop,
				timestamp: frame.timestamp,
			}),
			sourceTimestamp: frame.timestamp,
		};
	}

	return cropPicture({
		...(await loadImageSource({ url: node.params.url })),
		crop: node.params.crop,
	});
}

function resolveEffectLayerNode({
	node,
	context,
}: {
	node: EffectLayerNode;
	context: ResolveContext;
}): ResolvedEffectLayerNodeState | null {
	const time = context.time;
	if (
		time < node.params.timeOffset - 1e-6 ||
		time >= node.params.timeOffset + node.params.duration + 1e-6
	) {
		return null;
	}

	const { effectType, grade } = node.params;
	if (effectType === GRADE_LAYER_TYPE) {
		return hasGrade(grade) ? { passes: [], grade } : null;
	}

	if (!effectsRegistry.has(effectType)) return null;
	const definition = effectsRegistry.get(effectType);
	if (!isCompositorEffect(definition)) {
		return {
			passes: [],
			look: {
				type: effectType,
				params: node.params.effectParams,
				...getLookClock({
					time: time - node.params.timeOffset,
					duration: node.params.duration,
				}),
			},
		};
	}
	const passes = resolveEffectPasses({
		definition,
		effectParams: node.params.effectParams,
		width: context.renderer.outputWidth,
		height: context.renderer.outputHeight,
	});
	if (passes.length === 0) {
		return null;
	}

	return {
		passes,
	};
}
