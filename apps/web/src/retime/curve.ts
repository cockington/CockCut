import type { RetimeConfig } from "@/timeline";

/** The speed at one place of the footage, from 0 (start) to 1 (end). */
export interface SpeedPoint {
	at: number;
	rate: number;
}

/** A speed that changes along the footage. */
export interface SpeedCurve {
	/** In order, the first at 0 and the last at 1. Never changed in place. */
	points: SpeedPoint[];
	/** How much footage the curve is stretched over. */
	span: number;
	/** Where in it the clip begins, which moves when its start is trimmed. */
	offset: number;
	/** The preset it came from, until a point is moved. */
	preset?: string;
}

export const MIN_CURVE_RATE = 0.1;
export const MAX_CURVE_RATE = 10;
const CELLS = 1024;

interface CurveTable {
	/** The time it takes to get to each cell, with the whole footage as 1. */
	times: Float64Array;
	first: number;
	last: number;
}

const tables = new WeakMap<SpeedPoint[], CurveTable>();

/** Speeds are compared as times faster or slower, so 2x is as far as 0.5x. */
export function getCurveRateAt({
	points,
	at,
}: {
	points: SpeedPoint[];
	at: number;
}): number {
	const next = points.findIndex((point) => point.at >= at);
	if (next === 0) return points[0].rate;
	if (next === -1) return points[points.length - 1].rate;
	const from = points[next - 1];
	const to = points[next];
	const share = (at - from.at) / Math.max(1e-9, to.at - from.at);
	const eased = share * share * (3 - 2 * share);
	return from.rate * (to.rate / from.rate) ** eased;
}

function getTable({ points }: { points: SpeedPoint[] }): CurveTable {
	const known = tables.get(points);
	if (known) return known;
	const times = new Float64Array(CELLS + 1);
	for (let cell = 0; cell < CELLS; cell++) {
		const rate = getCurveRateAt({ points, at: (cell + 0.5) / CELLS });
		times[cell + 1] = times[cell] + 1 / (rate * CELLS);
	}
	const table = {
		times,
		first: points[0].rate,
		last: points[points.length - 1].rate,
	};
	tables.set(points, table);
	return table;
}

/** Past its ends, a curve goes on at the speed it has there. */
function getTimeAt({ points, at }: { points: SpeedPoint[]; at: number }) {
	const { times, first, last } = getTable({ points });
	if (at <= 0) return at / first;
	if (at >= 1) return times[CELLS] + (at - 1) / last;
	const cell = Math.min(CELLS - 1, Math.floor(at * CELLS));
	return times[cell] + (times[cell + 1] - times[cell]) * (at * CELLS - cell);
}

function getPlaceAt({ points, time }: { points: SpeedPoint[]; time: number }) {
	const { times, first, last } = getTable({ points });
	if (time <= 0) return time * first;
	if (time >= times[CELLS]) return 1 + (time - times[CELLS]) * last;
	let low = 0;
	let high = CELLS;
	while (high - low > 1) {
		const middle = (low + high) >> 1;
		if (times[middle] <= time) low = middle;
		else high = middle;
	}
	return (low + (time - times[low]) / (times[high] - times[low])) / CELLS;
}

export function getCurveSourceTime({
	curve: { points, span, offset },
	clipTime,
}: {
	curve: SpeedCurve;
	clipTime: number;
}): number {
	const before = getTimeAt({ points, at: offset / span });
	return getPlaceAt({ points, time: before + clipTime / span }) * span - offset;
}

export function getCurveClipTime({
	curve: { points, span, offset },
	sourceTime,
}: {
	curve: SpeedCurve;
	sourceTime: number;
}): number {
	const before = getTimeAt({ points, at: offset / span });
	return (
		(getTimeAt({ points, at: (sourceTime + offset) / span }) - before) * span
	);
}

/** For a clip whose start moved by `by`, so every picture keeps its speed. */
export function shiftRetime({
	retime,
	by,
}: {
	retime?: RetimeConfig;
	by: number;
}): RetimeConfig | undefined {
	if (!retime?.curve || by === 0) return retime;
	const { curve } = retime;
	return { ...retime, curve: { ...curve, offset: curve.offset + by } };
}

/** The same in another unit of time. */
export function scaleRetime({
	retime,
	by,
}: {
	retime?: RetimeConfig;
	by: number;
}): RetimeConfig | undefined {
	if (!retime?.curve) return retime;
	const { curve } = retime;
	return {
		...retime,
		curve: { ...curve, span: curve.span * by, offset: curve.offset * by },
	};
}

/** Only the part a clip shows, which is what there is to see and edit. */
export function getVisiblePoints({
	curve: { points, span, offset },
	sourceSpan,
}: {
	curve: SpeedCurve;
	sourceSpan: number;
}): SpeedPoint[] {
	const from = offset / span;
	const to = (offset + sourceSpan) / span;
	if (Math.abs(from) < 1e-4 && Math.abs(to - 1) < 1e-4) return points;
	const edge = (at: number) => getCurveRateAt({ points, at });
	const inner = points
		.map(({ at, rate }) => ({ at: (at - from) / (to - from), rate }))
		.filter(({ at }) => at > 0.005 && at < 0.995);
	return [{ at: 0, rate: edge(from) }, ...inner, { at: 1, rate: edge(to) }];
}

/** In order, within reach, and with a point at each end. */
export function normalizePoints({
	points,
}: {
	points: SpeedPoint[];
}): SpeedPoint[] {
	const sorted = points
		.map(({ at, rate }) => ({
			at: Math.min(1, Math.max(0, at)),
			rate: Math.min(MAX_CURVE_RATE, Math.max(MIN_CURVE_RATE, rate)),
		}))
		.sort((a, b) => a.at - b.at);
	if (sorted.length === 0)
		return normalizePoints({ points: [{ at: 0, rate: 1 }] });
	return [
		...(sorted[0].at > 0 ? [{ at: 0, rate: sorted[0].rate }] : []),
		...sorted,
		...(sorted[sorted.length - 1].at < 1
			? [{ at: 1, rate: sorted[sorted.length - 1].rate }]
			: []),
	];
}
