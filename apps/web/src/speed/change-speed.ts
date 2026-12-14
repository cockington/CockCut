import type { EditorCore } from "@/core";
import { TracksSnapshotCommand } from "@/commands/timeline/tracks-snapshot";
import { frameRateToFloat } from "@/fps/utils";
import { getSourceSpanAtClipTime } from "@/retime";
import {
	findTrackInSceneTracks,
	updateElementInSceneTracks,
	type AudioElement,
	type ElementRef,
	type RetimeConfig,
	type SceneTracks,
	type TimelineElement,
	type VideoElement,
} from "@/timeline";
import { applyElementUpdate } from "@/timeline/update-pipeline";
import {
	addMediaTime,
	maxMediaTime,
	type MediaTime,
	roundMediaTime,
	TICKS_PER_SECOND,
} from "@/wasm";

/** How much footage a clip plays, whatever its speed. */
export function getSourceSpan({
	element: { sourceDuration, trimStart, trimEnd, duration, retime },
}: {
	element: VideoElement | AudioElement;
}): number {
	return sourceDuration === undefined
		? getSourceSpanAtClipTime({ clipTime: duration, retime })
		: sourceDuration - trimStart - trimEnd;
}

/**
 * Gives a clip another speed. What comes after it on the track stays attached
 * if it was, and is pushed along if it's in the way.
 */
export function changeSpeed({
	tracks,
	trackId,
	elementId,
	retime,
	minDuration,
	closeGaps = true,
}: ElementRef & {
	tracks: SceneTracks;
	retime: RetimeConfig | undefined;
	/** One frame: a clip can't get any shorter. */
	minDuration: MediaTime;
	/** Off while something else closes them. */
	closeGaps?: boolean;
}): SceneTracks {
	const track = findTrackInSceneTracks({ tracks, trackId });
	const element = track?.elements.find(({ id }) => id === elementId);
	if (!track || !element) return tracks;

	const updated = applyElementUpdate({
		element,
		patch: { retime },
		context: { tracks, trackId },
	});
	const next = {
		...updated,
		duration: maxMediaTime({ a: updated.duration, b: minDuration }),
	};
	const oldEnd = element.startTime + element.duration;
	const newEnd = next.startTime + next.duration;
	const later = track.elements.filter(
		({ id, startTime }) => id !== elementId && startTime >= oldEnd,
	);
	const firstLater = Math.min(...later.map(({ startTime }) => startTime));
	const wasAttached = firstLater === oldEnd;
	const shift =
		wasAttached && (closeGaps || newEnd > oldEnd)
			? newEnd - oldEnd
			: Math.max(0, newEnd - firstLater);

	let result = updateElementInSceneTracks({
		tracks,
		trackId,
		elementId,
		update: () => next,
	});
	if (shift === 0 || later.length === 0) return result;
	for (const { id } of later) {
		result = updateElementInSceneTracks({
			tracks: result,
			trackId,
			elementId: id,
			update: (other) => ({
				...other,
				startTime: addMediaTime({
					a: other.startTime,
					b: roundMediaTime({ time: shift }),
				}),
			}),
		});
	}
	return result;
}

function changeInEditor({
	editor,
	...change
}: ElementRef & {
	editor: EditorCore;
	tracks: SceneTracks;
	retime: RetimeConfig | undefined;
}): SceneTracks {
	const { fps } = editor.project.getActive().settings;
	return changeSpeed({
		...change,
		minDuration: roundMediaTime({
			time: TICKS_PER_SECOND / frameRateToFloat(fps),
		}),
		closeGaps: !editor.command.isRippleEnabled,
	});
}

/** Shows a speed while it's being dragged. `applySpeed` makes it stay. */
export function previewSpeed({
	editor,
	...change
}: ElementRef & {
	editor: EditorCore;
	retime: RetimeConfig | undefined;
}): void {
	const before = editor.scenes.getActiveScene().tracks;
	const after = changeInEditor({ editor, tracks: before, ...change });
	const list = (tracks: SceneTracks): TimelineElement[] =>
		findTrackInSceneTracks({ tracks, trackId: change.trackId })?.elements ?? [];
	const old = new Map(list(before).map((element) => [element.id, element]));
	editor.timeline.previewElements({
		updates: list(after)
			// The ones put back where they were still need saying so.
			.filter(
				(element) =>
					element.id === change.elementId ||
					element.startTime >= (old.get(change.elementId)?.startTime ?? 0),
			)
			.map((element) => ({
				trackId: change.trackId,
				elementId: element.id,
				updates:
					element.id === change.elementId
						? { retime: change.retime, duration: element.duration }
						: { startTime: element.startTime },
			})),
	});
}

export function applySpeed({
	editor,
	...change
}: ElementRef & {
	editor: EditorCore;
	retime: RetimeConfig | undefined;
}): void {
	const before = editor.scenes.getActiveScene().tracks;
	editor.command.execute({
		command: new TracksSnapshotCommand({
			before,
			after: changeInEditor({ editor, tracks: before, ...change }),
		}),
	});
}
