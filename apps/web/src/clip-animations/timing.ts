import { mediaTime, mediaTimeFromSeconds, type MediaTime } from "@/wasm";
import type { AnimationSide, ClipAnimation } from "./types";

/** Shown when an animation has no clip to go on. */
export const NO_CLIP_MESSAGE =
	"Animations go on a video, photo or sticker. Add one to the timeline first.";

export const MIN_ANIMATION_SECONDS = 0.1;

export const ANIMATION_FIELDS = {
	in: "animationIn",
	out: "animationOut",
} as const satisfies Record<AnimationSide, string>;

interface AnimatedClip {
	duration: number;
	animationIn?: ClipAnimation;
	animationOut?: ClipAnimation;
}

export interface ActiveClipAnimation {
	side: AnimationSide;
	type: string;
	/** From 0 when the animation starts to 1 when it ends. */
	progress: number;
}

/** When both don't fit in the clip, they shrink by the same proportion. */
export function getAnimationDurations({
	duration,
	animationIn,
	animationOut,
}: AnimatedClip): Record<AnimationSide, MediaTime> {
	const wanted = {
		in: animationIn?.duration ?? 0,
		out: animationOut?.duration ?? 0,
	};
	const scale = Math.min(1, duration / Math.max(1, wanted.in + wanted.out));
	return {
		in: mediaTime({ ticks: Math.floor(wanted.in * scale) }),
		out: mediaTime({ ticks: Math.floor(wanted.out * scale) }),
	};
}

/** The longest one side can be without shortening the other. */
export function getMaxAnimationDuration({
	side,
	clip,
}: {
	side: AnimationSide;
	clip: AnimatedClip;
}): MediaTime {
	const durations = getAnimationDurations(clip);
	const other = side === "in" ? durations.out : durations.in;
	const min = mediaTimeFromSeconds({ seconds: MIN_ANIMATION_SECONDS });
	return mediaTime({
		ticks: Math.min(clip.duration, Math.max(min, clip.duration - other)),
	});
}

/**
 * The animation playing at `clipTime`, counted from the start of the clip.
 * `before` and `after` are how far a transition shows the clip past its edges:
 * its animations then start when it appears and end when it is gone.
 */
export function getActiveClipAnimation({
	clip,
	clipTime,
	before = 0,
	after = 0,
}: {
	clip: AnimatedClip;
	clipTime: number;
	before?: number;
	after?: number;
}): ActiveClipAnimation | null {
	const { animationIn, animationOut } = clip;
	if (!animationIn && !animationOut) return null;

	const durations = getAnimationDurations(clip);
	const elapsed = clipTime + before;
	if (animationIn && elapsed >= 0 && elapsed < durations.in) {
		return {
			side: "in",
			type: animationIn.type,
			progress: elapsed / durations.in,
		};
	}
	const remaining = clip.duration + after - clipTime;
	if (animationOut && remaining >= 0 && remaining < durations.out) {
		return {
			side: "out",
			type: animationOut.type,
			progress: 1 - remaining / durations.out,
		};
	}
	return null;
}

export function omitAnimation<TElement extends object>({
	element,
	side,
}: {
	element: TElement;
	side: AnimationSide;
}): TElement {
	const copy = { ...element };
	Reflect.deleteProperty(copy, ANIMATION_FIELDS[side]);
	return copy;
}

/** The clip at `time`, or else the one closest to it. Earlier tracks win ties. */
export function findNearestClip<
	TClip extends { id: string; startTime: number; duration: number },
>({
	tracks,
	time,
}: {
	tracks: readonly { id: string; elements: readonly TClip[] }[];
	time: number;
}): { trackId: string; clip: TClip; distance: number } | null {
	let nearest: { trackId: string; clip: TClip; distance: number } | null = null;
	for (const { id, elements } of tracks) {
		for (const clip of elements) {
			const end = clip.startTime + clip.duration;
			const distance = Math.max(0, clip.startTime - time, time - end + 1);
			if (!nearest || distance < nearest.distance) {
				nearest = { trackId: id, clip, distance };
			}
		}
	}
	return nearest;
}
