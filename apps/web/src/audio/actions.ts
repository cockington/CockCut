import { toast } from "sonner";
import { create } from "zustand";
import { upsertPathKeyframe } from "@/animation";
import type { EditorCore } from "@/core";
import {
	collectAudibleCandidates,
	createAudioContext,
	decodeElementAudio,
} from "@/media/audio";
import { getSourceSpanAtClipTime, scaleRetime } from "@/retime";
import type {
	AudioElement,
	ElementRef,
	SceneTracks,
	VideoElement,
} from "@/timeline";
import { resolveAnimationTarget } from "@/timeline/animation-targets";
import { getElementVolume, isElementMuted } from "@/timeline/audio-state";
import { roundMediaTime, TICKS_PER_SECOND } from "@/wasm";
import { findBeats } from "./beats";
import { findActivity, planDucking, type Stretch } from "./ducking";
import { getLevel } from "./loudness";
import { Pacer } from "./pacer";
import { renderClipSound } from "./render";
import { cleanSound } from "./settings";
import type { SoundSettings } from "./types";

type SoundElement = AudioElement | VideoElement;

/** What is being worked out, and for which clip. */
export const useSoundJobStore = create<{
	job: { elementId: string; kind: "level" | "beats" | "duck" } | null;
}>()(() => ({ job: null }));

const findElement = ({
	tracks,
	trackId,
	elementId,
}: ElementRef & { tracks: SceneTracks }): SoundElement | null => {
	const track = [...tracks.overlay, tracks.main, ...tracks.audio].find(
		({ id }) => id === trackId,
	);
	const element = track?.elements.find(({ id }) => id === elementId);
	return element?.type === "audio" || element?.type === "video"
		? element
		: null;
};

/** Changes settings of a clip's sound, as one step or only to try it. */
export function setSound({
	editor,
	trackId,
	elementId,
	changes,
	isPreview = false,
}: ElementRef & {
	editor: EditorCore;
	changes: Partial<SoundSettings>;
	isPreview?: boolean;
}): void {
	const element = findElement({
		tracks: editor.scenes.getActiveScene().tracks,
		trackId,
		elementId,
	});
	if (!element) return;
	const sound = cleanSound({ ...element.sound, ...changes });
	if (isPreview) {
		editor.timeline.previewElements({
			updates: [{ trackId, elementId, updates: { sound } }],
		});
		return;
	}
	editor.timeline.discardPreview();
	editor.timeline.updateElements({
		updates: [{ trackId, elementId, patch: { sound } }],
	});
}

const getChannels = (buffer: AudioBuffer) =>
	Array.from({ length: Math.min(2, buffer.numberOfChannels) }, (_, channel) =>
		buffer.getChannelData(channel),
	);

async function runJob({
	editor,
	ref,
	kind,
	run,
}: {
	editor: EditorCore;
	ref: ElementRef;
	kind: "level" | "beats" | "duck";
	run: (args: {
		element: SoundElement;
		tracks: SceneTracks;
		decode: (element: SoundElement) => Promise<AudioBuffer | null>;
		audioContext: AudioContext;
	}) => Promise<void>;
}): Promise<void> {
	if (useSoundJobStore.getState().job) return;
	const { tracks } = editor.scenes.getActiveScene();
	const element = findElement({ tracks, ...ref });
	if (!element) return;
	useSoundJobStore.setState({ job: { elementId: ref.elementId, kind } });
	const audioContext = createAudioContext();
	try {
		await run({
			element,
			tracks,
			audioContext,
			decode: (element) =>
				decodeElementAudio({
					element,
					mediaAssets: editor.media.getAssets(),
					audioContext,
				}),
		});
	} catch (error) {
		console.error(`Sound job '${kind}' failed:`, error);
		toast.error("That didn't work with this sound");
	} finally {
		void audioContext.close();
		useSoundJobStore.setState({ job: null });
	}
}

const renderWhole = ({
	element,
	buffer,
	audioContext,
	sound,
}: {
	element: SoundElement;
	buffer: AudioBuffer;
	audioContext: AudioContext;
	sound?: SoundSettings;
}) =>
	renderClipSound({
		audioContext,
		sourceBuffer: buffer,
		trimStart: element.trimStart / TICKS_PER_SECOND,
		clipDuration: element.duration / TICKS_PER_SECOND,
		retime: scaleRetime({ retime: element.retime, by: 1 / TICKS_PER_SECOND }),
		sound,
	});

