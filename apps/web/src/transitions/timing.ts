import type { ElementTransition } from "./types";
import {
	mediaTime,
	mediaTimeFromSeconds,
	type MediaTime,
	TICKS_PER_SECOND,
} from "@/wasm";

/** Shown when a transition has nowhere to go. */
export const NO_JOIN_MESSAGE =
	"Transitions go between two clips. Put two clips next to each other on the same track first.";

export const MIN_TRANSITION_SECONDS = 0.1;
export const MAX_TRANSITION_SECONDS = 5;

/** Clips this close together count as touching, so rounding can't break a cut. */
const ADJACENCY_TOLERANCE_TICKS = TICKS_PER_SECOND / 1000;

interface ClipLike {
	id: string;
	type: string;
	startTime: MediaTime;
	duration: MediaTime;
	hidden?: boolean;
	transitionIn?: ElementTransition;
}

export interface TrackCut<TClip> {
	from: TClip;
	to: TClip;
	time: MediaTime;
}

export interface ActiveTransition<TClip> extends TrackCut<TClip> {
	type: string;
	startTime: MediaTime;
	endTime: MediaTime;
}

/** Every place where two clips on a track touch, in timeline order. */
export function getTrackCuts<TClip extends ClipLike>({
	elements,
}: {
	elements: readonly TClip[];
}): TrackCut<TClip>[] {
	const sorted = [...elements].sort((a, b) => a.startTime - b.startTime);
	const cuts: TrackCut<TClip>[] = [];
	for (let index = 1; index < sorted.length; index++) {
		const from = sorted[index - 1];
		const to = sorted[index];
		const gap = Math.abs(to.startTime - (from.startTime + from.duration));
		if (gap <= ADJACENCY_TOLERANCE_TICKS) {
			cuts.push({ from, to, time: to.startTime });
		}
	}
	return cuts;
}

/**
 * Half of a transition plays on each side of the cut. Capping it at the shorter
 * clip means a clip gives up at most half its length to each neighbour, so two
 * transitions on the same clip can never overlap.
 */
export function getMaxTransitionDuration({
	from,
	to,
}: {
	from: ClipLike;
	to: ClipLike;
}): MediaTime {
	return mediaTime({
		ticks: Math.min(
			from.duration,
			to.duration,
			mediaTimeFromSeconds({ seconds: MAX_TRANSITION_SECONDS }),
		),
	});
}

export function clampTransitionDuration({
	duration,
	from,
	to,
}: {
	duration: MediaTime;
	from: ClipLike;
	to: ClipLike;
}): MediaTime {
	const max = getMaxTransitionDuration({ from, to });
	const min = mediaTimeFromSeconds({ seconds: MIN_TRANSITION_SECONDS });
	return mediaTime({ ticks: Math.min(max, Math.max(min, duration)) });
}

export function getTransitionWindow<TClip extends ClipLike>({
	cut,
}: {
	cut: TrackCut<TClip>;
}): ActiveTransition<TClip> | null {
	const transition = cut.to.transitionIn;
	if (!transition) return null;

	const duration = clampTransitionDuration({
		duration: transition.duration,
		from: cut.from,
		to: cut.to,
	});
	const half = Math.floor(duration / 2);
	if (half <= 0) return null;

	return {
		...cut,
		type: transition.type,
		startTime: mediaTime({ ticks: cut.time - half }),
		endTime: mediaTime({ ticks: cut.time + half }),
	};
}

export function getTrackTransitions<TClip extends ClipLike>({
	elements,
}: {
	elements: readonly TClip[];
}): ActiveTransition<TClip>[] {
	return getTrackCuts({ elements }).flatMap((cut) => {
		const transition =
			cut.from.hidden || cut.to.hidden ? null : getTransitionWindow({ cut });
		return transition ? [transition] : [];
	});
}

export function omitTransition<TElement extends object>(
	element: TElement,
): TElement {
	const copy = { ...element };
	Reflect.deleteProperty(copy, "transitionIn");
	return copy;
}

/**
 * Drops transitions whose cut no longer exists (a clip was moved, trimmed or
 * deleted), so they can't silently come back when clips touch again later.
 * Returns the same array when there is nothing to drop.
 */
