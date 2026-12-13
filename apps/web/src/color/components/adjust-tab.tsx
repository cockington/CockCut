"use client";

import { type ReactNode, useRef, useState } from "react";
import { toast } from "sonner";
import { useAssetsPanelStore } from "@/components/editor/panels/assets/assets-panel-store";
import {
	Section,
	SectionContent,
	SectionFields,
	SectionHeader,
	SectionTitle,
} from "@/components/section";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { useEditor } from "@/editor/use-editor";
import { useElementPreview } from "@/timeline/hooks/use-element-preview";
import { cn } from "@/utils/ui";
import { getFilter } from "../filters";
import { hasGrade } from "../grade";
import { parseCubeFile } from "../lut";
import { applyGradeToAllClips, type GradableElement } from "../targets";
import {
	type AdjustmentKey,
	CURVE_CHANNELS,
	type CurveChannel,
	type Grade,
	HSL_RANGES,
	type HslRange,
	type HslShift,
	type Tone,
	TONES,
	type ToneTint,
} from "../types";
import { ColorWheel } from "./color-wheel";
import { CurveEditor } from "./curve-editor";

interface SliderGroup {
	name: string;
	/** `min` is 0 for the ones that only go one way. */
	sliders: { key: AdjustmentKey; label: string; min?: 0 }[];
}

const SLIDER_GROUPS: SliderGroup[] = [
	{
		name: "Color",
		sliders: [
			{ key: "temperature", label: "Temperature" },
			{ key: "tint", label: "Tint" },
			{ key: "saturation", label: "Saturation" },
			{ key: "vibrance", label: "Vibrance" },
		],
	},
	{
		name: "Light",
		sliders: [
			{ key: "exposure", label: "Exposure" },
			{ key: "brightness", label: "Brightness" },
			{ key: "contrast", label: "Contrast" },
			{ key: "highlights", label: "Highlights" },
			{ key: "shadows", label: "Shadows" },
			{ key: "whites", label: "Whites" },
			{ key: "blacks", label: "Blacks" },
		],
	},
	{
		name: "Effects",
		sliders: [
			{ key: "sharpen", label: "Sharpen", min: 0 },
			{ key: "clarity", label: "Clarity" },
			{ key: "soften", label: "Smooth", min: 0 },
			{ key: "glow", label: "Glow", min: 0 },
			{ key: "grain", label: "Grain", min: 0 },
			{ key: "fade", label: "Fade", min: 0 },
			{ key: "vignette", label: "Vignette" },
		],
	},
];

const RANGE_COLORS: Record<HslRange, string> = {
	red: "#ef4444",
	orange: "#f97316",
	yellow: "#eab308",
	green: "#22c55e",
	cyan: "#06b6d4",
	blue: "#3b82f6",
	purple: "#8b5cf6",
	magenta: "#ec4899",
};

const HSL_SLIDERS: { key: keyof HslShift; label: string }[] = [
	{ key: "hue", label: "Hue" },
	{ key: "saturation", label: "Saturation" },
	{ key: "lightness", label: "Lightness" },
];

const NO_SHIFT: HslShift = { hue: 0, saturation: 0, lightness: 0 };

const TONE_NAMES: Record<Tone, string> = {
	shadows: "Shadows",
	midtones: "Midtones",
	highlights: "Highlights",
};

const CHANNEL_NAMES: Record<CurveChannel, string> = {
	rgb: "All",
	red: "Red",
	green: "Green",
	blue: "Blue",
};

const toPercent = (amount: number) => Math.round(amount * 100);

