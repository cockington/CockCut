import type { RetimeConfig } from "@/timeline";
import { clampRetimeRate } from "@/retime/rate";
import {
	getCurveClipTime,
	getCurveRateAt,
	getCurveSourceTime,
} from "./curve";

function getSafeRate({ rate }: { rate: number }): number {
	return clampRetimeRate({ rate });
}

export function getSourceTimeAtClipTime({
	clipTime,
	retime,
}: {
	clipTime: number;
	retime?: RetimeConfig;
}): number {
	if (retime?.curve) return getCurveSourceTime({ curve: retime.curve, clipTime });
	return clipTime * getSafeRate({ rate: retime?.rate ?? 1 });
}

export function getClipTimeAtSourceTime({
	sourceTime,
	retime,
}: {
	sourceTime: number;
	retime?: RetimeConfig;
}): number {
	if (retime?.curve) return getCurveClipTime({ curve: retime.curve, sourceTime });
	return sourceTime / getSafeRate({ rate: retime?.rate ?? 1 });
}

export function getEffectiveRateAt({
	clipTime = 0,
	retime,
}: {
	clipTime?: number;
	retime?: RetimeConfig;
}): number {
	if (retime?.curve) {
		const { points, span, offset } = retime.curve;
		const sourceTime = getSourceTimeAtClipTime({ clipTime, retime });
		return getCurveRateAt({ points, at: (sourceTime + offset) / span });
	}
	return getSafeRate({ rate: retime?.rate ?? 1 });
}

export function getTimelineDurationForSourceSpan({
	sourceSpan,
	retime,
}: {
	sourceSpan: number;
	retime?: RetimeConfig;
}): number {
	if (sourceSpan <= 0) {
		return 0;
	}
	return getClipTimeAtSourceTime({ sourceTime: sourceSpan, retime });
}
