import {
	ANIMATION_FIELDS,
	getActiveClipAnimation,
} from "@/clip-animations/timing";
import type { ClipAnimation } from "@/clip-animations/types";
import type { CaptionData } from "@/subtitles/captions";
import { TICKS_PER_SECOND } from "@/wasm";
import type { Clock, TextAnimationSide } from "./motion";
import type { TextLook } from "./types";

export const TEXT_ANIMATION_FIELDS = {
	...ANIMATION_FIELDS,
	loop: "animationLoop",
} as const satisfies Record<TextAnimationSide, string>;

export const DEFAULT_ACCENT = "#ffe135";
/** Next to an accent, which is already the colour of the spoken word. */
export const DEFAULT_MARK = "#ff5c5c";

export interface StyledText {
	duration: number;
	look?: TextLook;
	caption?: CaptionData;
	animationIn?: ClipAnimation;
	animationOut?: ClipAnimation;
	/** Its duration is that of one cycle. */
	animationLoop?: ClipAnimation;
}

/** Plain data, because it tells whether the text has to be drawn again. */
export interface ActiveTextAnimation {
	side: TextAnimationSide;
	type: string;
	clock: Clock;
}

/** Other texts are drawn the plain way. */
export function isStyledText({
	look,
	caption,
	animationIn,
	animationOut,
	animationLoop,
}: StyledText): boolean {
	return Boolean(
		look ||
			animationIn ||
			animationOut ||
			animationLoop ||
			caption?.marks?.length,
	);
}

/** `time` counts from the start of the text. */
export function getActiveTextAnimations({
	text,
	time,
}: {
	text: StyledText;
	time: number;
}): ActiveTextAnimation[] {
	const active: ActiveTextAnimation[] = [];
	const base = {
		seconds: time / TICKS_PER_SECOND,
		elapsed: time / Math.max(1, text.duration),
		accent: text.look?.accent ?? DEFAULT_ACCENT,
	};
	const edge = getActiveClipAnimation({ clip: text, clipTime: time });
	if (edge) {
		const { side, type, progress } = edge;
		active.push({
			side,
			type,
			clock: { ...base, progress: side === "in" ? progress : 1 - progress },
		});
	}
	if (text.animationLoop) {
		const { type, duration } = text.animationLoop;
		active.push({
			side: "loop",
			type,
			clock: { ...base, progress: (time / Math.max(1, duration)) % 1 },
		});
	}
	return active;
}