export function AdjustTab({
	element,
	trackId,
}: {
	element: GradableElement;
	trackId: string;
}) {
	const editor = useEditor();
	const setAssetsTab = useAssetsPanelStore((state) => state.setActiveTab);
	const { renderElement, previewUpdates } = useElementPreview<GradableElement>({
		trackId,
		elementId: element.id,
		fallback: element,
	});
	const [range, setRange] = useState<HslRange>("red");
	const [channel, setChannel] = useState<CurveChannel>("rgb");
	const [isComparing, setIsComparing] = useState(false);

	// While comparing, the preview holds the original picture.
	const grade: Grade =
		(isComparing ? element.grade : renderElement.grade) ?? {};
	const preview = (next: Grade) => previewUpdates({ grade: next });
	// The slider reports its last change and its end in the same event.
	const commit = () => queueMicrotask(() => editor.timeline.commitPreview());
	const set = (next: Grade | undefined) =>
		editor.timeline.updateElements({
			updates: [{ trackId, elementId: element.id, patch: { grade: next } }],
		});

	const isChanged = hasGrade(grade);
	const { filter, lut } = grade;
	const shift = grade.hsl?.[range] ?? NO_SHIFT;
	const sectionKey = (name: string) => `${element.id}:adjust:${name}`;

	const setTone = ({ tone, tint }: { tone: Tone; tint: ToneTint }) =>
		preview({ ...grade, tones: { ...grade.tones, [tone]: tint } });

	const startComparing = () => {
		setIsComparing(true);
		previewUpdates({ grade: {} });
	};
	const stopComparing = () => {
		if (!isComparing) return;
		editor.timeline.discardPreview();
		setIsComparing(false);
	};

	return (
		<div className="flex flex-col">
			<div className="flex gap-1.5 border-b p-3">
				<Button
					variant="secondary"
					size="sm"
					className="flex-1 touch-none"
					disabled={!isChanged}
					onPointerDown={startComparing}
					onPointerUp={stopComparing}
					onPointerLeave={stopComparing}
					onPointerCancel={stopComparing}
				>
					Hold to compare
				</Button>
				<Button
					variant="ghost"
					size="sm"
					disabled={!isChanged}
					onClick={() => set(undefined)}
				>
					Reset all
				</Button>
			</div>

			<Section sectionKey={sectionKey("filter")}>
				<SectionContent className="pt-4">
					<SectionFields>
						<div className="flex items-center gap-2">
							<Button
								variant="secondary"
								size="sm"
								className="min-w-0 flex-1"
								onClick={() => setAssetsTab("filters")}
							>
								<span className="truncate">
									{filter
										? (getFilter({ type: filter.type })?.name ??
											"Unknown filter")
										: "Choose a filter..."}
								</span>
							</Button>
							{filter && (
								<Button
									variant="ghost"
									size="sm"
									onClick={() => set({ ...grade, filter: undefined })}
								>
									Remove
								</Button>
							)}
						</div>
						{filter && (
							<Amount
								label="Strength"
								min={0}
								resetTo={100}
								value={toPercent(filter.amount)}
								onChange={(value) =>
									preview({
										...grade,
										filter: { ...filter, amount: value / 100 },
									})
								}
								onCommit={commit}
							/>
						)}
					</SectionFields>
				</SectionContent>
			</Section>

			{SLIDER_GROUPS.map(({ name, sliders }) => (
				<Group
					key={name}
					name={name}
					sectionKey={sectionKey(name)}
					isOpen
					isChanged={sliders.some(({ key }) => grade.adjust?.[key])}
					onReset={() =>
						set({
							...grade,
							adjust: {
								...grade.adjust,
								...Object.fromEntries(sliders.map(({ key }) => [key, 0])),
							},
						})
					}
				>
					{sliders.map(({ key, label, min }) => (
						<Amount
							key={key}
							label={label}
							min={min}
							value={grade.adjust?.[key] ?? 0}
							onChange={(value) =>
								preview({ ...grade, adjust: { ...grade.adjust, [key]: value } })
							}
							onCommit={commit}
						/>
					))}
				</Group>
			))}

			<Group
				name="HSL"
				sectionKey={sectionKey("hsl")}
				isChanged={hasGrade({ hsl: grade.hsl })}
				onReset={() => set({ ...grade, hsl: undefined })}
			>
				<div className="flex justify-between">
					{HSL_RANGES.map((option) => (
						<button
							key={option}
							type="button"
							aria-label={option}
							aria-pressed={range === option}
							onClick={() => setRange(option)}
							className={cn(
								"size-5 cursor-pointer rounded-full",
								range === option &&
									"ring-foreground ring-offset-background ring-2 ring-offset-2",
							)}
							style={{ background: RANGE_COLORS[option] }}
						/>
					))}
				</div>
				{HSL_SLIDERS.map(({ key, label }) => (
					<Amount
						key={key}
						label={label}
						value={shift[key]}
						onChange={(value) =>
							preview({
								...grade,
								hsl: { ...grade.hsl, [range]: { ...shift, [key]: value } },
							})
						}
						onCommit={commit}
					/>
				))}
			</Group>

			<Group
				name="Curves"
				sectionKey={sectionKey("curves")}
				isChanged={hasGrade({ curves: grade.curves })}
				onReset={() => set({ ...grade, curves: undefined })}
			>
				<div className="bg-accent flex rounded-md p-0.5">
					{CURVE_CHANNELS.map((option) => (
						<button
							key={option}
							type="button"
							aria-pressed={channel === option}
							onClick={() => setChannel(option)}
							className={cn(
								"flex-1 cursor-pointer rounded-sm py-1 text-xs font-medium",
								channel === option
									? "bg-background text-foreground shadow-sm"
									: "text-muted-foreground hover:text-foreground",
							)}
						>
							{CHANNEL_NAMES[option]}
						</button>
					))}
				</div>
				<CurveEditor
					channel={channel}
					points={grade.curves?.[channel]}
					onChange={(points) =>
						preview({
							...grade,
							curves: { ...grade.curves, [channel]: points },
						})
					}
					onCommit={commit}
				/>
				<p className="text-muted-foreground text-xs">
					Click to add a point, double-click one to remove it.
				</p>
			</Group>

			<Group
				name="Color wheels"
				sectionKey={sectionKey("wheels")}
				isChanged={hasGrade({ tones: grade.tones })}
				onReset={() => set({ ...grade, tones: undefined })}
			>
				<div className="flex gap-3">
					{TONES.map((tone) => (
						<ColorWheel
							key={tone}
							label={TONE_NAMES[tone]}
							value={grade.tones?.[tone]}
							onChange={(tint) => setTone({ tone, tint })}
							onCommit={commit}
						/>
					))}
				</div>
				{TONES.map((tone) => {
					const tint = grade.tones?.[tone] ?? { hue: 0, amount: 0 };
					return (
						<Amount
							key={tone}
							label={TONE_NAMES[tone]}
							value={tint.light ?? 0}
							onChange={(light) => setTone({ tone, tint: { ...tint, light } })}
							onCommit={commit}
						/>
					);
				})}
			</Group>

			<Group
				name="LUT"
				sectionKey={sectionKey("lut")}
				isOpen={lut !== undefined}
				isChanged={lut !== undefined}
				onReset={() => set({ ...grade, lut: undefined })}
			>
				<LutButton
					name={lut?.name}
					onLoad={(file) => set({ ...grade, lut: file })}
				/>
				{lut && (
					<Amount
						label="Strength"
						min={0}
						resetTo={100}
						value={toPercent(lut.amount)}
						onChange={(value) =>
							preview({ ...grade, lut: { ...lut, amount: value / 100 } })
						}
						onCommit={commit}
					/>
				)}
			</Group>

			{element.type !== "effect" && (
				<div className="p-4">
					<Button
						variant="secondary"
						size="sm"
						className="w-full"
						onClick={() => {
							const count = applyGradeToAllClips({
								editor,
								grade: element.grade,
							});
							toast.success(
								count === 1
									? "This is the only clip"
									: `Same colors on all ${count} clips`,
							);
						}}
					>
						Apply to all clips
					</Button>
				</div>
			)}
		</div>
	);
}

