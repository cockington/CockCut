import { create } from "zustand";
import { createAudioContext } from "@/media/audio";
import { renderLibrarySound } from "./library/library";
import { LIBRARY_RATE } from "./library/synth";

/** What is being listened to in the library. */
export const usePreviewStore = create<{
	key: string | null;
	isLoading: boolean;
}>()(() => ({ key: null, isLoading: false }));

let context: AudioContext | null = null;
let source: AudioBufferSourceNode | null = null;

export function stopPreview(): void {
	source?.stop();
	source = null;
	usePreviewStore.setState({ key: null, isLoading: false });
}

export async function togglePreview(key: string): Promise<void> {
	const isPlaying = usePreviewStore.getState().key === key;
	stopPreview();
	if (isPlaying) return;
	usePreviewStore.setState({ key, isLoading: true });
	// Made during the click, or the browser keeps it silent.
	context ??= createAudioContext();
	void context.resume();
	const channels = await renderLibrarySound(key);
	if (usePreviewStore.getState().key !== key) return;
	const buffer = context.createBuffer(
		channels.length,
		channels[0].length,
		LIBRARY_RATE,
	);
	for (const [index, data] of channels.entries()) {
		buffer.getChannelData(index).set(data);
	}
	const node = context.createBufferSource();
	node.buffer = buffer;
	node.connect(context.destination);
	node.onended = () => {
		if (source === node) stopPreview();
	};
	source = node;
	node.start();
	usePreviewStore.setState({ isLoading: false });
}
