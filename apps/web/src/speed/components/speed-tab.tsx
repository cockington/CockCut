"use client";

import { useEffect, useRef, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { DashboardSpeed02Icon } from "@hugeicons/core-free-icons";
import { usePropertyDraft } from "@/components/editor/panels/properties/hooks/use-property-draft";
import {
	Section,
	SectionContent,
	SectionField,
	SectionFields,
	SectionHeader,
	SectionTitle,
} from "@/components/section";
import { Button } from "@/components/ui/button";
import { NumberField } from "@/components/ui/number-field";
import { Progress } from "@/components/ui/progress";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { EditorCore } from "@/core";
import { useEditor } from "@/editor/use-editor";
import {
	getCurveRateAt,
	getSourceTimeAtClipTime,
	getVisiblePoints,
	normalizePoints,
	type SpeedPoint,
} from "@/retime";
import {
	clampRetimeRate,
	MAX_RETIME_RATE,
	MIN_RETIME_RATE,
} from "@/retime/rate";
import type {
	AudioElement,
	RetimeConfig,
	SlowMotionSmoothing,
	VideoElement,
} from "@/timeline";
import { useElementPreview } from "@/timeline/hooks/use-element-preview";
import { formatNumberForDisplay, snapToStep } from "@/utils/math";
import { cn } from "@/utils/ui";
import { TICKS_PER_SECOND } from "@/wasm";
import { applySpeed, getSourceSpan, previewSpeed } from "../change-speed";
import { formatRate } from "../label";
import { CUSTOM_POINTS, SPEED_PRESETS } from "../presets";
import {
	isReversible,
	playForwards,
	reverseClip,
	useReverseJobStore,
} from "../reverse-job";
import { SpeedCurveEditor, SpeedCurveThumbnail } from "./speed-curve-editor";

const SPEED_STEP = 0.01;
const QUICK_RATES = [0.25, 0.5, 1, 1.5, 2, 4, 10];
/** The slider counts in powers of ten; slower than 0.1x is for typing in. */
const SLIDER_MIN = -1;
const SLIDER_MAX = 2;
/** Closer than this, a new point would sit on top of another. */
const MIN_POINT_GAP = 0.02;

const SMOOTHING: { value: SlowMotionSmoothing | "off"; label: string }[] = [
	{ value: "off", label: "Off" },
	{ value: "blend", label: "Blend frames" },
	{ value: "flow", label: "Optical flow" },
];

type SpeedElement = AudioElement | VideoElement;

interface SpeedTabProps {
	element: SpeedElement;
	trackId: string;
}

/** Nothing to keep means nothing to save. */
function cleanRetime(retime: RetimeConfig): RetimeConfig | undefined {
	const { rate, curve, smoothing, maintainPitch } = retime;
	if (rate === 1 && !curve && !smoothing && !maintainPitch) return undefined;
	return {
		rate,
		maintainPitch,
		...(curve && { curve }),
		...(smoothing && { smoothing }),
	};
}

export function SpeedTab(props: SpeedTabProps) {
	return <SpeedControls key={props.element.id} {...props} />;
}

function SpeedControls({ element, trackId }: SpeedTabProps) {
	const editor = useEditor();
	const { renderElement } = useElementPreview<SpeedElement>({
		trackId,
		elementId: element.id,
		fallback: element,
	});
	const retime = renderElement.retime ?? { rate: 1 };
	const ref = { trackId, elementId: element.id };
	const preview = (changes: Partial<RetimeConfig>) =>
		previewSpeed({
			editor,
			...ref,
			retime: cleanRetime({ ...retime, ...changes }),
		});
	const apply = (changes: Partial<RetimeConfig>) =>
		applySpeed({
			editor,
			...ref,
			retime: cleanRetime({ ...retime, ...changes }),
		});
	const controls = { element, renderElement, retime, preview, apply };

	return (
		<>
			<Section collapsible sectionKey={`${element.id}:speed`}>
				<SectionHeader>
					<SectionTitle>Speed</SectionTitle>
				</SectionHeader>
				<SectionContent>
					<Tabs defaultValue={retime.curve ? "curve" : "normal"}>
						<TabsList className="mb-3">
							<TabsTrigger value="normal">Normal</TabsTrigger>
							<TabsTrigger value="curve">Curve</TabsTrigger>
						</TabsList>
						<TabsContent value="normal">
							<NormalSpeed {...controls} />
						</TabsContent>
						<TabsContent value="curve">
							<CurveSpeed {...controls} editor={editor} />
						</TabsContent>
					</Tabs>
					<DurationLine element={renderElement} />
				</SectionContent>
			</Section>
			<Section collapsible sectionKey={`${element.id}:speed-options`}>
				<SectionHeader>
					<SectionTitle>Options</SectionTitle>
				</SectionHeader>
				<SectionContent>
					<SectionFields>
						<div className="flex items-center justify-between">
							<span className="text-sm">Change pitch</span>
							<Switch
								aria-label="Change pitch"
								checked={!retime.maintainPitch}
								onCheckedChange={(checked) =>
									apply({ maintainPitch: !checked })
								}
							/>
						</div>
						{element.type === "video" && (
							<SectionField label="Smooth slow motion">
								<Select
									value={retime.smoothing ?? "off"}
									onValueChange={(value) =>
										apply({
											smoothing:
												value === "blend" || value === "flow"
													? value
													: undefined,
										})
									}
								>
									<SelectTrigger
										className="w-full"
										aria-label="Smooth slow motion"
									>
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										{SMOOTHING.map(({ value, label }) => (
											<SelectItem key={value} value={value}>
												{label}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
								<p className="text-muted-foreground mt-1.5 text-xs">
									{retime.smoothing === "flow"
										? "Follows what moves to make the frames in between. Fast or messy motion can smear."
										: "Makes up for the frames a slowed video doesn't have."}
								</p>
							</SectionField>
						)}
						{isReversible(element) && (
							<ReverseControl element={element} trackId={trackId} />
						)}
					</SectionFields>
				</SectionContent>
			</Section>
		</>
	);
}

interface ControlProps {
	element: SpeedElement;
	/** With what is being dragged applied. */
	renderElement: SpeedElement;
	retime: RetimeConfig;
	preview: (changes: Partial<RetimeConfig>) => void;
	apply: (changes: Partial<RetimeConfig>) => void;
}

function NormalSpeed({ retime, preview, apply }: ControlProps) {
	const { curve } = retime;
	const rate = clampRetimeRate({ rate: retime.rate });
	const pendingRateRef = useRef(rate);

	const draft = usePropertyDraft({
		displayValue: formatNumberForDisplay({ value: rate, fractionDigits: 2 }),
		parse: (input) => {
			const parsed = Number.parseFloat(input);
			return Number.isNaN(parsed)
				? null
				: clampRetimeRate({
						rate: snapToStep({ value: parsed, step: SPEED_STEP }),
					});
		},
		onPreview: (next) => {
			pendingRateRef.current = next;
			preview({ rate: next, curve: undefined });
		},
		// Leaving the field untouched must not drop a curve.
		onCommit: () => {
			if (pendingRateRef.current !== rate || !curve) {
				apply({ rate: pendingRateRef.current, curve: undefined });
			}
		},
	});

	return (
		<SectionFields>
			<Slider
				aria-label="Speed"
				min={SLIDER_MIN}
				max={SLIDER_MAX}
				step={0.005}
				value={[Math.max(SLIDER_MIN, Math.log10(rate))]}
				onValueChange={([value]) => {
					const next = 10 ** value;
					const step = next < 2 ? 0.05 : next < 10 ? 0.1 : 1;
					pendingRateRef.current = Number(
						snapToStep({ value: next, step }).toFixed(2),
					);
					preview({ rate: pendingRateRef.current, curve: undefined });
				}}
				onValueCommit={() =>
					apply({ rate: pendingRateRef.current, curve: undefined })
				}
			/>
			<div className="grid grid-cols-7 gap-1">
				{QUICK_RATES.map((quick) => (
					<Button
						key={quick}
						variant={rate === quick && !curve ? "secondary" : "outline"}
						size="sm"
						className="px-0 text-xs"
						onClick={() => apply({ rate: quick, curve: undefined })}
					>
						{quick}x
					</Button>
				))}
			</div>
			<NumberField
				aria-label="Speed"
				icon={<HugeiconsIcon icon={DashboardSpeed02Icon} />}
				value={draft.displayValue}
				suffix="x"
				scrubRanges={[
					{ from: 0.01, to: 1, pixelsPerUnit: 160 },
					{ from: 1, to: 5, pixelsPerUnit: 48 },
					{ from: 5, to: 100, pixelsPerUnit: 8 },
				]}
				scrubClamp={{ min: MIN_RETIME_RATE, max: MAX_RETIME_RATE }}
				onFocus={() => {
					pendingRateRef.current = rate;
					draft.onFocus();
				}}
				onChange={draft.onChange}
				onBlur={draft.onBlur}
				onScrub={draft.scrubTo}
				onScrubEnd={draft.commitScrub}
				onReset={() => apply({ rate: 1, curve: undefined })}
				isDefault={rate === 1 && !curve}
			/>
			{curve && (
				<p className="text-muted-foreground text-xs">
					This clip follows a curve. Picking a speed here replaces it.
				</p>
			)}
		</SectionFields>
	);
}

function CurveSpeed({
	editor,
	element,
	renderElement,
	retime,
	preview,
	apply,
}: ControlProps & { editor: EditorCore }) {
	const [selected, setSelected] = useState<number | null>(null);
	const { curve } = retime;
	// Of the saved clip: a drag doesn't change how much footage there is.
	const span = getSourceSpan({ element });
	const points = curve ? getVisiblePoints({ curve, sourceSpan: span }) : null;
	const playhead = usePlayheadShare({ editor, element: renderElement, span });

	const build = (next: SpeedPoint[], preset?: string) => ({
		// A curve takes over from the single speed, which starts over after it.
		rate: 1,
		curve: {
			points: normalizePoints({ points: next }),
			span,
			offset: 0,
			...(preset && { preset }),
		},
	});
	const pick = (next: SpeedPoint[], preset: string) => {
		setSelected(null);
		apply(build(next, preset));
	};

	const point = points && selected !== null ? points[selected] : undefined;
	const canRemove =
		points !== null &&
		selected !== null &&
		selected > 0 &&
		selected < points.length - 1;
	const canAdd =
		points !== null &&
		playhead !== null &&
		points.every(({ at }) => Math.abs(at - playhead) >= MIN_POINT_GAP);

	return (
		<div className="flex flex-col gap-3">
			{points && (
				<>
					<SpeedCurveEditor
						points={points}
						selected={selected}
						playhead={playhead}
						onSelect={setSelected}
						onChange={(next) => preview(build(next))}
						onCommit={(next) => apply(build(next))}
					/>
					<div className="flex items-center gap-1.5">
						<Button
							variant="outline"
							size="sm"
							className="flex-1 text-xs"
							disabled={!canAdd && !canRemove}
							onClick={() => {
								if (canRemove) {
									setSelected(null);
									apply(build(points.filter((_, i) => i !== selected)));
								} else if (playhead !== null) {
									const added = {
										at: playhead,
										rate: getCurveRateAt({ points, at: playhead }),
									};
									const next = [...points, added].sort((a, b) => a.at - b.at);
									setSelected(next.indexOf(added));
									apply(build(next));
								}
							}}
						>
							{canRemove ? "Delete point" : "Add point at playhead"}
						</Button>
						<Button
							variant="outline"
							size="sm"
							className="text-xs"
							onClick={() => {
								const preset = SPEED_PRESETS.find(
									({ key }) => key === curve?.preset,
								);
								pick(preset?.points ?? CUSTOM_POINTS, preset?.key ?? "");
							}}
						>
							Reset
						</Button>
					</div>
					<p className="text-muted-foreground text-xs">
						{point
							? `This point: ${formatRate({ rate: point.rate })}`
							: "Click the graph to add a point, drag to change it, double-click to remove it."}
					</p>
				</>
			)}
			<div className="grid grid-cols-3 gap-1.5">
				<PresetButton
					name="None"
					isActive={!curve}
					onClick={() => {
						setSelected(null);
						if (curve) apply({ rate: 1, curve: undefined });
					}}
				/>
				<PresetButton
					name="Custom"
					points={CUSTOM_POINTS}
					isActive={curve !== undefined && !curve.preset}
					onClick={() => {
						// Goes on from the preset that is there.
						if (!curve) apply(build(CUSTOM_POINTS));
						else if (points) apply(build(points));
					}}
				/>
				{SPEED_PRESETS.map((preset) => (
					<PresetButton
						key={preset.key}
						name={preset.name}
						points={preset.points}
						isActive={curve?.preset === preset.key}
						onClick={() => pick(preset.points, preset.key)}
					/>
				))}
			</div>
		</div>
	);
}

function PresetButton({
	name,
	points,
	isActive,
	onClick,
}: {
	name: string;
	points?: SpeedPoint[];
	isActive: boolean;
	onClick: () => void;
}) {
	return (
		<button
			type="button"
			aria-pressed={isActive}
			className={cn(
				"bg-accent text-foreground/80 hover:text-foreground flex min-w-0 cursor-pointer flex-col items-center gap-1 rounded-md border border-transparent px-1.5 py-1.5",
				isActive && "border-primary text-primary-ink",
			)}
			onClick={onClick}
		>
			{points ? (
				<SpeedCurveThumbnail points={points} />
			) : (
				<span className="flex h-8 items-center text-sm">1x</span>
			)}
			<span className="w-full truncate text-center text-[0.65rem]">{name}</span>
		</button>
	);
}

/** How far into its footage the clip is right now. */
function usePlayheadShare({
	editor,
	element: { startTime, duration, retime },
	span,
}: {
	editor: EditorCore;
	element: SpeedElement;
	span: number;
}): number | null {
	const [time, setTime] = useState(() => editor.playback.getCurrentTime());
	useEffect(() => {
		const stopUpdates = editor.playback.onUpdate(setTime);
		const stopSeeks = editor.playback.onSeek(setTime);
		return () => {
			stopUpdates();
			stopSeeks();
		};
	}, [editor]);
	const clipTime = time - startTime;
	if (clipTime < 0 || clipTime > duration || span <= 0) return null;
	return Math.min(1, getSourceTimeAtClipTime({ clipTime, retime }) / span);
}

function DurationLine({ element }: { element: SpeedElement }) {
	const before = getSourceSpan({ element }) / TICKS_PER_SECOND;
	const after = element.duration / TICKS_PER_SECOND;
	return (
		<p className="text-muted-foreground mt-3 text-xs tabular-nums">
			Duration: {before.toFixed(1)}s
			{Math.abs(before - after) > 0.04 && (
				<span className="text-foreground"> → {after.toFixed(1)}s</span>
			)}
		</p>
	);
}

function ReverseControl({ element, trackId }: SpeedTabProps) {
	const editor = useEditor();
	const job = useReverseJobStore((state) => state.job);
	const ref = { trackId, elementId: element.id };
	const isReversed = "reversedFrom" in element && !!element.reversedFrom;

	if (job?.elementId === element.id) {
		return (
			<div className="flex flex-col gap-2">
				<div className="flex items-center justify-between text-sm">
					<span>Reversing… {Math.round(job.progress * 100)}%</span>
					<Button
						variant="outline"
						size="sm"
						onClick={() => job.controller.abort()}
					>
						Cancel
					</Button>
				</div>
				<Progress value={job.progress * 100} />
			</div>
		);
	}
	return (
		<div className="flex items-center justify-between">
			<span className="text-sm">Play in reverse</span>
			<Switch
				aria-label="Play in reverse"
				checked={isReversed}
				disabled={job !== null}
				onCheckedChange={(checked) => {
					if (checked) void reverseClip({ editor, ...ref });
					else playForwards({ editor, ...ref });
				}}
			/>
		</div>
	);
}