function Group({
	name,
	sectionKey,
	isOpen = false,
	isChanged,
	onReset,
	children,
}: {
	name: string;
	sectionKey: string;
	isOpen?: boolean;
	isChanged: boolean;
	onReset: () => void;
	children: ReactNode;
}) {
	return (
		<Section collapsible defaultOpen={isOpen} sectionKey={sectionKey}>
			<SectionHeader
				trailing={
					isChanged && (
						<Button
							variant="ghost"
							size="sm"
							aria-label={`Reset ${name}`}
							onClick={onReset}
						>
							Reset
						</Button>
					)
				}
			>
				<SectionTitle>{name}</SectionTitle>
			</SectionHeader>
			<SectionContent className="pt-1">
				<SectionFields>{children}</SectionFields>
			</SectionContent>
		</Section>
	);
}

function Amount({
	label,
	value,
	min = -100,
	resetTo = 0,
	onChange,
	onCommit,
}: {
	label: string;
	value: number;
	min?: number;
	/** Where a double click takes it. */
	resetTo?: number;
	onChange: (value: number) => void;
	onCommit: () => void;
}) {
	return (
		<div className="flex items-center gap-3">
			<span className="text-muted-foreground w-[4.6rem] shrink-0 truncate text-xs">
				{label}
			</span>
			<Slider
				aria-label={label}
				min={min}
				max={100}
				step={1}
				value={[value]}
				onValueChange={([next]) => onChange(next)}
				onValueCommit={onCommit}
				onDoubleClick={() => {
					onChange(resetTo);
					onCommit();
				}}
			/>
			<span className="text-muted-foreground w-8 shrink-0 text-right text-xs tabular-nums">
				{value}
			</span>
		</div>
	);
}

function LutButton({
	name,
	onLoad,
}: {
	name: string | undefined;
	onLoad: (lut: Grade["lut"]) => void;
}) {
	const inputRef = useRef<HTMLInputElement>(null);

	const load = async (file: File) => {
		try {
			onLoad(
				parseCubeFile({
					text: await file.text(),
					name: file.name.replace(/\.cube$/i, ""),
				}),
			);
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "This file can't be read.",
			);
		}
	};

	return (
		<>
			<input
				ref={inputRef}
				type="file"
				accept=".cube"
				aria-label="LUT file"
				className="hidden"
				onChange={(event) => {
					const file = event.target.files?.[0];
					// So that choosing the same file again counts as a change.
					event.target.value = "";
					if (file) void load(file);
				}}
			/>
			<Button
				variant="secondary"
				size="sm"
				onClick={() => inputRef.current?.click()}
			>
				<span className="truncate">{name ?? "Import a .cube file..."}</span>
			</Button>
		</>
	);
}
