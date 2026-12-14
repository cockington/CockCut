import { cropCutout } from "@/crop/geometry";
import { getUsableMatte, hasCutout } from "@/cutout/settings";
import type {
	ImageElement,
	SceneTracks,
	TimelineTrack,
	VideoElement,
	VideoTrack,
} from "@/timeline";
import { getVideoTracks } from "@/timeline/video-tracks";
import type { MediaAsset } from "@/media/types";
import { RootNode } from "./nodes/root-node";
import type { ClipPlacement, CutoutParams } from "./nodes/visual-node";
import { VideoNode } from "./nodes/video-node";
import { ImageNode } from "./nodes/image-node";
import { TextNode } from "./nodes/text-node";
import { StickerNode } from "./nodes/sticker-node";
import { GraphicNode } from "./nodes/graphic-node";
import { ColorNode } from "./nodes/color-node";
import { BlurBackgroundNode } from "./nodes/blur-background-node";
import { EffectLayerNode } from "./nodes/effect-layer-node";
import type { AnyBaseNode } from "./nodes/base-node";
import type { TBackground, TCanvasSize } from "@/project/types";
import { DEFAULT_BACKGROUND_BLUR_INTENSITY } from "@/background/blur";
import { isTransparentBackground } from "@/background/color";
import {
	assignDecoderLanes,
	getTrackTransitions,
	type ActiveTransition,
} from "@/transitions";
import {
	buildTransformFromParams,
	readBlendModeFromParams,
	readOpacityFromParams,
} from "@/rendering";

import { TICKS_PER_SECOND } from "@/wasm";

const PREVIEW_MAX_IMAGE_SIZE = 2048;

function getVisibleSortedElements({ track }: { track: TimelineTrack }) {
	return track.elements
		.filter((element) => !("hidden" in element && element.hidden))
		.slice()
		.sort((a, b) => {
			if (a.startTime !== b.startTime) return a.startTime - b.startTime;
			return a.id.localeCompare(b.id);
		});
}

type VideoClip = VideoTrack["elements"][number];

function buildClipPlacements({
	track,
	transitions,
}: {
	track: VideoTrack;
	transitions: ActiveTransition<VideoClip>[];
}): Map<string, ClipPlacement> {
	const elements = track.elements
		.filter((element) => !element.hidden)
		.sort((a, b) => a.startTime - b.startTime);
	const lanes = assignDecoderLanes({ elements });
	const placements = new Map<string, ClipPlacement>(
		elements.map((element) => [
			element.id,
			{
				clipId: element.id,
				decoderLane: lanes.get(element.id) ?? 0,
				before: 0,
				after: 0,
			},
		]),
	);
	for (const { from, to, time, startTime, endTime } of transitions) {
		const outgoing = placements.get(from.id);
		const incoming = placements.get(to.id);
		if (outgoing) outgoing.after = endTime - time;
		if (incoming) incoming.before = time - startTime;
	}
	return placements;
}

function buildCutout({
	element: { cutout, mediaId, crop },
	mediaMap,
}: {
	element: VideoElement | ImageElement;
	mediaMap: Map<string, MediaAsset>;
}): CutoutParams | undefined {
	if (!hasCutout(cutout)) return undefined;
	const matte = getUsableMatte({ cutout, mediaId });
	const { width = 1, height = 1 } = mediaMap.get(mediaId) ?? {};
	const asset = mediaMap.get(matte?.assetId ?? "");
	return {
		settings: cropCutout({ cutout, crop, width, height }),
		matte:
			matte && asset?.url
				? {
						id: asset.id,
						file: asset.file,
						url: asset.url,
						start: matte.start / TICKS_PER_SECOND,
						end: matte.end / TICKS_PER_SECOND,
					}
				: null,
	};
}

