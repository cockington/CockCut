import { toast } from "sonner";
import { create } from "zustand";
import type { EditorCore } from "@/core";
import { processMediaAssets } from "@/media/processing";
import type { MediaAsset } from "@/media/types";
import type { ElementRef, ImageElement } from "@/timeline";
import { DEFAULT_NEW_ELEMENT_DURATION } from "@/timeline/creation";
import { buildElementFromMedia } from "@/timeline/element-utils";
import { getVideoTracks } from "@/timeline/video-tracks";
import { isAbort } from "./client";

/** The picture being made. It outlives the panel, so switching tabs is fine. */
interface PhotoJobStore {
	job: { label: string; controller: AbortController } | null;
}

export const usePhotoJobStore = create<PhotoJobStore>()(() => ({ job: null }));

export interface PhotoTarget {
	ref: ElementRef;
	element: ImageElement;
	asset: MediaAsset;
}

/** The selected photo, or else the one at the playhead. */
export function getPhotoTarget({
	editor,
}: {
	editor: EditorCore;
}): PhotoTarget | null {
	const time = editor.playback.getCurrentTime();
	const photos = getVideoTracks({
		tracks: editor.scenes.getActiveScene().tracks,
	}).flatMap((track) =>
		track.elements.flatMap((element) => {
			if (element.type !== "image") return [];
			const asset = editor.media
				.getAssets()
				.find(({ id }) => id === element.mediaId);
			return asset
				? [
						{
							ref: { trackId: track.id, elementId: element.id },
							element,
							asset,
						},
					]
				: [];
		}),
	);
	const selected = editor.selection.getSelectedElements();
	if (selected.length > 0) {
		return (
			photos.find(({ ref }) =>
				selected.some(({ elementId }) => elementId === ref.elementId),
			) ?? null
		);
	}
	return (
		photos.find(
			({ element }) =>
				element.startTime <= time &&
				time < element.startTime + element.duration,
		) ?? null
	);
}

const EXTENSIONS: Record<string, string> = {
	"image/jpeg": "jpg",
	"image/webp": "webp",
};

/**
 * Makes a picture and adds it to Media, then swaps it in for a photo or puts it
 * at the playhead. The original photo stays in Media.
 */
export async function runPhotoJob({
	editor,
	label,
	name,
	target,
	make,
}: {
	editor: EditorCore;
	label: string;
	name: string;
	target: PhotoTarget | null;
	make: (args: { signal: AbortSignal }) => Promise<Blob>;
}): Promise<void> {
	if (usePhotoJobStore.getState().job) return;
	const controller = new AbortController();
	const projectId = editor.project.getActive().metadata.id;
	usePhotoJobStore.setState({ job: { label, controller } });
	try {
		const picture = await make({ signal: controller.signal });
		if (editor.project.getActiveOrNull()?.metadata.id !== projectId) {
			toast.info("The picture was dropped because you left the project");
			return;
		}
		const type = picture.type.startsWith("image/") ? picture.type : "image/png";
		const file = new File([picture], `${name}.${EXTENSIONS[type] ?? "png"}`, {
			type,
		});
		const [processed] = await processMediaAssets({ files: [file] });
		if (!processed) return;
		const asset = await editor.media.addMediaAsset({
			projectId,
			asset: processed,
		});
		if (!asset) return;

		const isTargetThere =
			target &&
			getVideoTracks({ tracks: editor.scenes.getActiveScene().tracks }).some(
				({ elements }) =>
					elements.some(({ id }) => id === target.ref.elementId),
			);
		if (isTargetThere) {
			editor.timeline.updateElements({
				updates: [
					{ ...target.ref, patch: { mediaId: asset.id, name: asset.name } },
				],
			});
			toast.success("Photo changed", {
				description: "Undo brings the old one back. Both are in Media.",
			});
		} else if (target) {
			toast.success("The new photo is in Media");
		} else {
			editor.timeline.insertElement({
				placement: { mode: "auto" },
				element: buildElementFromMedia({
					mediaId: asset.id,
					mediaType: "image",
					name: asset.name,
					duration: DEFAULT_NEW_ELEMENT_DURATION,
					startTime: editor.playback.getCurrentTime(),
				}),
			});
			toast.success("Picture added");
		}
	} catch (error) {
		if (isAbort(error)) return;
		console.error("AI picture failed:", error);
		toast.error("The picture didn't work", {
			description: error instanceof Error ? error.message : undefined,
			duration: 10_000,
		});
	} finally {
		usePhotoJobStore.setState({ job: null });
	}
}
