"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
	Section,
	SectionContent,
	SectionFields,
	SectionHeader,
	SectionTitle,
} from "@/components/section";
import { SliderField } from "@/components/slider-field";
import { Button } from "@/components/ui/button";
import { ColorPicker } from "@/components/ui/color-picker";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { useEditor } from "@/editor/use-editor";
import { useElementPreview } from "@/timeline/hooks/use-element-preview";
import { cn } from "@/utils/ui";
import {
	type CuttableElement,
	cutOut,
	isMatteOutdated,
	setCutout,
	useCutoutJobStore,
} from "../job";
import { CUTOUT_MODELS } from "../models";
import { OUTLINES, type OutlineStyle } from "../outlines";
import { DEFAULT_KEY, DEFAULT_OUTLINE, findScreenColor } from "../settings";
import { getSourcePicture } from "../source-picture";
import { type CutoutTool, useCutoutToolStore } from "../tool-store";
import type { Cutout } from "../types";
import { getOutlinePicture } from "./outline-picture";

export const CUTOUT_TAB_ID = "cutout";

const formatPercent = (value: number) => `${Math.round(value * 100)}%`;
const formatShift = (value: number) =>
	`${value > 0 ? "+" : ""}${Math.round(value * 100)}`;

const formatTimeLeft = (seconds: number) =>
	seconds < 90
		? `${Math.max(1, Math.round(seconds))}s`
		: `${Math.round(seconds / 60)} min`;

interface ControlProps {
	element: CuttableElement;
	trackId: string;
	/** With what is being dragged applied. */
	cutout: Cutout;
	preview: (changes: Partial<Cutout>) => void;
	apply: (changes: Partial<Cutout>) => void;
}

export function CutoutTab({
	element,
	trackId,
}: {
	element: CuttableElement;
	trackId: string;
}) {
	const editor = useEditor();
	const { renderElement } = useElementPreview<CuttableElement>({
		trackId,
		elementId: element.id,
		fallback: element,
	});
	const ref = { editor, trackId, elementId: element.id };
	const cutout = renderElement.cutout ?? {};
	const controls: ControlProps = {
		element,
		trackId,
		cutout,
		preview: (changes) => setCutout({ ...ref, changes, isPreview: true }),
		apply: (changes) => setCutout({ ...ref, changes }),
	};

	// The tools belong to the open tab.
	useEffect(() => () => useCutoutToolStore.setState({ active: null }), []);

	return (
		<>
			{element.cutout && (
				<div className="flex items-center justify-between border-b px-4 py-2.5 text-sm">
					<label htmlFor="cutout-on">Show the cutout</label>
					<div className="flex items-center gap-2">
						<Button
							size="sm"
							variant="text"
							onClick={() =>
								editor.timeline.updateElements({
									updates: [
										{
											trackId,
											elementId: element.id,
											patch: { cutout: undefined },
										},
									],
								})
							}
						>
							Reset
						</Button>
						<Switch
							id="cutout-on"
							checked={!cutout.isOff}
							onCheckedChange={(isOn) => controls.apply({ isOff: !isOn })}
						/>
					</div>
				</div>
			)}
			<AutoSection {...controls} />
			<KeySection {...controls} />
			<BrushSection {...controls} />
			<EdgeSection {...controls} />
			<OutlineSection {...controls} />
		</>
	);
}

function CutoutSection({
	id,
	title,
	children,
}: {
	id: string;
	title: string;
	children: React.ReactNode;
}) {
	return (
		<Section collapsible sectionKey={id}>
			<SectionHeader>
				<SectionTitle>{title}</SectionTitle>
			</SectionHeader>
			<SectionContent>
				<SectionFields>{children}</SectionFields>
			</SectionContent>
		</Section>
	);
}

const Hint = ({ children }: { children: React.ReactNode }) => (
	<p className="text-muted-foreground text-xs">{children}</p>
);