function buildTrackNodes({
	tracks,
	placements,
	mediaMap,
	canvasSize,
	isPreview,
}: {
	tracks: TimelineTrack[];
	placements: Map<string, ClipPlacement>;
	mediaMap: Map<string, MediaAsset>;
	canvasSize: TCanvasSize;
	isPreview?: boolean;
}): AnyBaseNode[] {
	const nodes: AnyBaseNode[] = [];

	for (const track of tracks) {
		const elements = getVisibleSortedElements({ track });

		for (const element of elements) {
			if (element.type === "effect") {
				nodes.push(
					new EffectLayerNode({
						effectType: element.effectType,
						effectParams: element.params,
						grade: element.grade,
						timeOffset: element.startTime,
						duration: element.duration,
					}),
				);
				continue;
			}

			if (element.type === "video" || element.type === "image") {
				const mediaAsset = mediaMap.get(element.mediaId);
				if (!mediaAsset?.file || !mediaAsset?.url) {
					continue;
				}

				if (element.type === "video" && mediaAsset.type === "video") {
					nodes.push(
						new VideoNode({
							placement: placements.get(element.id),
							mediaId: mediaAsset.id,
							url: mediaAsset.url,
							file: mediaAsset.file,
							duration: element.duration,
							timeOffset: element.startTime,
							trimStart: element.trimStart,
							trimEnd: element.trimEnd,
							retime: element.retime,
							transform: buildTransformFromParams({ params: element.params }),
							animations: element.animations,
							opacity: readOpacityFromParams({ params: element.params }),
							blendMode: readBlendModeFromParams({ params: element.params }),
							effects: element.effects ?? [],
							masks: element.masks ?? [],
							grade: element.grade,
							crop: element.crop,
							cutout: buildCutout({ element, mediaMap }),
							animationIn: element.animationIn,
							animationOut: element.animationOut,
						}),
					);
				}
				if (element.type === "image" && mediaAsset.type === "image") {
					nodes.push(
						new ImageNode({
							placement: placements.get(element.id),
							url: mediaAsset.url,
							duration: element.duration,
							timeOffset: element.startTime,
							trimStart: element.trimStart,
							trimEnd: element.trimEnd,
							transform: buildTransformFromParams({ params: element.params }),
							animations: element.animations,
							opacity: readOpacityFromParams({ params: element.params }),
							blendMode: readBlendModeFromParams({ params: element.params }),
							effects: element.effects ?? [],
							masks: element.masks ?? [],
							grade: element.grade,
							crop: element.crop,
							cutout: buildCutout({ element, mediaMap }),
							animationIn: element.animationIn,
							animationOut: element.animationOut,
							...(isPreview && {
								maxSourceSize: PREVIEW_MAX_IMAGE_SIZE,
							}),
						}),
					);
				}
			}

			if (element.type === "text") {
				nodes.push(
					new TextNode({
						...element,
						transform: buildTransformFromParams({ params: element.params }),
						opacity: readOpacityFromParams({ params: element.params }),
						blendMode: readBlendModeFromParams({ params: element.params }),
						canvasCenter: { x: canvasSize.width / 2, y: canvasSize.height / 2 },
						canvasHeight: canvasSize.height,
						textBaseline: "middle",
						effects: element.effects ?? [],
					}),
				);
			}

			if (element.type === "sticker") {
				nodes.push(
					new StickerNode({
						stickerId: element.stickerId,
						intrinsicWidth: element.intrinsicWidth,
						intrinsicHeight: element.intrinsicHeight,
						duration: element.duration,
						timeOffset: element.startTime,
						trimStart: element.trimStart,
						trimEnd: element.trimEnd,
						transform: buildTransformFromParams({ params: element.params }),
						animations: element.animations,
						opacity: readOpacityFromParams({ params: element.params }),
						blendMode: readBlendModeFromParams({ params: element.params }),
						effects: element.effects ?? [],
						animationIn: element.animationIn,
						animationOut: element.animationOut,
					}),
				);
			}

			if (element.type === "graphic") {
				nodes.push(
					new GraphicNode({
						definitionId: element.definitionId,
						params: element.params,
						duration: element.duration,
						timeOffset: element.startTime,
						trimStart: element.trimStart,
						trimEnd: element.trimEnd,
						transform: buildTransformFromParams({ params: element.params }),
						animations: element.animations,
						opacity: readOpacityFromParams({ params: element.params }),
						blendMode: readBlendModeFromParams({ params: element.params }),
						effects: element.effects ?? [],
						masks: element.masks ?? [],
						animationIn: element.animationIn,
						animationOut: element.animationOut,
					}),
				);
			}
		}
	}

	return nodes;
}

