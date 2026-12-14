import { toast } from "sonner";
import { create } from "zustand";
import type { EditorCore } from "@/core";
import type { MediaAsset } from "@/media/types";
import { cutoutService } from "@/services/cutout/service";
import { getSourceSpan } from "@/speed/change-speed";
import {
	type ElementRef,
	findTrackInSceneTracks,
	type ImageElement,
	type VideoElement,
} from "@/timeline";
import { TICKS_PER_SECOND } from "@/wasm";
import { makePhotoMatte, makeVideoMatte } from "./make-matte";
import { MATTE_NAME } from "./matte-files";
import { cleanCutout, getUsableMatte } from "./settings";
import type { Cutout, CutoutMatte, CutoutModelId } from "./types";

export type CuttableElement = VideoElement | ImageElement;

/** Cut a little more than is seen, for transitions and small trims. */
const MARGIN = TICKS_PER_SECOND;

/** The clip being cut out. It outlives the panel, so picking another is fine. */
export const useCutoutJobStore = create<{
	job: {
		elementId: string;
		step: "loading" | "cutting";
		/** In percent. */
		progress: number;
		/** Once there is enough to go by. */
		secondsLeft: number | null;
		controller: AbortController;
	} | null;
}>()(() => ({ job: null }));

export function findCuttable({
	editor,
	trackId,
	elementId,
}: ElementRef & { editor: EditorCore }): CuttableElement | null {
	const element = findTrackInSceneTracks({
		tracks: editor.scenes.getActiveScene().tracks,
		trackId,
	})?.elements.find(({ id }) => id === elementId);
	return element?.type === "video" || element?.type === "image"
		? element
		: null;
}

/** Changes how a clip is cut out, as one step or only to try it. */
export function setCutout({
	editor,
	trackId,
	elementId,
	changes,
	isPreview = false,
}: ElementRef & {
	editor: EditorCore;
	changes: Partial<Cutout>;
	isPreview?: boolean;
}): void {
	const element = findCuttable({ editor, trackId, elementId });
	if (!element) return;
	const cutout = cleanCutout({ ...element.cutout, ...changes });
	if (isPreview) {
		editor.timeline.previewElements({
			updates: [{ trackId, elementId, updates: { cutout } }],
		});
		return;
	}
	editor.timeline.discardPreview();
	editor.timeline.updateElements({
		updates: [{ trackId, elementId, patch: { cutout } }],
	});
}

/** Null while it's too early to tell. */
function getSecondsLeft({
	startedAt,
	progress,
}: {
	startedAt: number;
	progress: number;
}): number | null {
	const elapsed = (performance.now() - startedAt) / 1000;
	if (elapsed < 4 || progress < 1) return null;
	return (elapsed * (100 - progress)) / progress;
}

/** The part of the file that a clip shows, in ticks. */
const getShownPart = (element: CuttableElement) =>
	element.type === "image"
		? { start: 0, end: 0 }
		: {
				start: element.trimStart,
				end: element.trimStart + getSourceSpan({ element }),
			};

/** Whether a clip shows something that wasn't cut out, or another file. */
export function isMatteOutdated({
	element,
}: {
	element: CuttableElement;
}): boolean {
	if (!element.cutout?.matte) return false;
	const matte = getUsableMatte(element);
	if (!matte) return true;
	if (element.type === "image") return false;
	const { start, end } = getShownPart(element);
	const slack = TICKS_PER_SECOND / 20;
	return start < matte.start - slack || end > matte.end + slack;
}

/** A matte of any clip that already has what this one needs. */
function findKnownMatte({
	editor,
	element,
	model,
}: {
	editor: EditorCore;
	element: CuttableElement;
	model: CutoutModelId;
}): CutoutMatte | null {
	const assets = new Set(editor.media.getAssets().map(({ id }) => id));
	for (const scene of editor.scenes.getScenes()) {
		for (const track of [scene.tracks.main, ...scene.tracks.overlay]) {
			for (const other of track.elements) {
				if (other.type !== "video" && other.type !== "image") continue;
				const matte = other.cutout?.matte;
				if (
					matte?.model === model &&
					assets.has(matte.assetId) &&
					!isMatteOutdated({ element: { ...element, cutout: { matte } } })
				) {
					return matte;
				}
			}
		}
	}
	return null;
}

