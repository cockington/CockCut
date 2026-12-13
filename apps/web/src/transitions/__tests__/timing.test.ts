import { describe, expect, test } from "bun:test";
import {
	assignDecoderLanes,
	findNearestCut,
	getTrackCuts,
	getTrackTransitions,
	omitTransition,
	pruneOrphanTransitions,
} from "@/transitions";
import { mediaTimeFromSeconds } from "@/wasm";

const seconds = (value: number) => mediaTimeFromSeconds({ seconds: value });

function clip({
	id,
	start,
	length,
	transition,
	hidden,
}: {
	id: string;
	start: number;
	length: number;
	transition?: number;
	hidden?: boolean;
}) {
	return {
		id,
		type: "video",
		hidden,
		startTime: seconds(start),
		duration: seconds(length),
		...(transition !== undefined && {
			transitionIn: { type: "mix", duration: seconds(transition) },
		}),
	};
}

describe("transition timing", () => {
	test("only touching clips share a cut, whatever their array order", () => {
		const elements = [
			clip({ id: "c", start: 5, length: 1 }),
			clip({ id: "b", start: 2, length: 2 }),
			clip({ id: "a", start: 0, length: 2 }),
		];
		const cuts = getTrackCuts({ elements });
		expect(cuts.map(({ from, to }) => [from.id, to.id])).toEqual([["a", "b"]]);
	});

	test("a transition is centred on its cut", () => {
		const [transition] = getTrackTransitions({
			elements: [
				clip({ id: "a", start: 0, length: 4 }),
				clip({ id: "b", start: 4, length: 4, transition: 1 }),
			],
		});
		expect(transition.startTime).toBe(seconds(3.5));
		expect(transition.endTime).toBe(seconds(4.5));
	});

	test("long transitions around a short clip never overlap", () => {
		const [first, second] = getTrackTransitions({
			elements: [
				clip({ id: "a", start: 0, length: 10 }),
				clip({ id: "b", start: 10, length: 1, transition: 5 }),
				clip({ id: "c", start: 11, length: 10, transition: 5 }),
			],
		});
		expect(first.endTime).toBeLessThanOrEqual(second.startTime);
	});

	test("a hidden neighbour suspends the transition without deleting it", () => {
		const elements = [
			clip({ id: "a", start: 0, length: 2, hidden: true }),
			clip({ id: "b", start: 2, length: 2, transition: 1 }),
		];
		expect(getTrackTransitions({ elements })).toEqual([]);
		expect(pruneOrphanTransitions({ elements })).toBe(elements);
	});

	test("moving a clip away drops its transition only", () => {
		const elements = [
			clip({ id: "a", start: 0, length: 2 }),
			clip({ id: "b", start: 2, length: 2, transition: 1 }),
			clip({ id: "c", start: 6, length: 2, transition: 1 }),
		];
		const pruned = pruneOrphanTransitions({ elements });
		expect(pruned.map((element) => "transitionIn" in element)).toEqual([
			false,
			true,
			false,
		]);
		expect(omitTransition(elements[1])).not.toHaveProperty("transitionIn");
	});

	test("clips cut from one file alternate decoder lanes", () => {
		const lanes = assignDecoderLanes({
			elements: [
				{ id: "a", mediaId: "x" },
				{ id: "b", mediaId: "x" },
				{ id: "c", mediaId: "x" },
				{ id: "d", mediaId: "y" },
			],
		});
		expect([...lanes.values()]).toEqual([0, 1, 0, 0]);
	});

	test("finds the cut nearest to a time", () => {
		const elements = [
			clip({ id: "a", start: 0, length: 2 }),
			clip({ id: "b", start: 2, length: 4 }),
			clip({ id: "c", start: 6, length: 2 }),
		];
		expect(findNearestCut({ elements, time: seconds(5) })?.to.id).toBe("c");
		expect(findNearestCut({ elements: [], time: 0 })).toBeNull();
	});
});
