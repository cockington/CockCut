import type { TimelineElement } from "@/timeline";
import type { SoundSettings } from "./types";

/** Drops what does nothing, so an untouched clip has no settings at all. */
export function cleanSound(sound: SoundSettings): SoundSettings | undefined {
	const entries = Object.entries(sound).filter(([, value]) =>
		typeof value === "number" ? value !== 0 : value !== undefined,
	);
	return entries.length > 0 ? Object.fromEntries(entries) : undefined;
}

/** Whether the sound has to be made first; fades and level are only volume. */
export function needsRendering(sound: SoundSettings | undefined): boolean {
	if (!sound) return false;
	return Boolean(
		sound.denoise ||
		sound.enhance ||
		sound.keep ||
		sound.channels ||
		sound.low ||
		sound.mid ||
		sound.high ||
		sound.voice,
	);
}

/** The part that changes the samples, to know when they can be used again. */
export function getRenderKey(sound: SoundSettings | undefined): string {
	if (!sound || !needsRendering(sound)) return "";
	const { denoise, enhance, keep, channels, low, mid, high, voice } = sound;
	return JSON.stringify([
		denoise,
		enhance,
		keep,
		channels,
		low,
		mid,
		high,
		voice?.key,
		voice?.amount,
	]);
}

/**
 * The volume of a clip's fades at a moment, 0 to 1. Fades that don't fit
 * together in a short clip share it.
 */
export function getFadeGain({
	sound,
	time,
	duration,
}: {
	sound: SoundSettings | undefined;
	/** All in the same unit as the fades: ticks. */
	time: number;
	duration: number;
}): number {
	const fadeIn = sound?.fadeIn ?? 0;
	const fadeOut = sound?.fadeOut ?? 0;
	if (fadeIn <= 0 && fadeOut <= 0) return 1;
	const squeeze = Math.min(1, duration / (fadeIn + fadeOut));
	const rise = fadeIn > 0 ? time / (fadeIn * squeeze) : 1;
	const fall = fadeOut > 0 ? (duration - time) / (fadeOut * squeeze) : 1;
	const share = Math.max(0, Math.min(1, rise, fall));
	return Math.sin((share * Math.PI) / 2);
}

/** A copy of a clip without the fade on one side, for cutting it there. */
export function omitFade<Element extends TimelineElement>({
	element,
	side,
}: {
	element: Element;
	side: "in" | "out";
}): Element {
	if (!("sound" in element) || !element.sound) return element;
	const sound = { ...element.sound };
	delete sound[side === "in" ? "fadeIn" : "fadeOut"];
	return { ...element, sound: cleanSound(sound) };
}
