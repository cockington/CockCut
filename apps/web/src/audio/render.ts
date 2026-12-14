import { getSourceSpanAtClipTime, renderRetimedBuffer } from "@/retime";
import type { RetimeConfig } from "@/timeline";
import {
	enhanceVoice,
	joinEqualChannels,
	keepPart,
	pickChannels,
	reduceNoise,
} from "./clean";
import { applyFilters, type FilterSpec } from "./filters";
import { Pacer } from "./pacer";
import type { SoundSettings } from "./types";
import { applyVoice } from "./voices";

/** Heard around a clip too, to know the noise of a short one. */
const CONTEXT_SECONDS = 8;

const getChannels = (buffer: AudioBuffer) =>
	Array.from({ length: Math.min(2, buffer.numberOfChannels) }, (_, channel) =>
		buffer.getChannelData(channel),
	);

function toBuffer({
	audioContext,
	channels,
	sampleRate,
}: {
	audioContext: BaseAudioContext;
	channels: Float32Array[];
	sampleRate: number;
}): AudioBuffer {
	const buffer = audioContext.createBuffer(
		channels.length,
		Math.max(1, channels[0].length),
		sampleRate,
	);
	for (const [index, data] of channels.entries()) {
		buffer.getChannelData(index).set(data);
	}
	return buffer;
}

/**
 * The finished sound of a clip, from its first to its last moment, except for
 * its volume. Cleaning goes before the speed, where the noise still is as it
 * was recorded, and the voice after it.
 */
export async function renderClipSound({
	audioContext,
	sourceBuffer,
	trimStart,
	clipDuration,
	retime,
	sound = {},
	signal,
}: {
	audioContext: BaseAudioContext;
	sourceBuffer: AudioBuffer;
	/** All in seconds. */
	trimStart: number;
	clipDuration: number;
	retime?: RetimeConfig;
	sound?: SoundSettings;
	signal?: AbortSignal;
}): Promise<AudioBuffer> {
	const pacer = new Pacer(signal);
	let buffer = sourceBuffer;
	let start = trimStart;

	if (sound.channels || sound.keep || sound.denoise) {
		const { sampleRate } = sourceBuffer;
		const span = getSourceSpanAtClipTime({ clipTime: clipDuration, retime });
		const from = Math.max(
			0,
			Math.floor((trimStart - CONTEXT_SECONDS) * sampleRate),
		);
		const to = Math.max(
			from + 1,
			Math.ceil((trimStart + span + CONTEXT_SECONDS) * sampleRate),
		);
		let channels: Float32Array[] = getChannels(sourceBuffer).map((data) =>
			data.slice(from, to),
		);
		if (channels[0].length > 0) {
			if (sound.channels) {
				channels = pickChannels({ channels, mode: sound.channels });
			}
			if (sound.keep) {
				channels = await keepPart({
					channels,
					part: sound.keep,
					sampleRate,
					pacer,
				});
			}
			channels = joinEqualChannels(channels);
			if (sound.denoise) {
				channels = await reduceNoise({
					channels,
					amount: sound.denoise,
					pacer,
				});
			}
			buffer = toBuffer({ audioContext, channels, sampleRate });
			start = trimStart - from / sampleRate;
		}
	}

	const retimed = await renderRetimedBuffer({
		audioContext,
		sourceBuffer: buffer,
		trimStart: start,
		clipDuration,
		retime,
		maintainPitch: retime?.maintainPitch === true,
	});
	signal?.throwIfAborted();

	const filters: FilterSpec[] = [];
	if (sound.low) filters.push({ type: "lowshelf", hz: 180, gain: sound.low });
	if (sound.mid) {
		filters.push({ type: "peak", hz: 1200, gain: sound.mid, q: 0.6 });
	}
	if (sound.high) {
		filters.push({ type: "highshelf", hz: 5000, gain: sound.high });
	}
	if (filters.length === 0 && !sound.enhance && !sound.voice) return retimed;

	const { sampleRate } = retimed;
	let channels = joinEqualChannels(getChannels(retimed)).map((data) =>
		data.slice(),
	) as Float32Array[];
	for (const data of channels) applyFilters({ data, filters, sampleRate });
	await pacer.rest();
	if (sound.enhance) {
		channels = enhanceVoice({ channels, sampleRate, amount: sound.enhance });
		await pacer.rest();
	}
	if (sound.voice) {
		channels = await applyVoice({
			channels,
			sampleRate,
			voice: sound.voice,
			pacer,
		});
	}
	return toBuffer({ audioContext, channels, sampleRate });
}
