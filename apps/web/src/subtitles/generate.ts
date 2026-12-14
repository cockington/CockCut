import type { AiConnection } from "@/ai/client";
import { transcribeWithAi } from "@/ai/speech";
import type { EditorCore } from "@/core";
import { decodeAudioToFloat32 } from "@/media/audio";
import { extractTimelineAudio } from "@/media/mediabunny";
import { transcriptionService } from "@/services/transcription/service";
import type { SceneTracks, TimelineTrack } from "@/timeline/types";
import { DEFAULT_TRANSCRIPTION_SAMPLE_RATE } from "@/transcription/audio";
import {
	buildCaptionChunks,
	getSpokenWords,
	type SpokenWord,
} from "@/transcription/caption";
import type { CaptionLength } from "@/transcription/caption-defaults";
import type {
	CaptionChunk,
	TranscriptionLanguage,
	TranscriptionModelId,
	TranscriptionResult,
} from "@/transcription/types";
import { alignWords, normalizeWord, splitWords } from "./words";

/** Fewer words in common than this, and the script is for something else. */
const MIN_SCRIPT_MATCH = 0.2;

/** Only these clips; the rest of the timeline keeps quiet. */
function keepClips({
	tracks,
	clips,
}: {
	tracks: SceneTracks;
	clips: Set<string>;
}): SceneTracks {
	const keep = <TTrack extends TimelineTrack>(track: TTrack): TTrack =>
		({
			...track,
			elements: track.elements.filter(({ id }) => clips.has(id)),
		}) as TTrack;
	return {
		overlay: tracks.overlay.map(keep),
		main: keep(tracks.main),
		audio: tracks.audio.map(keep),
	};
}

/** Gives the words of a script the times at which they were heard. */
export function timeScript({
	script,
	heard,
}: {
	script: string;
	heard: SpokenWord[];
}): SpokenWord[] {
	const lines = script
		.split(/\n+/)
		.map((text) => splitWords({ text }))
		.filter((words) => words.length > 0);
	const words = lines.flat();
	const ends = new Set<number>();
	let count = 0;
	for (const line of lines) {
		count += line.length;
		ends.add(count - 1);
	}
	const said = new Set(heard.map(({ text }) => normalizeWord({ word: text })));
	const matches = words.filter((word) => said.has(normalizeWord({ word })));
	if (matches.length < words.length * MIN_SCRIPT_MATCH) {
		throw new Error("The script doesn't match what is said in the video.");
	}
	const timed = alignWords({
		from: heard,
		to: words,
		start: heard[0].start,
		end: heard[heard.length - 1].end,
	});
	return timed.map((word, index) => ({ ...word, isLast: ends.has(index) }));
}

export async function generateCaptions({
	editor,
	connection,
	clips,
	language,
	modelId,
	length,
	script,
	onStep,
	signal,
}: {
	editor: EditorCore;
	/** Null to do it on this device. */
	connection: AiConnection | null;
	/** The ids of clips, or null for everything on the timeline. */
	clips: Set<string> | null;
	language: TranscriptionLanguage;
	modelId: TranscriptionModelId;
	length: CaptionLength;
	script: string;
	onStep: (step: string) => void;
	signal: AbortSignal;
}): Promise<{ captions: CaptionChunk[]; language: string | null }> {
	onStep("Getting the audio...");
	const { tracks } = editor.scenes.getActiveScene();
	const audioBlob = await extractTimelineAudio({
		tracks: clips ? keepClips({ tracks, clips }) : tracks,
		mediaAssets: editor.media.getAssets(),
		totalDuration: editor.timeline.getTotalDuration(),
	});
	const audio = await decodeAudioToFloat32({
		audioBlob,
		sampleRate: DEFAULT_TRANSCRIPTION_SAMPLE_RATE,
	});
	signal.throwIfAborted();

	const result: TranscriptionResult = connection
		? {
				segments: await transcribeWithAi({
					connection,
					...audio,
					language,
					signal,
					onProgress: ({ done, total }) =>
						onStep(
							total > 1
								? `Listening... ${Math.round((done / total) * 100)}%`
								: "Listening...",
						),
				}),
				language: null,
			}
		: await transcriptionService.transcribe({
				...audio,
				language,
				modelId,
				signal,
				onProgress: ({ status, progress }) =>
					onStep(
						status === "loading-model"
							? `Loading the model... ${progress}%`
							: `Listening... ${progress}%`,
					),
			});

	const heard = getSpokenWords({ segments: result.segments });
	if (heard.length === 0) {
		throw new Error("Nobody seems to speak in this audio.");
	}
	const words = script.trim() ? timeScript({ script, heard }) : heard;
	return {
		captions: buildCaptionChunks({ words, length }),
		language: result.language,
	};
}
