import { BaseNode } from "./base-node";

export type SceneTransition = {
	type: string;
	fromClipId: string;
	toClipId: string;
	startTime: number;
	endTime: number;
};

export type RootNodeParams = {
	duration: number;
	transitions?: SceneTransition[];
};

export class RootNode extends BaseNode<RootNodeParams> {
	get duration() {
		return this.params.duration ?? 0;
	}

	getTransitionAt({ time }: { time: number }): SceneTransition | null {
		return (
			this.params.transitions?.find(
				(transition) =>
					time >= transition.startTime && time < transition.endTime,
			) ?? null
		);
	}
}
