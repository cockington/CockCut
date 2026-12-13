"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import {
	ArrowRightDoubleIcon,
	Delete02Icon,
	PlusSignIcon,
} from "@hugeicons/core-free-icons";
import { useAssetsPanelStore } from "@/components/editor/panels/assets/assets-panel-store";
import { Button } from "@/components/ui/button";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import { Slider } from "@/components/ui/slider";
import { useEditor } from "@/editor/use-editor";
import { type TimelineTrack, timelineTimeToPixels } from "@/timeline";
import { getVideoTracks } from "@/timeline/video-tracks";
import {
	clampTransitionDuration,
	type ElementTransition,
	getMaxTransitionDuration,
	getTrackCuts,
	getTransitionDefinition,
	MIN_TRANSITION_SECONDS,
	type TrackCut,
} from "@/transitions";
import { cn } from "@/utils/ui";
import { mediaTimeFromSeconds, mediaTimeToSeconds } from "@/wasm";

type VideoClip = Extract<TimelineTrack, { type: "video" }>["elements"][number];

const MARKER_SIZE_PX = 18;
/** Below this, clips are too narrow for an "add" button not to cover them. */
const MIN_CLIP_WIDTH_FOR_ADD_PX = 36;

export function TransitionMarkers({
	track,
	zoomLevel,
}: {
	track: TimelineTrack;
	zoomLevel: number;
}) {
	// Follow live edits (trimming, the duration slider), not just saved state.
	const previewTracks = useEditor((e) => e.timeline.getPreviewTracks());
	if (track.type !== "video") return null;
	const previewTrack =
		previewTracks &&
		getVideoTracks({ tracks: previewTracks }).find(({ id }) => id === track.id);
	const { elements } = previewTrack ?? track;

	return getTrackCuts({ elements }).map((cut) => (
		<CutMarker
			key={cut.to.id}
			cut={cut}
			trackId={track.id}
			zoomLevel={zoomLevel}
		/>
	));
}

function CutMarker({
	cut,
	trackId,
	zoomLevel,
}: {
	cut: TrackCut<VideoClip>;
	trackId: string;
	zoomLevel: number;
}) {
	const editor = useEditor();
	const setActiveTab = useAssetsPanelStore((s) => s.setActiveTab);
	const left = timelineTimeToPixels({ time: cut.time, zoomLevel });
	const { transitionIn } = cut.to;

	const browseTransitions = () => {
		// The panel applies to the cut nearest the playhead, so aim it here.
		editor.playback.seek({ time: cut.time });
		setActiveTab("transitions");
	};

	if (!transitionIn) {
		const narrowest = timelineTimeToPixels({
			time: Math.min(cut.from.duration, cut.to.duration),
			zoomLevel,
		});
		if (narrowest < MIN_CLIP_WIDTH_FOR_ADD_PX) return null;
		return (
			<button
				type="button"
				aria-label="Add transition"
				title="Add transition"
				className="bg-background text-foreground absolute top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-sm border opacity-70 shadow-sm hover:opacity-100"
				style={{ left, width: MARKER_SIZE_PX, height: MARKER_SIZE_PX }}
				onMouseDown={(event) => event.stopPropagation()}
				onClick={browseTransitions}
			>
				<HugeiconsIcon icon={PlusSignIcon} className="size-3" />
			</button>
		);
	}

	const duration = clampTransitionDuration({
		duration: transitionIn.duration,
		from: cut.from,
		to: cut.to,
	});
	const name =
		getTransitionDefinition({ type: transitionIn.type })?.name ??
		"Unknown transition";

	return (
		<Popover>
			<PopoverTrigger asChild>
				<button
					type="button"
					aria-label={`Edit transition: ${name}`}
					title={name}
					className={cn(
						"absolute inset-y-0 flex -translate-x-1/2 items-center justify-center rounded-sm",
						"border border-white/70 bg-black/45 text-white hover:bg-black/60",
					)}
					style={{
						left,
						width: Math.max(
							MARKER_SIZE_PX,
							timelineTimeToPixels({ time: duration, zoomLevel }),
						),
					}}
					onMouseDown={(event) => event.stopPropagation()}
				>
					<HugeiconsIcon icon={ArrowRightDoubleIcon} className="size-4" />
				</button>
			</PopoverTrigger>
			<PopoverContent
				side="top"
				className="flex w-64 flex-col gap-3"
				onMouseDown={(event) => event.stopPropagation()}
			>
				<TransitionEditor
					name={name}
					transition={{ ...transitionIn, duration }}
					cut={cut}
					trackId={trackId}
					onReplace={browseTransitions}
				/>
			</PopoverContent>
		</Popover>
	);
}

function TransitionEditor({
	name,
	transition,
	cut,
	trackId,
	onReplace,
}: {
	name: string;
	transition: ElementTransition;
	cut: TrackCut<VideoClip>;
	trackId: string;
	onReplace: () => void;
}) {
	const editor = useEditor();
	const seconds = mediaTimeToSeconds({ time: transition.duration });
	const maxSeconds = mediaTimeToSeconds({
		time: getMaxTransitionDuration({ from: cut.from, to: cut.to }),
	});

	const previewDuration = (value: number) =>
		editor.timeline.previewElements({
			updates: [
				{
					trackId,
					elementId: cut.to.id,
					updates: {
						transitionIn: {
							...transition,
							duration: mediaTimeFromSeconds({ seconds: value }),
						},
					},
				},
			],
		});

	const applyToAll = () => {
		const track = getVideoTracks({
			tracks: editor.scenes.getActiveScene().tracks,
		}).find(({ id }) => id === trackId);
		if (!track) return;
		editor.timeline.setTransitions({
			trackId,
			transitions: getTrackCuts({ elements: track.elements }).map(({ to }) => ({
				elementId: to.id,
				transition,
			})),
		});
	};

	const remove = () =>
		editor.timeline.setTransitions({
			trackId,
			transitions: [{ elementId: cut.to.id, transition: null }],
		});

	return (
		<>
			<div className="flex items-center justify-between">
				<span className="text-sm font-medium">{name}</span>
				<Button
					variant="ghost"
					size="icon"
					aria-label="Remove transition"
					onClick={remove}
				>
					<HugeiconsIcon icon={Delete02Icon} />
				</Button>
			</div>
			<div className="flex items-center gap-3">
				<Slider
					aria-label="Transition duration"
					min={Math.min(MIN_TRANSITION_SECONDS, maxSeconds)}
					max={maxSeconds}
					step={0.05}
					value={[seconds]}
					onValueChange={([value]) => previewDuration(value)}
					onValueCommit={() => editor.timeline.commitPreview()}
				/>
				<span className="text-muted-foreground w-10 shrink-0 text-right text-xs tabular-nums">
					{seconds.toFixed(2)}s
				</span>
			</div>
			<div className="flex gap-2">
				<Button
					variant="secondary"
					size="sm"
					className="flex-1"
					onClick={onReplace}
				>
					Replace
				</Button>
				<Button
					variant="secondary"
					size="sm"
					className="flex-1"
					onClick={applyToAll}
				>
					Apply to all
				</Button>
			</div>
		</>
	);
}
