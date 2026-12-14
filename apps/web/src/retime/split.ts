import type { RetimeConfig } from "@/timeline";
import { shiftRetime } from "./curve";
import { getSourceTimeAtClipTime } from "./resolve";

export function getSourceSpanAtClipTime({
	clipTime,
	retime,
}: {
	clipTime: number;
	retime?: RetimeConfig;
}): number {
	return Math.max(0, getSourceTimeAtClipTime({ clipTime, retime }));
}

/** The right half begins further along the curve. */
export function splitRetimeAtClipTime({
	retime,
	splitClipTime,
}: {
	retime?: RetimeConfig;
	splitClipTime: number;
}): {
	left: RetimeConfig | undefined;
	right: RetimeConfig | undefined;
} {
	return {
		left: retime,
		right: shiftRetime({
			retime,
			by: getSourceSpanAtClipTime({ clipTime: splitClipTime, retime }),
		}),
	};
}