export function pruneOrphanTransitions<TClip extends ClipLike>({
	elements,
}: {
	elements: TClip[];
}): TClip[] {
	if (!elements.some((element) => element.transitionIn)) return elements;

	const incomingIds = new Set(
		getTrackCuts({ elements }).map((cut) => cut.to.id),
	);
	let changed = false;
	const next = elements.map((element) => {
		if (!element.transitionIn || incomingIds.has(element.id)) return element;
		changed = true;
		return omitTransition(element);
	});
	return changed ? next : elements;
}

/**
 * The video cache keeps one decoder per lane. When two touching clips come from
 * the same file (a split clip, usually) a transition needs both positions at
 * once, so consecutive clips of one file alternate lanes.
 */
export function assignDecoderLanes({
	elements,
}: {
	elements: readonly { id: string; mediaId?: string }[];
}): Map<string, number> {
	const lanes = new Map<string, number>();
	let previous: { mediaId?: string; lane: number } | null = null;
	for (const element of elements) {
		const lane: number =
			previous && element.mediaId && previous.mediaId === element.mediaId
				? 1 - previous.lane
				: 0;
		lanes.set(element.id, lane);
		previous = { mediaId: element.mediaId, lane };
	}
	return lanes;
}

/** Gaps up to this long are closed when a transition is dropped on them. */
const MAX_CLOSABLE_GAP_SECONDS = 1;

/**
 * The nearest place a transition can go: where two clips touch, or where the gap
 * between them is small enough to close. See {@link planTransition}.
 */
export function findNearestJoin<TClip extends ClipLike>({
	elements,
	time,
}: {
	elements: readonly TClip[];
	time: number;
}): TrackCut<TClip> | null {
	const maxGap = mediaTimeFromSeconds({ seconds: MAX_CLOSABLE_GAP_SECONDS });
	const sorted = [...elements].sort((a, b) => a.startTime - b.startTime);
	let nearest: TrackCut<TClip> | null = null;
	for (let index = 1; index < sorted.length; index++) {
		const from = sorted[index - 1];
		const to = sorted[index];
		if (to.startTime - (from.startTime + from.duration) > maxGap) continue;
		if (
			!nearest ||
			Math.abs(to.startTime - time) < Math.abs(nearest.time - time)
		) {
			nearest = { from, to, time: to.startTime };
		}
	}
	return nearest;
}

/** The nearest join on any of the tracks. Earlier tracks win a tie. */
export function findNearestJoinOnTracks<TClip extends ClipLike>({
	tracks,
	time,
}: {
	tracks: readonly { id: string; elements: readonly TClip[] }[];
	time: number;
}): { trackId: string; join: TrackCut<TClip> } | null {
	let nearest: { trackId: string; join: TrackCut<TClip> } | null = null;
	for (const { id, elements } of tracks) {
		const join = findNearestJoin({ elements, time });
		if (!join) continue;
		if (
			!nearest ||
			Math.abs(join.time - time) < Math.abs(nearest.join.time - time)
		) {
			nearest = { trackId: id, join };
		}
	}
	return nearest;
}

/**
 * The changes that put a transition before a clip. If there is a gap in front of
 * it, that clip and everything after it move left to close the gap, so cuts
 * further along stay intact.
 */
export function planTransition<TClip extends ClipLike>({
	elements,
	elementId,
	transition,
}: {
	elements: readonly TClip[];
	elementId: string;
	transition: ElementTransition;
}): {
	elementId: string;
	patch: { startTime?: MediaTime; transitionIn?: ElementTransition };
}[] {
	const sorted = [...elements].sort((a, b) => a.startTime - b.startTime);
	const index = sorted.findIndex((element) => element.id === elementId);
	if (index < 1) return [];

	const from = sorted[index - 1];
	const gap = sorted[index].startTime - (from.startTime + from.duration);
	if (gap <= ADJACENCY_TOLERANCE_TICKS) {
		return [{ elementId, patch: { transitionIn: transition } }];
	}
	return sorted.slice(index).map((element) => ({
		elementId: element.id,
		patch: {
			startTime: mediaTime({ ticks: element.startTime - gap }),
			...(element.id === elementId && { transitionIn: transition }),
		},
	}));
}
