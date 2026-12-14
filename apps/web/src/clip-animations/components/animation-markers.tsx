"use client";

import { ArrowLeft01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import {
	ANIMATION_FIELDS,
	type AnimationSide,
	type ClipAnimation,
	getAnimationDurations,
	getClipAnimationDefinition,
	getMaxAnimationDuration,
	MIN_ANIMATION_SECONDS,
} from "@/clip-animations";
import { useAssetsPanelStore } from "@/components/editor/panels/assets/assets-panel-store";
import { Popover, PopoverTrigger } from "@/components/ui/popover";
import { useEditor } from "@/editor/use-editor";
import { getTextAnimationDefinition } from "@/text-styles/animations";
import { getTextTracks } from "@/text-styles/targets";
import {
	type SceneTracks,
	type TimelineTrack,
	timelineTimeToPixels,
} from "@/timeline";
import { getAnimatableTracks } from "@/timeline/video-tracks";
import { LookEditor } from "@/transitions/components/look-editor";
import { cn } from "@/utils/ui";
import { mediaTimeFromSeconds, mediaTimeToSeconds } from "@/wasm";

type AnimatedTrack = Extract<
	TimelineTrack,
	{ type: "video" | "text" | "graphic" }
>;
type AnimatedElement = AnimatedTrack["elements"][number];

const MIN_MARKER_WIDTH_PX = 16;

/** A strip along the bottom of a clip for each end that is animated. */
export function AnimationMarkers({
	track,
	zoomLevel,
}: {
	track: TimelineTrack;
	zoomLevel: number;
}) {
	// Follow live edits (trimming, the duration slider), not just saved state.
	const previewTracks = useEditor((e) => e.timeline.getPreviewTracks());
	if (
		track.type !== "video" &&
		track.type !== "text" &&
		track.type !== "graphic"
	) {
		return null;
	}
	const previewTrack =
		previewTracks &&
		findAnimatedTrack({ tracks: previewTracks, trackId: track.id });
	const elements: AnimatedElement[] = (previewTrack ?? track).elements;

	return elements.flatMap((clip) =>
		(["in", "out"] as const).map((side) => {
			const animation = clip[ANIMATION_FIELDS[side]];
			return (
				animation && (
					<AnimationMarker
						key={`${clip.id}:${side}`}
						clip={clip}
						side={side}
						animation={animation}
						trackId={track.id}
						zoomLevel={zoomLevel}
					/>
				)
			);
		}),
	);
}

function findAnimatedTrack({
	tracks,
	trackId,
}: {
	tracks: SceneTracks;
	trackId: string;
}): AnimatedTrack | undefined {
	return [
		...getAnimatableTracks({ tracks }),
		...getTextTracks({ tracks }),
	].find(({ id }) => id === trackId);
}

function AnimationMarker({
	clip,
	side,
	animation,
	trackId,
	zoomLevel,
}: {
	clip: AnimatedElement;
	side: AnimationSide;
	animation: ClipAnimation;
	trackId: string;
	zoomLevel: number;
}) {
	const editor = useEditor();
	const setActiveTab = useAssetsPanelStore((s) => s.setActiveTab);
	const setAnimationSide = useAssetsPanelStore((s) => s.setAnimationSide);
	const setTextPanel = useAssetsPanelStore((s) => s.setTextPanel);

	const duration = getAnimationDurations(clip)[side];
	const isText = clip.type === "text";
	const isLow = isText || clip.type === "sticker" || clip.type === "graphic";
	const definition = isText
		? getTextAnimationDefinition({ side, type: animation.type })
		: getClipAnimationDefinition({ side, type: animation.type });
	const name = definition?.name ?? "Unknown animation";
	const noun = `${side} animation`;
	const field = ANIMATION_FIELDS[side];
	const clipRef = { trackId, elementId: clip.id };

	const start = timelineTimeToPixels({ time: clip.startTime, zoomLevel });
	const clipWidth = timelineTimeToPixels({ time: clip.duration, zoomLevel });
	const width = Math.min(
		clipWidth / 2,
		Math.max(
			MIN_MARKER_WIDTH_PX,
			timelineTimeToPixels({ time: duration, zoomLevel }),
		),
	);

	const previewDuration = (seconds: number) =>
		editor.timeline.previewElements({
			updates: [
				{
					...clipRef,
					updates: {
						[field]: {
							...animation,
							duration: mediaTimeFromSeconds({ seconds }),
						},
					},
				},
			],
		});

	const replace = () => {
		// The panel applies to the selected clips.
		editor.selection.setSelectedElements({ elements: [clipRef] });
		if (isText) {
			setTextPanel(side);
			setActiveTab("text");
			return;
		}
		setAnimationSide(side);
		setActiveTab("animations");
	};

	const applyToAll = () => {
		const track = findAnimatedTrack({
			tracks: editor.scenes.getActiveScene().tracks,
			trackId,
		});
		if (!track) return;
		editor.timeline.setClipAnimation({
			clips: track.elements.map(({ id }) => ({ trackId, elementId: id })),
			side,
			animation: { ...animation, duration },
		});
	};

	return (
		<Popover>
			<PopoverTrigger asChild>
				<button
					type="button"
					aria-label={`Edit ${noun}: ${name}`}
					title={name}
					className={cn(
						"absolute bottom-0 flex items-center bg-black/55 text-white hover:bg-black/75",
						// These tracks are low, and what's written has to stay readable.
						isLow ? "h-2" : "h-3.5",
						side === "in"
							? "justify-start rounded-tr-sm"
							: "justify-end rounded-tl-sm",
					)}
					style={{
						left: side === "in" ? start : start + clipWidth - width,
						width,
					}}
					onMouseDown={(event) => event.stopPropagation()}
				>
					<HugeiconsIcon
						icon={side === "in" ? ArrowRight01Icon : ArrowLeft01Icon}
						className={cn("shrink-0", isLow ? "size-2" : "size-3")}
					/>
				</button>
			</PopoverTrigger>
			<LookEditor
				name={name}
				noun={noun}
				seconds={mediaTimeToSeconds({ time: duration })}
				minSeconds={MIN_ANIMATION_SECONDS}
				maxSeconds={mediaTimeToSeconds({
					time: getMaxAnimationDuration({ side, clip }),
				})}
				onDurationChange={previewDuration}
				onDurationCommit={() => editor.timeline.commitPreview()}
				onReplace={replace}
				onApplyToAll={applyToAll}
				onRemove={() =>
					editor.timeline.setClipAnimation({
						clips: [clipRef],
						side,
						animation: null,
					})
				}
			/>
		</Popover>
	);
}
