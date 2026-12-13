import { FrameBlender } from "@/transitions/renderer";
import { getClipAnimationDefinition } from "./definitions";
import { buildClipAnimationShader } from "./shader";
import type { AnimationSide, ClipAnimationDefinition } from "./types";

export const getAnimationKey = ({
	side,
	type,
}: {
	side: AnimationSide;
	type: string;
}): string => `${side}:${type}`;

function getDefinitionByKey({ key }: { key: string }): ClipAnimationDefinition {
	const separator = key.indexOf(":");
	const definition = getClipAnimationDefinition({
		side: key.slice(0, separator) as AnimationSide,
		type: key.slice(separator + 1),
	});
	if (!definition) throw new Error(`Unknown animation '${key}'`);
	return definition;
}

/** Turns time into the progress of the shader, which may run backwards. */
export function getShaderProgress({
	key,
	progress,
}: {
	key: string;
	progress: number;
}): number {
	const [start, end] = getDefinitionByKey({ key }).range;
	return start + (end - start) * progress;
}

/** `from` takes the clip drawn over black and `to` the clip over white. */
export const createClipAnimationRenderer = () =>
	new FrameBlender({
		buildShader: ({ key }) =>
			buildClipAnimationShader(getDefinitionByKey({ key })),
		hasAlpha: true,
	});

export const clipAnimationRenderer = createClipAnimationRenderer();