function AutoSection({ element, trackId, cutout, apply }: ControlProps) {
	const editor = useEditor();
	const job = useCutoutJobStore(({ job }) => job);
	const { matte } = cutout;
	const isOurs = job?.elementId === element.id;
	const start = (model: NonNullable<typeof matte>["model"]) =>
		void cutOut({ editor, trackId, elementId: element.id, model });

	return (
		<CutoutSection id={`${element.id}:cutout:auto`} title="Remove background">
			<div className="grid grid-cols-2 gap-2">
				{CUTOUT_MODELS.map(({ id, name, description }) => (
					<button
						key={id}
						type="button"
						disabled={job !== null}
						aria-pressed={matte?.model === id}
						className={cn(
							"flex cursor-pointer flex-col gap-0.5 rounded-md border p-2.5 text-left disabled:cursor-default disabled:opacity-50",
							matte?.model === id
								? "border-primary bg-primary/10"
								: "hover:bg-accent",
						)}
						onClick={() => start(id)}
					>
						<span className="text-sm font-medium">{name}</span>
						<span className="text-muted-foreground text-xs">{description}</span>
					</button>
				))}
			</div>
			{job && isOurs && (
				<div className="flex flex-col gap-2" role="status">
					<div className="flex items-center justify-between text-xs">
						<span>
							{job.step === "loading"
								? "Getting the model ready"
								: "Cutting out"}
							… {job.progress}%
							{job.secondsLeft !== null &&
								`, ${formatTimeLeft(job.secondsLeft)} left`}
						</span>
						<Button
							size="sm"
							variant="outline"
							onClick={() => job.controller.abort()}
						>
							Cancel
						</Button>
					</div>
					<Progress value={job.progress} />
				</div>
			)}
			{job && !isOurs && <Hint>Another clip is being cut out.</Hint>}
			{matte && !job && isMatteOutdated({ element }) && (
				<div className="flex items-center justify-between gap-3">
					<Hint>
						{matte.mediaId === element.mediaId
							? "This clip now shows parts that weren't cut out yet."
							: "This clip has another file now."}
					</Hint>
					<Button size="sm" onClick={() => start(matte.model)}>
						Update
					</Button>
				</div>
			)}
			{matte && !job && (
				<Button
					size="sm"
					variant="outline"
					onClick={() => apply({ matte: undefined })}
				>
					Bring the background back
				</Button>
			)}
			{!matte && !job && (
				<Hint>
					Runs on your device. The first time it downloads a model (
					{CUTOUT_MODELS.map(
						({ name, megabytes }) => `${name}: ${megabytes} MB`,
					).join(", ")}
					).
				</Hint>
			)}
		</CutoutSection>
	);
}

/** A button that stays down while the pointer does this on the preview. */
function ToolButton({
	elementId,
	tool,
	children,
}: {
	elementId: string;
	tool: CutoutTool;
	children: React.ReactNode;
}) {
	const isActive = useCutoutToolStore(
		({ active }) => active?.elementId === elementId && active.tool === tool,
	);
	return (
		<Button
			size="sm"
			className="flex-1"
			variant={isActive ? "default" : "outline"}
			aria-pressed={isActive}
			onClick={() =>
				useCutoutToolStore.setState({
					active: isActive ? null : { elementId, tool },
				})
			}
		>
			{children}
		</Button>
	);
}