/** Gives a clip the volume that makes it as loud as any other. */
export function levelClip({
	editor,
	...ref
}: ElementRef & { editor: EditorCore }): Promise<void> {
	return runJob({
		editor,
		ref,
		kind: "level",
		run: async ({ element, decode, audioContext }) => {
			const buffer = await decode(element);
			if (!buffer) return;
			const finished = await renderWhole({
				element,
				buffer,
				audioContext,
				sound: element.sound,
			});
			const level = getLevel({
				channels: getChannels(finished),
				sampleRate: finished.sampleRate,
			});
			if (level === 0) {
				toast.info("It's already as loud as it should be");
				return;
			}
			setSound({ editor, ...ref, changes: { level } });
		},
	});
}

/** Marks the beats of a clip: all of them, or the first of every bar. */
export function markBeats({
	editor,
	which,
	...ref
}: ElementRef & {
	editor: EditorCore;
	which: "all" | "strong";
}): Promise<void> {
	return runJob({
		editor,
		ref,
		kind: "beats",
		run: async ({ element, decode }) => {
			const buffer = await decode(element);
			if (!buffer) return;
			const { sampleRate } = buffer;
			const start = element.trimStart / TICKS_PER_SECOND;
			const span =
				getSourceSpanAtClipTime({
					clipTime: element.duration,
					retime: element.retime,
				}) / TICKS_PER_SECOND;
			const found = await findBeats({
				channels: getChannels(buffer).map((data) =>
					data.slice(
						Math.floor(start * sampleRate),
						Math.ceil((start + span) * sampleRate),
					),
				),
				sampleRate,
				pacer: new Pacer(),
			});
			if (!found) {
				toast.info("There's no beat to find here");
				return;
			}
			setBeats({
				editor,
				...ref,
				beats: (which === "all" ? found.beats : found.strong).map((beat) =>
					Math.round((start + beat) * TICKS_PER_SECOND),
				),
			});
		},
	});
}

export function setBeats({
	editor,
	beats,
	...ref
}: ElementRef & { editor: EditorCore; beats: number[] | undefined }): void {
	editor.timeline.updateElements({
		updates: [
			{
				...ref,
				patch: {
					beats: beats?.length ? beats.toSorted((a, b) => a - b) : undefined,
				},
			},
		],
	});
}

/** Turns a clip down while any other clip has something to say. */
export function duckClip({
	editor,
	reduction,
	...ref
}: ElementRef & { editor: EditorCore; reduction: number }): Promise<void> {
	return runJob({
		editor,
		ref,
		kind: "duck",
		run: async ({ element, tracks, decode, audioContext }) => {
			const end = element.startTime + element.duration;
			const others = collectAudibleCandidates({
				tracks,
				mediaAssets: editor.media.getAssets(),
			})
				.map((candidate) => candidate.element)
				.filter(
					(other) =>
						other.id !== ref.elementId &&
						!isElementMuted({ element: other }) &&
						other.startTime < end &&
						other.startTime + other.duration > element.startTime,
				);
			const stretches: Stretch[] = [];
			for (const other of others) {
				const buffer = await decode(other);
				if (!buffer) continue;
				const heard = await renderWhole({
					element: other,
					buffer,
					audioContext,
				});
				const offset = (other.startTime - element.startTime) / TICKS_PER_SECOND;
				for (const { start, end } of findActivity({
					channels: getChannels(heard),
					sampleRate: heard.sampleRate,
				})) {
					stretches.push({ start: start + offset, end: end + offset });
				}
			}
			const points = planDucking({
				stretches,
				duration: element.duration / TICKS_PER_SECOND,
				volume: getElementVolume({ element }),
				reduction,
				fade: 0.25,
			});
			if (points.length === 0) {
				toast.info("Nothing else can be heard at the same time");
				return;
			}
			const target = resolveAnimationTarget({ element, path: "volume" });
			if (!target) return;
			const { volume: _, ...rest } = element.animations ?? {};
			const animations = points.reduce<SoundElement["animations"]>(
				(current, { time, volume }) =>
					upsertPathKeyframe({
						animations: current,
						propertyPath: "volume",
						time: roundMediaTime({ time: time * TICKS_PER_SECOND }),
						value: volume,
						interpolation: "linear",
						channelLayout: target.channelLayout,
						coerceValue: target.coerceValue,
					}),
				rest,
			);
			editor.timeline.updateElements({
				updates: [{ ...ref, patch: { animations } }],
			});
		},
	});
}

/** Back to one volume for the whole clip. */
export function removeDucking({
	editor,
	...ref
}: ElementRef & { editor: EditorCore }): void {
	const element = findElement({
		tracks: editor.scenes.getActiveScene().tracks,
		...ref,
	});
	if (!element) return;
	const { volume: _, ...animations } = element.animations ?? {};
	editor.timeline.updateElements({
		updates: [{ ...ref, patch: { animations } }],
	});
}
