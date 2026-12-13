"use client";

import { Delete02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import {
	type ClipAnimation,
	getAnimationDurations,
	getMaxAnimationDuration,
	MIN_ANIMATION_SECONDS,
} from "@/clip-animations";
import { useAssetsPanelStore } from "@/components/editor/panels/assets/assets-panel-store";
import { Section, SectionContent, SectionFields } from "@/components/section";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { useEditor } from "@/editor/use-editor";
import type { TextElement } from "@/timeline";
import { mediaTimeFromSeconds, mediaTimeToSeconds } from "@/wasm";
import { getTextAnimationDefinition } from "../animations";
import type { TextAnimationSide } from "../motion";
import { TEXT_ANIMATION_FIELDS } from "../timing";

const SIDES: { side: TextAnimationSide; name: string }[] = [
	{ side: "in", name: "In" },
	{ side: "out", name: "Out" },
	{ side: "loop", name: "Loop" },
];
const MAX_CYCLE_SECONDS = 6;

export function TextAnimationsTab({
	element,
	trackId,
}: {
	element: TextElement;
	trackId: string;
}) {
	return (
		<Section sectionKey={`${element.id}:text-animations`}>
			<SectionContent className="pt-4">
				<SectionFields>
					{SIDES.map(({ side, name }) => (
						<AnimationField
							key={side}
							side={side}
							name={name}
							element={element}
							trackId={trackId}
						/>
					))}
				</SectionFields>
			</SectionContent>
		</Section>
	);
}

function AnimationField({
	side,
	name,
	element,
	trackId,
}: {
	side: TextAnimationSide;
	name: string;
	element: TextElement;
	trackId: string;
}) {
	const editor = useEditor();
	const setActiveTab = useAssetsPanelStore((state) => state.setActiveTab);
	const setTextPanel = useAssetsPanelStore((state) => state.setTextPanel);
	const ref = { trackId, elementId: element.id };
	const animation = element[TEXT_ANIMATION_FIELDS[side]];

	const choose = () => {
		setTextPanel(side);
		setActiveTab("text");
	};

	return (
		<div className="flex flex-col gap-2">
			<Label>{name}</Label>
			<div className="flex items-center gap-2">
				<Button
					variant="secondary"
					size="sm"
					className="min-w-0 flex-1 justify-start"
					onClick={choose}
				>
					<span className="truncate">
						{animation
							? (getTextAnimationDefinition({ side, type: animation.type })
									?.name ?? "Unknown animation")
							: "Choose..."}
					</span>
				</Button>
				{animation && (
					<Button
						variant="ghost"
						size="icon"
						aria-label={`Remove the ${side} animation`}
						onClick={() =>
							editor.timeline.setTextAnimation({
								texts: [ref],
								side,
								animation: null,
							})
						}
					>
						<HugeiconsIcon icon={Delete02Icon} />
					</Button>
				)}
			</div>
			{/* Captions follow the length of the text, not a cycle. */}
			{animation && !isCaption({ side, animation }) && (
				<DurationSlider
					side={side}
					animation={animation}
					element={element}
					trackId={trackId}
				/>
			)}
		</div>
	);
}

function isCaption({
	side,
	animation,
}: {
	side: TextAnimationSide;
	animation: ClipAnimation;
}): boolean {
	return (
		getTextAnimationDefinition({ side, type: animation.type })?.category ===
		"captions"
	);
}

function DurationSlider({
	side,
	animation,
	element,
	trackId,
}: {
	side: TextAnimationSide;
	animation: ClipAnimation;
	element: TextElement;
	trackId: string;
}) {
	const editor = useEditor();
	const seconds = mediaTimeToSeconds({
		time:
			side === "loop"
				? animation.duration
				: getAnimationDurations(element)[side],
	});
	const max =
		side === "loop"
			? MAX_CYCLE_SECONDS
			: mediaTimeToSeconds({
					time: getMaxAnimationDuration({ side, clip: element }),
				});

	return (
		<div className="flex items-center gap-3">
			<Slider
				aria-label={
					side === "loop"
						? "Seconds per cycle"
						: `Duration of the ${side} animation`
				}
				min={Math.min(MIN_ANIMATION_SECONDS, max)}
				max={max}
				step={0.05}
				value={[seconds]}
				onValueChange={([value]) =>
					editor.timeline.previewElements({
						updates: [
							{
								trackId,
								elementId: element.id,
								updates: {
									[TEXT_ANIMATION_FIELDS[side]]: {
										...animation,
										duration: mediaTimeFromSeconds({ seconds: value }),
									},
								},
							},
						],
					})
				}
				// With the keyboard, the slider commits just before it reports the change.
				onValueCommit={() =>
					queueMicrotask(() => editor.timeline.commitPreview())
				}
			/>
			<span className="text-muted-foreground w-10 shrink-0 text-right text-xs tabular-nums">
				{seconds.toFixed(2)}s
			</span>
		</div>
	);
}