function KeySection({ element, cutout, preview, apply }: ControlProps) {
	const editor = useEditor();
	const { key } = cutout;
	const detect = async () => {
		try {
			const picture = await getSourcePicture({ editor, element, maxSide: 160 });
			const context = picture?.getContext("2d");
			if (!picture || !context) throw new Error("No picture");
			const color = findScreenColor(
				context.getImageData(0, 0, picture.width, picture.height),
			);
			apply({ key: { ...DEFAULT_KEY, ...key, color }, isOff: false });
		} catch (error) {
			console.error("Finding the screen color failed:", error);
			toast.error("Couldn't read the color of the background");
		}
	};
	const slider = ({
		name,
		label,
	}: {
		name: "strength" | "softness" | "spill";
		label: string;
	}) =>
		key && (
			<SliderField
				label={label}
				value={key[name]}
				max={1}
				step={0.01}
				format={formatPercent}
				onPreview={(value) => preview({ key: { ...key, [name]: value } })}
				onCommit={(value) => apply({ key: { ...key, [name]: value } })}
			/>
		);

	return (
		<CutoutSection id={`${element.id}:cutout:key`} title="Green screen">
			<div className="flex items-center justify-between text-sm">
				<label htmlFor="cutout-key">Remove a color</label>
				<Switch
					id="cutout-key"
					checked={key !== undefined}
					onCheckedChange={(isOn) => {
						if (isOn) void detect();
						else apply({ key: undefined });
					}}
				/>
			</div>
			{key && (
				<>
					<ColorPicker
						value={key.color.replace("#", "")}
						onChange={(color) =>
							preview({ key: { ...key, color: `#${color.slice(0, 6)}` } })
						}
						onChangeEnd={(color) =>
							apply({ key: { ...key, color: `#${color.slice(0, 6)}` } })
						}
					/>
					<div className="flex gap-2">
						<ToolButton elementId={element.id} tool="pick">
							Pick on the preview
						</ToolButton>
						<Button
							size="sm"
							variant="outline"
							className="flex-1"
							onClick={() => void detect()}
						>
							Detect
						</Button>
					</div>
					{slider({ name: "strength", label: "Strength" })}
					{slider({ name: "softness", label: "Softness" })}
					{slider({ name: "spill", label: "Clean up color on edges" })}
				</>
			)}
		</CutoutSection>
	);
}

function BrushSection({ element, cutout, apply }: ControlProps) {
	const { size, softness } = useCutoutToolStore();
	const strokes = cutout.strokes ?? [];
	return (
		<CutoutSection id={`${element.id}:cutout:brush`} title="Brush">
			<div className="flex gap-2">
				<ToolButton elementId={element.id} tool="keep">
					Keep
				</ToolButton>
				<ToolButton elementId={element.id} tool="erase">
					Erase
				</ToolButton>
			</div>
			<SliderField
				label="Size"
				value={size}
				min={0.01}
				max={0.4}
				step={0.01}
				format={formatPercent}
				onPreview={(value) => useCutoutToolStore.setState({ size: value })}
				onCommit={(value) =>
					useCutoutToolStore.setState({ size: Math.max(0.01, value) })
				}
			/>
			<SliderField
				label="Softness"
				value={softness}
				max={1}
				step={0.01}
				format={formatPercent}
				onPreview={(value) => useCutoutToolStore.setState({ softness: value })}
				onCommit={(value) => useCutoutToolStore.setState({ softness: value })}
			/>
			{strokes.length > 0 && (
				<div className="flex gap-2">
					<Button
						size="sm"
						variant="outline"
						className="flex-1"
						onClick={() => apply({ strokes: strokes.slice(0, -1) })}
					>
						Remove last stroke
					</Button>
					<Button
						size="sm"
						variant="outline"
						className="flex-1"
						onClick={() => apply({ strokes: [] })}
					>
						Remove all
					</Button>
				</div>
			)}
			<Hint>
				Paint on the preview; Escape ends it.
				{element.type === "video" &&
					" Strokes stay where they are for the whole clip, they don't follow what moves."}
			</Hint>
		</CutoutSection>
	);
}

function EdgeSection({ element, cutout, preview, apply }: ControlProps) {
	return (
		<CutoutSection id={`${element.id}:cutout:edge`} title="Edges">
			<SliderField
				label="Shrink or grow"
				value={cutout.grow ?? 0}
				min={-1}
				max={1}
				step={0.01}
				format={formatShift}
				onPreview={(grow) => preview({ grow })}
				onCommit={(grow) => apply({ grow })}
			/>
			<SliderField
				label="Feather"
				value={cutout.feather ?? 0}
				max={1}
				step={0.01}
				format={formatPercent}
				onPreview={(feather) => preview({ feather })}
				onCommit={(feather) => apply({ feather })}
			/>
			<div className="flex items-center justify-between text-sm">
				<label htmlFor="cutout-inverted">Keep the background instead</label>
				<Switch
					id="cutout-inverted"
					checked={cutout.isInverted === true}
					onCheckedChange={(isInverted) => apply({ isInverted })}
				/>
			</div>
		</CutoutSection>
	);
}