/** Keeps a matte with the project's files, out of sight. */
export async function saveMatte({
	editor,
	projectId,
	source,
	blob,
}: {
	editor: EditorCore;
	projectId: string;
	/** What it's as large as. */
	source: { width?: number; height?: number };
	blob: Blob;
}): Promise<MediaAsset | null> {
	const isVideo = blob.type.startsWith("video/");
	const name = `${MATTE_NAME}.${isVideo ? "mp4" : "png"}`;
	const file = new File([blob], name, { type: blob.type });
	return editor.media.addMediaAsset({
		projectId,
		asset: {
			name,
			type: isVideo ? "video" : "image",
			file,
			url: URL.createObjectURL(file),
			width: source.width,
			height: source.height,
			hasAudio: false,
			// Kept out of the Media panel.
			ephemeral: true,
		},
	});
}

/** Takes the background away from a clip, with a model on this device. */
export async function cutOut({
	editor,
	model,
	...ref
}: ElementRef & { editor: EditorCore; model: CutoutModelId }): Promise<void> {
	if (useCutoutJobStore.getState().job) return;
	const element = findCuttable({ editor, ...ref });
	const asset = editor.media
		.getAssets()
		.find(({ id }) => id === element?.mediaId);
	if (!element || !asset) return;

	const known = findKnownMatte({ editor, element, model });
	if (known) {
		setCutout({ editor, ...ref, changes: { matte: known, isOff: false } });
		return;
	}

	const controller = new AbortController();
	const { signal } = controller;
	const projectId = editor.project.getActive().metadata.id;
	let shown = -1;
	let startedAt = performance.now();
	const report = ({
		step,
		progress,
	}: {
		step: "loading" | "cutting";
		progress: number;
	}) => {
		if (Math.floor(progress) === shown) return;
		shown = Math.floor(progress);
		useCutoutJobStore.setState({
			job: {
				elementId: ref.elementId,
				step,
				progress: shown,
				secondsLeft: getSecondsLeft({ startedAt, progress }),
				controller,
			},
		});
	};
	report({ step: "loading", progress: 0 });
	try {
		await cutoutService.load({
			model,
			signal,
			onProgress: (progress) => report({ step: "loading", progress }),
		});
		shown = -1;
		startedAt = performance.now();
		report({ step: "cutting", progress: 0 });
		const onProgress = (progress: number) =>
			report({ step: "cutting", progress: progress * 100 });

		const part = getShownPart(element);
		const total =
			element.type === "video"
				? (element.sourceDuration ?? (asset.duration ?? 0) * TICKS_PER_SECOND)
				: 0;
		const start = Math.round(Math.max(0, part.start - MARGIN));
		const end = Math.round(Math.min(total || part.end, part.end + MARGIN));
		const blob =
			element.type === "image"
				? await makePhotoMatte({ file: asset.file, model, signal, onProgress })
				: await makeVideoMatte({
						file: asset.file,
						model,
						start: start / TICKS_PER_SECOND,
						end: end / TICKS_PER_SECOND,
						signal,
						onProgress,
					});
		if (editor.project.getActiveOrNull()?.metadata.id !== projectId) {
			toast.info("The cutout was dropped because you left the project");
			return;
		}
		const current = findCuttable({ editor, ...ref });
		if (current?.mediaId !== element.mediaId) {
			toast.info("The clip changed meanwhile, so it wasn't cut out");
			return;
		}
		const saved = await saveMatte({ editor, projectId, source: asset, blob });
		if (!saved) return;
		setCutout({
			editor,
			...ref,
			changes: {
				isOff: false,
				matte: {
					model,
					assetId: saved.id,
					mediaId: element.mediaId,
					start: element.type === "image" ? 0 : start,
					end: element.type === "image" ? 0 : end,
				},
			},
		});
	} catch (error) {
		if (signal.aborted) return;
		console.error("Cutting out failed:", error);
		toast.error("Couldn't cut this out", {
			description: error instanceof Error ? error.message : undefined,
			duration: 10_000,
		});
	} finally {
		useCutoutJobStore.setState({ job: null });
	}
}