function buildBlurBackgroundNodes({
	track,
	placements,
	mediaMap,
	blurIntensity,
}: {
	placements: Map<string, ClipPlacement>;
	track: TimelineTrack | undefined;
	mediaMap: Map<string, MediaAsset>;
	blurIntensity: number;
}): AnyBaseNode[] {
	if (!track) {
		return [];
	}

	const nodes: AnyBaseNode[] = [];
	const elements = getVisibleSortedElements({ track });

	for (const element of elements) {
		if (element.type !== "video" && element.type !== "image") {
			continue;
		}

		const mediaAsset = mediaMap.get(element.mediaId);
		if (
			!mediaAsset?.file ||
			!mediaAsset?.url ||
			(mediaAsset.type !== "video" && mediaAsset.type !== "image")
		) {
			continue;
		}

		nodes.push(
			new BlurBackgroundNode({
				placement: placements.get(element.id),
				mediaId: mediaAsset.id,
				url: mediaAsset.url,
				file: mediaAsset.file,
				mediaType: mediaAsset.type,
				duration: element.duration,
				timeOffset: element.startTime,
				trimStart: element.trimStart,
				trimEnd: element.trimEnd,
				retime: element.type === "video" ? element.retime : undefined,
				blurIntensity,
				grade: element.grade,
				crop: element.crop,
			}),
		);
	}

	return nodes;
}

export type BuildSceneParams = {
	canvasSize: TCanvasSize;
	tracks: SceneTracks;
	mediaAssets: MediaAsset[];
	duration: number;
	background: TBackground;
	isPreview?: boolean;
};

export function buildScene({
	canvasSize,
	tracks,
	mediaAssets,
	duration,
	background,
	isPreview,
}: BuildSceneParams) {
	const videoTracks = getVideoTracks({ tracks })
		.filter((track) => !track.hidden)
		.map((track) => ({
			track,
			transitions: getTrackTransitions({ elements: track.elements }),
		}));
	const placements = new Map(
		videoTracks.flatMap((entry) => [...buildClipPlacements(entry)]),
	);
	const isTransparent = isTransparentBackground({ background });
	const rootNode = new RootNode({
		duration,
		isTransparent,
		transitions: videoTracks.flatMap(({ transitions }) =>
			transitions.map(({ type, from, to, startTime, time, endTime }) => ({
				type,
				fromClipId: from.id,
				toClipId: to.id,
				startTime,
				cutTime: time,
				endTime,
			})),
		),
	});
	const mediaMap = new Map(mediaAssets.map((m) => [m.id, m]));

	const visibleTracks = [
		...tracks.overlay.filter((track) => !("hidden" in track && track.hidden)),
		...(!tracks.main.hidden ? [tracks.main] : []),
	];
	const orderedTracksBottomToTop = visibleTracks.slice().reverse();
	const mainTrack = tracks.main.hidden ? undefined : tracks.main;

	const allNodes = buildTrackNodes({
		tracks: orderedTracksBottomToTop,
		placements,
		mediaMap,
		canvasSize,
		isPreview,
	});

	if (background.type === "blur") {
		const blurNodes = buildBlurBackgroundNodes({
			track: mainTrack,
			placements,
			mediaMap,
			blurIntensity:
				background.blurIntensity ?? DEFAULT_BACKGROUND_BLUR_INTENSITY,
		});
		for (const node of blurNodes) {
			rootNode.add(node);
		}
	} else if (!isTransparent) {
		rootNode.add(new ColorNode({ color: background.color }));
	}

	for (const node of allNodes) {
		rootNode.add(node);
	}

	return rootNode;
}
