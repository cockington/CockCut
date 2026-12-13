import { BaseNode } from "./base-node";

export type SceneTransition = {
	type: string;
	fromClipId: string;
	toClipId: string;
	startTime: number;
	cutTime: number;
	endTime: number;
};

export type RootNodeParams = {
	duration: number;
	transitions?: SceneTransition[];
	/** Keeps the empty parts see-through instead of filling them with black. */
	isTransparent?: boolean;
};

export class RootNode extends BaseNode<RootNodeParams> {
	get duration() {
		return this.params.duration ?? 0;
	}

	/** Transitions playing at a time, the main track's first. */
	getTransitionsAt({ time }: { time: number }): SceneTransition[] {
		return (
			this.params.transitions?.filter(
				(transition) =>
					time >= transition.startTime && time < transition.endTime,
			) ?? []
		);
	}
}
