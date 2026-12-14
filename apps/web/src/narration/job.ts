import { toast } from "sonner";
import { create } from "zustand";
import { isAbort, type AiConnection } from "@/ai/client";
import { narrateWithAi } from "@/ai/narrate";
import type { EditorCore } from "@/core";
import { addSoundToMedia, insertSound } from "@/media/add-sound";
import { createAudioContext } from "@/media/audio";
import { narrationService } from "@/services/narration/service";
import type { MediaTime } from "@/wasm";
import { joinSpeech, splitForReading } from "./text";
import type { NarrationLanguage } from "./voices";

/** Groq's limit; the local model also sounds best with short pieces. */
const MAX_PIECE_LENGTH = 190;

export type Narrator =
	| {
			type: "device";
			voice: string;
			language: NarrationLanguage;
			speed: number;
	  }
	| { type: "ai"; connection: AiConnection; voice: string };

export interface NarrationLine {
	text: string;
	startTime: MediaTime;
}

interface NarrationJobStore {
	job: { label: string; progress: number; controller: AbortController } | null;
}

/** It outlives the panel, so switching tabs is fine. */
export const useNarrationJobStore = create<NarrationJobStore>()(() => ({
	job: null,
}));

async function speak({
	narrator,
	pieces,
	signal,
	onProgress,
}: {
	narrator: Narrator;
	pieces: string[];
	signal: AbortSignal;
	onProgress: (args: { label: string; progress: number }) => void;
}): Promise<{ pieces: Float32Array[]; sampleRate: number }> {
	if (narrator.type === "device") {
		const { voice, language, speed } = narrator;
		return narrationService.speak({
			pieces,
			voice,
			language,
			speed,
			signal,
			onProgress: ({ status, progress }) =>
				onProgress({
					label: status === "loading" ? "Getting the voices" : "Reading",
					progress,
				}),
		});
	}
	onProgress({ label: `${narrator.connection.name} is reading`, progress: 0 });
	const files = await narrateWithAi({ ...narrator, pieces, signal });
	const context = createAudioContext();
	try {
		const buffers = await Promise.all(
			files.map(async (file) =>
				context.decodeAudioData(await file.arrayBuffer()),
			),
		);
		return {
			pieces: buffers.map((buffer) => buffer.getChannelData(0).slice()),
			sampleRate: context.sampleRate,
		};
	} finally {
		void context.close();
	}
}

/** Reads texts aloud and puts each at its time. */
export async function narrate({
	editor,
	lines,
	narrator,
}: {
	editor: EditorCore;
	lines: NarrationLine[];
	narrator: Narrator;
}): Promise<void> {
	if (useNarrationJobStore.getState().job) return;
	const plans = lines
		.map(({ text, startTime }) => ({
			text,
			startTime,
			pieces: splitForReading({ text, maxLength: MAX_PIECE_LENGTH }),
		}))
		.filter(({ pieces }) => pieces.length > 0);
	if (plans.length === 0) return;
	const controller = new AbortController();
	const projectId = editor.project.getActive().metadata.id;
	const report = ({ label, progress }: { label: string; progress: number }) =>
		useNarrationJobStore.setState({ job: { label, progress, controller } });
	report({ label: "Starting", progress: 0 });
	try {
		const spoken = await speak({
			narrator,
			pieces: plans.flatMap(({ pieces }) => pieces),
			signal: controller.signal,
			onProgress: report,
		});
		if (editor.project.getActiveOrNull()?.metadata.id !== projectId) {
			toast.info("The narration was dropped because you left the project");
			return;
		}
		let next = 0;
		for (const { text, startTime, pieces } of plans) {
			const asset = await addSoundToMedia({
				editor,
				channels: [
					joinSpeech({
						pieces: spoken.pieces.slice(next, next + pieces.length),
						sampleRate: spoken.sampleRate,
					}),
				],
				sampleRate: spoken.sampleRate,
				name: text.slice(0, 32),
			});
			next += pieces.length;
			if (!asset) return;
			insertSound({ editor, asset, startTime });
		}
		toast.success("Narration added");
	} catch (error) {
		if (isAbort(error)) return;
		console.error("Narration failed:", error);
		toast.error("The narration didn't work", {
			description: error instanceof Error ? error.message : undefined,
			duration: 10_000,
		});
	} finally {
		useNarrationJobStore.setState({ job: null });
	}
}
