import type { AudioElement, VideoElement } from "@/timeline";

export function formatRate({ rate }: { rate: number }): string {
	return `${Number(rate.toFixed(rate < 10 ? 2 : 1))}x`;
}

/** What the timeline says about a clip's speed, if there is anything to say. */
export function getSpeedLabel({
	element,
}: {
	element: VideoElement | AudioElement;
}): string | null {
	const { retime } = element;
	const isReversed = "reversedFrom" in element && element.reversedFrom;
	const speed = retime?.curve
		? "Curve"
		: retime && retime.rate !== 1
			? formatRate({ rate: retime.rate })
			: null;
	return [isReversed && "Reversed", speed].filter(Boolean).join(" · ") || null;
}
