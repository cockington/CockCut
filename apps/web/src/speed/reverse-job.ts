import { toast } from "sonner";
import { create } from "zustand";
import type { EditorCore } from "@/core";
import { processMediaAssets } from "@/media/processing";
import { reverseMedia } from "@/media/reverse";
import {
	findTrackInSceneTracks,
	type ElementRef,
	type TimelineElement,
	type UploadAudioElement,
	type VideoElement,
} from "@/timeline";
import {
	addMediaTime,
	type MediaTime,
	roundMediaTime,
	TICKS_PER_SECOND,
	ZERO_MEDIA_TIME,
} from "@/wasm";
import { getSourceSpan } from "./change-speed";

type ReversibleElement = VideoElement | UploadAudioElement;

/** The clip being turned around. It outlives the panel, so picking another clip is fine. */
interface ReverseJobStore {
	job: {
		elementId: string;
		progress: number;
		controller: AbortController;
	} | null;
}

export const useReverseJobStore = create<ReverseJobStore>()(() => ({
	job: null,
}));

/** Reversed files made since the page opened, to not make one twice. */
const made = new Map<string, string>();

export function isReversible(
	element: TimelineElement,
): element is ReversibleElement {
	return (
		element.type === "video" ||
		(element.type === "audio" && element.sourceType === "upload")
	);
}

const findElement = ({
	editor,
	trackId,
	elementId,
}: ElementRef & { editor: EditorCore }) => {
	const element = findTrackInSceneTracks({
		tracks: editor.scenes.getActiveScene().tracks,
		trackId,
	})?.elements.find(({ id }) => id === elementId);
	return element && isReversible(element) ? element : null;
};

/** Beat marks counted from the other end, without those that fall off. */
const turnBeats = ({
	beats,
	end,
	from,
	to,
}: {
	beats: number[] | undefined;
	end: number;
	from: number;
	to: number;
}) =>
	beats
		?.map((beat) => Math.round(end - beat))
		.filter((beat) => beat >= from && beat <= to)
		.reverse();

/**
 * Plays a clip backwards, from a copy that is written that way: no decoder can
 * go back through a video fast enough. The speed stays as it is.
 */
export async function reverseClip({
	editor,
	...ref
}: ElementRef & { editor: EditorCore }): Promise<void> {
	if (useReverseJobStore.getState().job) return;
	const element = findElement({ editor, ...ref });
	if (!element) return;
	const asset = editor.media
		.getAssets()
		.find(({ id }) => id === element.mediaId);
	if (!asset) return;

	const span = roundMediaTime({ time: getSourceSpan({ element }) });
	const key = [element.mediaId, element.trimStart, span].join(":");
	const { trimStart, trimEnd, sourceDuration, mediaId } = element;

	/** Only if the clip is still the one that was asked for. */
	const swap = (reversedId: string) => {
		const current = findElement({ editor, ...ref });
		if (
			current?.mediaId !== mediaId ||
			current.trimStart !== trimStart ||
			roundMediaTime({ time: getSourceSpan({ element: current }) }) !== span
		) {
			return false;
		}
		editor.timeline.updateElements({
			updates: [
				{
					...ref,
					patch: {
						mediaId: reversedId,
						trimStart: ZERO_MEDIA_TIME,
						trimEnd: ZERO_MEDIA_TIME,
						sourceDuration: span,
						reversedFrom: { mediaId, trimStart, trimEnd, sourceDuration },
						beats: turnBeats({
							beats: current.beats,
							end: trimStart + span,
							from: 0,
							to: span,
						}),
					},
				},
			],
		});
		return true;
	};

	const known = made.get(key);
	if (known && editor.media.getAssets().some(({ id }) => id === known)) {
		swap(known);
		return;
	}

	const controller = new AbortController();
	const projectId = editor.project.getActive().metadata.id;
	const report = (progress: number) =>
		useReverseJobStore.setState({
			job: { elementId: ref.elementId, progress, controller },
		});
	report(0);
	try {
		let shown = 0;
		const blob = await reverseMedia({
			type: element.type,
			file: asset.file,
			start: trimStart / TICKS_PER_SECOND,
			duration: span / TICKS_PER_SECOND,
			signal: controller.signal,
			onProgress: (progress) => {
				if (progress - shown < 0.01) return;
				shown = progress;
				report(progress);
			},
		});
		if (editor.project.getActiveOrNull()?.metadata.id !== projectId) {
			toast.info("The reversed clip was dropped because you left the project");
			return;
		}
		const extension = blob.type.includes("webm")
			? "webm"
			: element.type === "audio"
				? "wav"
				: "mp4";
		const name = asset.name.replace(/\.[^.]+$/, "");
		const [processed] = await processMediaAssets({
			files: [
				new File([blob], `${name} (reversed).${extension}`, {
					type: blob.type.split(";")[0],
				}),
			],
		});
		if (!processed) return;
		const added = await editor.media.addMediaAsset({
			projectId,
			asset: processed,
		});
		if (!added) return;
		made.set(key, added.id);
		if (!swap(added.id)) {
			toast.info("The clip changed meanwhile", {
				description: "The reversed version is in Media.",
			});
		}
	} catch (error) {
		if (controller.signal.aborted) return;
		console.error("Reversing failed:", error);
		toast.error("Couldn't reverse the clip", {
			description: error instanceof Error ? error.message : undefined,
		});
	} finally {
		useReverseJobStore.setState({ job: null });
	}
}

/** Back to the file it came from, minus what was trimmed off since. */
export function playForwards({
	editor,
	...ref
}: ElementRef & { editor: EditorCore }): void {
	const element = findElement({ editor, ...ref });
	const origin = element?.reversedFrom;
	if (!element || !origin) return;
	if (!editor.media.getAssets().some(({ id }) => id === origin.mediaId)) {
		toast.error("The original file isn't in Media anymore");
		return;
	}
	const add = (a: MediaTime, b: MediaTime) => addMediaTime({ a, b });
	editor.timeline.updateElements({
		updates: [
			{
				...ref,
				patch: {
					mediaId: origin.mediaId,
					// What is at the end now was at the start.
					trimStart: add(origin.trimStart, element.trimEnd),
					trimEnd: add(origin.trimEnd, element.trimStart),
					sourceDuration: origin.sourceDuration,
					reversedFrom: undefined,
					beats: turnBeats({
						beats: element.beats,
						end: origin.trimStart + (element.sourceDuration ?? 0),
						from: origin.trimStart,
						to: origin.trimStart + (element.sourceDuration ?? 0),
					}),
				},
			},
		],
	});
}
