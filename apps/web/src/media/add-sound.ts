import { encodeWavFile } from "@/audio/wav";
import type { EditorCore } from "@/core";
import { processMediaAssets } from "@/media/processing";
import type { MediaAsset } from "@/media/types";
import { toElementDurationTicks } from "@/timeline/creation";
import { buildElementFromMedia } from "@/timeline/element-utils";
import type { MediaTime } from "@/wasm";

/** Saves a sound the app made to Media. Null when it couldn't be. */
export async function addSoundToMedia({
	editor,
	channels,
	sampleRate,
	name,
}: {
	editor: EditorCore;
	channels: Float32Array[];
	sampleRate: number;
	/** Without an ending. */
	name: string;
}): Promise<MediaAsset | null> {
	const projectId = editor.project.getActive().metadata.id;
	const [asset] = await processMediaAssets({
		files: [
			encodeWavFile({
				channels,
				sampleRate,
				name: `${name.replace(/[\\/:*?"<>|\n]/g, " ").trim() || "Sound"}.wav`,
			}),
		],
	});
	if (!asset || editor.project.getActiveOrNull()?.metadata.id !== projectId) {
		return null;
	}
	return editor.media.addMediaAsset({ projectId, asset });
}

/** Puts a sound from Media on an audio track that is free there. */
export function insertSound({
	editor,
	asset,
	startTime,
}: {
	editor: EditorCore;
	asset: MediaAsset;
	startTime: MediaTime;
}): void {
	editor.timeline.insertElement({
		placement: { mode: "auto", trackType: "audio" },
		element: buildElementFromMedia({
			mediaId: asset.id,
			mediaType: "audio",
			name: asset.name.replace(/\.wav$/, ""),
			duration: toElementDurationTicks({ seconds: asset.duration }),
			startTime,
		}),
	});
}
