import { toast } from "sonner";
import { create } from "zustand";
import type { EditorCore } from "@/core";
import { addSoundToMedia, insertSound } from "@/media/add-sound";
import { createAudioContext } from "@/media/audio";

const COUNTDOWN = 3;

type RecorderState =
	| { status: "idle" }
	| { status: "countdown"; left: number }
	| { status: "recording"; since: number; level: number }
	| { status: "saving" };

/** It goes on when the panel is closed, so the buttons there can be found again. */
export const useRecorderStore = create<{ state: RecorderState }>()(() => ({
	state: { status: "idle" },
}));

const setState = (state: RecorderState) => useRecorderStore.setState({ state });

let finish: ((shouldKeep: boolean) => void) | null = null;

/** Ends what is going on: keeps the recording, or drops it. */
export function stopRecording({ shouldKeep }: { shouldKeep: boolean }): void {
	finish?.(shouldKeep);
}

const wait = (ms: number) =>
	new Promise<void>((resolve) => setTimeout(resolve, ms));

function explain(error: unknown): string {
	const name = error instanceof DOMException ? error.name : "";
	if (name === "NotAllowedError")
		return "The browser didn't allow the microphone. Allow it next to the address and try again.";
	if (name === "NotFoundError") return "No microphone was found.";
	if (name === "NotReadableError")
		return "Another program is using the microphone.";
	return error instanceof Error ? error.message : "Something went wrong";
}

/**
 * Records the microphone while the video plays from the playhead, and puts the
 * result there. It goes on past the end of the video.
 */
export async function recordVoice({
	editor,
	isVideoMuted,
	shouldCleanUp,
}: {
	editor: EditorCore;
	/** So the speakers don't end up in the recording. */
	isVideoMuted: boolean;
	shouldCleanUp: boolean;
}): Promise<void> {
	if (useRecorderStore.getState().state.status !== "idle") return;
	setState({ status: "countdown", left: COUNTDOWN });
	let shouldKeep = true;
	let isOver = false;
	let wakeUp = () => {};
	const over = new Promise<void>((resolve) => {
		wakeUp = resolve;
	});
	finish = (keep) => {
		shouldKeep = keep;
		isOver = true;
		wakeUp();
	};
	const context = createAudioContext();
	const { playback } = editor;
	const projectId = editor.project.getActive().metadata.id;
	let stream: MediaStream | null = null;
	let hasMuted = false;
	let meter = 0;
	try {
		stream = await navigator.mediaDevices.getUserMedia({
			audio: {
				echoCancellation: shouldCleanUp,
				noiseSuppression: shouldCleanUp,
				autoGainControl: shouldCleanUp,
			},
		});
		for (let left = COUNTDOWN; left > 0 && !isOver; left--) {
			setState({ status: "countdown", left });
			await Promise.race([wait(1000), over]);
		}
		if (isOver) return;

		const recorder = new MediaRecorder(stream);
		const parts: Blob[] = [];
		recorder.ondataavailable = ({ data }) => parts.push(data);
		const stopped = new Promise<void>((resolve, reject) => {
			recorder.onstop = () => resolve();
			recorder.onerror = () => reject(new Error("The recording stopped"));
		});
		const started = new Promise<void>((resolve) => {
			recorder.onstart = () => resolve();
		});
		// Unplugging the microphone ends it, and keeps what is there.
		stream.getAudioTracks()[0].onended = () => finish?.(true);

		playback.pause();
		const startTime = playback.getCurrentTime();
		if (isVideoMuted && !playback.isMuted()) {
			playback.mute();
			hasMuted = true;
		}
		recorder.start();
		await started;
		playback.play();

		const analyser = context.createAnalyser();
		context.createMediaStreamSource(stream).connect(analyser);
		void context.resume();
		const samples = new Float32Array(analyser.fftSize);
		const since = performance.now();
		const update = () => {
			analyser.getFloatTimeDomainData(samples);
			let peak = 0;
			for (const sample of samples) peak = Math.max(peak, Math.abs(sample));
			setState({ status: "recording", since, level: peak });
		};
		update();
		meter = window.setInterval(update, 100);

		await Promise.race([over, stopped]);
		window.clearInterval(meter);
		if (recorder.state !== "inactive") recorder.stop();
		playback.pause();
		await stopped;
		if (!shouldKeep) return;

		setState({ status: "saving" });
		const buffer = await context.decodeAudioData(
			await new Blob(parts, { type: recorder.mimeType }).arrayBuffer(),
		);
		if (editor.project.getActiveOrNull()?.metadata.id !== projectId) return;
		const count = editor.media
			.getAssets()
			.filter(({ name }) => name.startsWith("Voiceover")).length;
		const asset = await addSoundToMedia({
			editor,
			channels: [buffer.getChannelData(0)],
			sampleRate: buffer.sampleRate,
			name: `Voiceover ${count + 1}`,
		});
		if (!asset) return;
		insertSound({ editor, asset, startTime });
		toast.success("Voiceover added");
	} catch (error) {
		console.error("Recording failed:", error);
		toast.error("Couldn't record", { description: explain(error) });
	} finally {
		window.clearInterval(meter);
		if (hasMuted) playback.unmute();
		for (const track of stream?.getTracks() ?? []) track.stop();
		void context.close();
		finish = null;
		setState({ status: "idle" });
	}
}
