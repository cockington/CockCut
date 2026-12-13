import { findNearestClip } from "@/clip-animations";
import type { EditorCore } from "@/core";
import type {
	EffectElement,
	ElementRef,
	ImageElement,
	SceneTracks,
	TimelineElement,
	VideoElement,
} from "@/timeline";
import { getVideoTracks } from "@/timeline/video-tracks";
import { GRADE_LAYER_TYPE } from "./grade";
import type { Grade } from "./types";

export const ADJUST_TAB_ID = "adjust";

export const NO_GRADE_TARGET_MESSAGE =
	"Colors go on a video or photo. Add one to the timeline first.";

/** What can have its colours changed. */
export type GradableElement = VideoElement | ImageElement | EffectElement;

export function isGradable(
	element: TimelineElement,
): element is GradableElement {
	return (
		element.type === "video" ||
		element.type === "image" ||
		(element.type === "effect" && element.effectType === GRADE_LAYER_TYPE)
	);
}

function findGradable({
	tracks,
	trackId,
	elementId,
}: ElementRef & { tracks: SceneTracks }): GradableElement | undefined {
	const elements: TimelineElement[] =
		[tracks.main, ...tracks.overlay].find(({ id }) => id === trackId)
			?.elements ?? [];
	return elements.find(
		(element): element is GradableElement =>
			element.id === elementId && isGradable(element),
	);
}

/** The selected clips and adjustment layers, or else the clip at the playhead. */
export function getGradeTargets({
	editor,
}: {
	editor: EditorCore;
}): ElementRef[] {
	const { tracks } = editor.scenes.getActiveScene();
	const selected = editor.selection
		.getSelectedElements()
		.filter((ref) => findGradable({ tracks, ...ref }) !== undefined);
	if (selected.length > 0) return selected;
	const nearest = findNearestClip({
		tracks: getVideoTracks({ tracks }),
		time: editor.playback.getCurrentTime(),
	});
	return nearest
		? [{ trackId: nearest.trackId, elementId: nearest.clip.id }]
		: [];
}

/** Puts a filter on clips, keeping the rest of their adjustments. */
export function applyFilter({
	editor,
	clips,
	type,
}: {
	editor: EditorCore;
	clips: ElementRef[];
	type: string;
}): void {
	const { tracks } = editor.scenes.getActiveScene();
	editor.timeline.updateElements({
		updates: clips.flatMap(({ trackId, elementId }) => {
			const element = findGradable({ tracks, trackId, elementId });
			if (!element) return [];
			const grade: Grade = { ...element.grade, filter: { type, amount: 1 } };
			return [{ trackId, elementId, patch: { grade } }];
		}),
	});
}

/** Gives every video and photo the same colours. Returns how many there are. */
export function applyGradeToAllClips({
	editor,
	grade,
}: {
	editor: EditorCore;
	grade: Grade | undefined;
}): number {
	const updates = getVideoTracks({
		tracks: editor.scenes.getActiveScene().tracks,
	}).flatMap((track) =>
		track.elements.map((element) => ({
			trackId: track.id,
			elementId: element.id,
			patch: { grade },
		})),
	);
	editor.timeline.updateElements({ updates });
	return updates.length;
}