function OutlineSection({ element, cutout, preview, apply }: ControlProps) {
	const { outline } = cutout;
	const hasEdges = cutout.matte || cutout.key || cutout.strokes?.length;
	const slider = ({
		name,
		label,
	}: {
		name: "width" | "distance" | "opacity";
		label: string;
	}) =>
		outline && (
			<SliderField
				label={label}
				value={outline[name]}
				max={1}
				step={0.01}
				format={formatPercent}
				onPreview={(value) =>
					preview({ outline: { ...outline, [name]: value } })
				}
				onCommit={(value) => apply({ outline: { ...outline, [name]: value } })}
			/>
		);
	return (
		<CutoutSection id={`${element.id}:cutout:outline`} title="Outline">
			<div className="grid grid-cols-4 gap-1.5">
				<OutlineButton
					name="None"
					isActive={!outline}
					onClick={() => apply({ outline: undefined })}
				/>
				{OUTLINES.map(({ key, name }) => (
					<OutlineButton
						key={key}
						style={key}
						name={name}
						isActive={outline?.style === key}
						onClick={() =>
							apply({
								outline: {
									...DEFAULT_OUTLINE,
									...(key === "shadow" && { color: "#000000" }),
									...outline,
									style: key,
								},
								isOff: false,
							})
						}
					/>
				))}
			</div>
			{outline && (
				<>
					{outline.style !== "rainbow" && (
						<ColorPicker
							value={outline.color.replace("#", "")}
							onChange={(color) =>
								preview({
									outline: { ...outline, color: `#${color.slice(0, 6)}` },
								})
							}
							onChangeEnd={(color) =>
								apply({
									outline: { ...outline, color: `#${color.slice(0, 6)}` },
								})
							}
						/>
					)}
					{slider({ name: "width", label: "Width" })}
					{slider({ name: "distance", label: "Distance" })}
					{slider({ name: "opacity", label: "Opacity" })}
				</>
			)}
			{outline && !hasEdges && (
				<Hint>
					It goes around what is cut out, so remove the background first.
				</Hint>
			)}
		</CutoutSection>
	);
}

function OutlineButton({
	style,
	name,
	isActive,
	onClick,
}: {
	/** Left out for no outline at all. */
	style?: OutlineStyle;
	name: string;
	isActive: boolean;
	onClick: () => void;
}) {
	const [picture, setPicture] = useState<string | null>(null);
	useEffect(() => {
		if (!style) return;
		let isCurrent = true;
		getOutlinePicture(style)
			.then((url) => {
				if (isCurrent) setPicture(url);
			})
			.catch((error) => console.warn("No picture of the outline:", error));
		return () => {
			isCurrent = false;
		};
	}, [style]);
	return (
		<button
			type="button"
			aria-pressed={isActive}
			className="group flex cursor-pointer flex-col items-center gap-1"
			onClick={onClick}
		>
			<span
				className={cn(
					"flex aspect-square w-full items-center justify-center rounded-md border bg-zinc-500",
					isActive
						? "border-primary ring-primary ring-1"
						: "group-hover:border-foreground/40",
				)}
			>
				{picture ? (
					// biome-ignore lint/performance/noImgElement: drawn right here
					<img src={picture} alt="" className="size-full" />
				) : (
					!style && <span className="text-lg text-white/70">∅</span>
				)}
			</span>
			<span className="text-muted-foreground w-full truncate text-center text-[0.65rem]">
				{name}
			</span>
		</button>
	);
}
