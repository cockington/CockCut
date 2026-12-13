"use client";

import type { ReactNode } from "react";
import { useAssetsPanelStore } from "@/components/editor/panels/assets/assets-panel-store";
import { Section, SectionContent, SectionFields } from "@/components/section";
import { Button } from "@/components/ui/button";
import { ColorPicker } from "@/components/ui/color-picker";
import { Label } from "@/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { useEditor } from "@/editor/use-editor";
import type { TextElement } from "@/timeline";
import { removeEffect, setFill, toHexColor } from "../edit";
import { isGradient } from "../paint";
import { getTextEffect, getTextTemplate } from "../presets";
import type {
	BoxShape,
	Paint,
	TextBox,
	TextLook,
	TextOutline,
	WarpName,
} from "../types";

const BOX_SHAPES: { shape: BoxShape; name: string }[] = [
	{ shape: "rect", name: "Rectangle" },
	{ shape: "pill", name: "Pill" },
	{ shape: "slant", name: "Slanted" },
	{ shape: "ribbon", name: "Ribbon" },
	{ shape: "tag", name: "Price tag" },
	{ shape: "brush", name: "Brush" },
	{ shape: "tape", name: "Tape" },
	{ shape: "torn", name: "Torn paper" },
	{ shape: "underline", name: "Underline" },
	{ shape: "strike", name: "Marker" },
	{ shape: "bar", name: "Side bar" },
	{ shape: "brackets", name: "Brackets" },
	{ shape: "corners", name: "Corners" },
	{ shape: "bubble", name: "Speech, left" },
	{ shape: "bubble-right", name: "Speech, right" },
	{ shape: "thought", name: "Thought" },
	{ shape: "burst", name: "Burst" },
	{ shape: "cloud", name: "Cloud" },
	{ shape: "ellipse", name: "Oval" },
	{ shape: "heart", name: "Heart" },
	{ shape: "window", name: "Window" },
	{ shape: "ticket", name: "Ticket" },
	{ shape: "film", name: "Film strip" },
];

const WARPS: { name: WarpName; label: string }[] = [
	{ name: "arc-up", label: "Arch" },
	{ name: "arc-down", label: "Smile" },
	{ name: "wave", label: "Wave" },
	{ name: "rise", label: "Rising" },
	{ name: "fall", label: "Falling" },
	{ name: "bulge", label: "Bulge" },
	{ name: "pinch", label: "Pinch" },
	{ name: "jumble", label: "Jumble" },
	{ name: "steps", label: "Steps" },
];

type Change = (look: TextLook) => void;

export function TextStyleTab({
	element,
	trackId,
}: {
	element: TextElement;
	trackId: string;
}) {
	const editor = useEditor();
	const setActiveTab = useAssetsPanelStore((state) => state.setActiveTab);
	const setTextPanel = useAssetsPanelStore((state) => state.setTextPanel);
	const look = element.look ?? {};
	const ref = { trackId, elementId: element.id };

	const preview: Change = (next) =>
		editor.timeline.previewElements({
			updates: [{ ...ref, updates: { look: next } }],
		});
	const commit = () => queueMicrotask(() => editor.timeline.commitPreview());
	const set = (next: TextLook | undefined) =>
		editor.timeline.updateElements({
			updates: [{ ...ref, patch: { look: next } }],
		});

	const preset =
		look.preset &&
		(getTextEffect(look.preset)?.name ?? getTextTemplate(look.preset)?.name);
	const textColor =
		typeof element.params.color === "string" ? element.params.color : "#ffffff";
	const { fill } = look;
	const gradient = isGradient(fill) ? fill : null;
	const firstFill =
		gradient?.colors[0] ?? toHexColor({ paint: fill ?? textColor });
	const isHollow = fill === "transparent";
	const outline = look.outlines?.[0];
	const glow = look.glows?.[0];
	const shadow = look.shadows?.[0];
	const { depth, warp } = look;
	const box = look.boxes?.[0];

	const setOutline = (part: Partial<TextOutline>): TextLook => ({
		...look,
		outlines: look.outlines?.map((entry, index) =>
			index === 0 ? { ...entry, ...part } : entry,
		),
		// Lines with outlines of their own would ignore this one.
		lines: look.lines?.map(({ outlines: _outlines, ...line }) => line),
	});
	const setBox = (part: Partial<TextBox>): TextLook => ({
		...look,
		boxes: look.boxes?.map((entry, index) =>
			index === 0 ? { ...entry, ...part } : entry,
		),
	});
	const setGlowColor = (color: string): TextLook => ({
		...look,
		glows: look.glows?.map((entry) => ({ ...entry, color })),
	});
	const setGlowSize = (size: number): TextLook => ({
		...look,
		glows: look.glows?.map((entry) => ({
			...entry,
			size: (entry.size / Math.max(0.01, glow?.size ?? 1)) * size,
		})),
	});
	const setShadow = (part: Partial<NonNullable<typeof shadow>>): TextLook => ({
		...look,
		shadows: look.shadows?.map((entry, index) =>
			index === 0 ? { ...entry, ...part } : entry,
		),
	});
	const without = (key: keyof TextLook): TextLook => ({
		...look,
		[key]: undefined,
	});

	return (
		<Section sectionKey={`${element.id}:text-style`}>
			<SectionContent className="pt-4">
				<SectionFields>
					<div className="flex items-center gap-2">
						<Button
							variant="secondary"
							size="sm"
							className="min-w-0 flex-1"
							onClick={() => {
								setTextPanel("effects");
								setActiveTab("text");
							}}
						>
							<span className="truncate">
								{preset ?? "Choose an effect..."}
							</span>
						</Button>
						{element.look && (
							<Button
								variant="ghost"
								size="sm"
								onClick={() => set(removeEffect({ look: element.look }))}
							>
								Remove
							</Button>
						)}
					</div>

					<Group
						label="Fill"
						isOn={!isHollow}
						onToggle={(isOn) =>
							set(
								isOn
									? setFill({ look, fill: undefined })
									: {
											...setFill({ look, fill: "transparent" }),
											// Hollow letters with no outline would be invisible.
											outlines: look.outlines?.length
												? look.outlines
												: [{ paint: textColor, width: 0.03 }],
										},
							)
						}
					>
						<Color
							value={firstFill}
							onChange={(color) =>
								preview(
									setFill({
										look,
										fill: gradient
											? {
													...gradient,
													colors: [color, ...gradient.colors.slice(1)],
												}
											: color,
									}),
								)
							}
							onCommit={commit}
						/>
					</Group>
					{!isHollow && (
						<Group
							label="Gradient"
							isOn={gradient !== null}
							onToggle={(isOn) =>
								set(
									setFill({
										look,
										fill: isOn
											? {
													colors: [firstFill, "#ff3b5c"],
													angle: 90,
													by: "line",
												}
											: firstFill,
									}),
								)
							}
						>
							{gradient && (
								<>
									<Color
										value={toHexColor({
											paint: gradient.colors[gradient.colors.length - 1],
										})}
										onChange={(color) =>
											preview(
												setFill({
													look,
													fill: {
														...gradient,
														colors: [...gradient.colors.slice(0, -1), color],
													},
												}),
											)
										}
										onCommit={commit}
									/>
									<Range
										label="Angle"
										value={gradient.angle ?? 0}
										max={360}
										step={5}
										format={(value) => `${value}°`}
										onChange={(angle) =>
											preview(setFill({ look, fill: { ...gradient, angle } }))
										}
										onCommit={commit}
									/>
								</>
							)}
						</Group>
					)}

					<Group
						label="Outline"
						isOn={outline !== undefined}
						onToggle={(isOn) =>
							set(
								isOn
									? { ...look, outlines: [{ paint: "#111111", width: 0.06 }] }
									: without("outlines"),
							)
						}
					>
						{outline && (
							<>
								<Color
									value={toHexColor({ paint: outline.paint })}
									onChange={(paint) => preview(setOutline({ paint }))}
									onCommit={commit}
								/>
								<Range
									label="Width"
									value={outline.width}
									min={0.005}
									max={0.2}
									onChange={(width) => preview(setOutline({ width }))}
									onCommit={commit}
								/>
							</>
						)}
					</Group>

					<Group
						label="Glow"
						isOn={glow !== undefined}
						onToggle={(isOn) =>
							set(
								isOn
									? {
											...look,
											glows: [
												{ color: "#ffe135", size: 0.6 },
												{ color: "#ffe135", size: 0.25 },
											],
										}
									: without("glows"),
							)
						}
					>
						{glow && (
							<>
								<Color
									value={toHexColor({ paint: glow.color })}
									onChange={(color) => preview(setGlowColor(color))}
									onCommit={commit}
								/>
								<Range
									label="Size"
									value={glow.size}
									min={0.05}
									max={1.5}
									onChange={(size) => preview(setGlowSize(size))}
									onCommit={commit}
								/>
							</>
						)}
					</Group>

					<Group
						label="Shadow"
						isOn={shadow !== undefined}
						onToggle={(isOn) =>
							set(
								isOn
									? {
											...look,
											shadows: [
												{ color: "#000000", x: 0.05, y: 0.05, blur: 0.08 },
											],
										}
									: without("shadows"),
							)
						}
					>
						{shadow && (
							<>
								<Color
									value={toHexColor({ paint: shadow.color })}
									onChange={(color) => preview(setShadow({ color }))}
									onCommit={commit}
								/>
								<Range
									label="Right"
									value={shadow.x}
									min={-0.4}
									max={0.4}
									onChange={(x) => preview(setShadow({ x }))}
									onCommit={commit}
								/>
								<Range
									label="Down"
									value={shadow.y}
									min={-0.4}
									max={0.4}
									onChange={(y) => preview(setShadow({ y }))}
									onCommit={commit}
								/>
								<Range
									label="Blur"
									value={shadow.blur}
									max={0.6}
									onChange={(blur) => preview(setShadow({ blur }))}
									onCommit={commit}
								/>
							</>
						)}
					</Group>

					<Group
						label="3D"
						isOn={depth !== undefined}
						onToggle={(isOn) =>
							set(
								isOn
									? { ...look, depth: { color: "#8a4a08", x: 0.08, y: 0.08 } }
									: without("depth"),
							)
						}
					>
						{depth && (
							<>
								<Color
									value={toHexColor({ paint: depth.color })}
									onChange={(color) =>
										preview({ ...look, depth: { ...depth, color } })
									}
									onCommit={commit}
								/>
								<Range
									label="Right"
									value={depth.x}
									min={-0.5}
									max={0.5}
									onChange={(x) => preview({ ...look, depth: { ...depth, x } })}
									onCommit={commit}
								/>
								<Range
									label="Down"
									value={depth.y}
									min={-0.5}
									max={0.5}
									onChange={(y) => preview({ ...look, depth: { ...depth, y } })}
									onCommit={commit}
								/>
							</>
						)}
					</Group>

					<Group
						label="Shape behind"
						isOn={box !== undefined}
						onToggle={(isOn) =>
							set(
								isOn
									? {
											...look,
											boxes: [
												{
													shape: "rect",
													fill: "#111111",
													padding: [0.4, 0.15],
													radius: 0.15,
												},
											],
										}
									: without("boxes"),
							)
						}
					>
						{box && (
							<>
								<Choice
									label="Shape behind the text"
									value={box.shape}
									options={BOX_SHAPES.map(({ shape, name }) => ({
										value: shape,
										name,
									}))}
									onChange={(shape) => set(setBox({ shape }))}
								/>
								<Color
									value={toHexColor({
										paint: box.fill ?? box.outline?.color ?? "#ffffff",
									})}
									onChange={(color) =>
										preview(
											setBox(
												box.fill || !box.outline
													? { fill: color }
													: { outline: { ...box.outline, color } },
											),
										)
									}
									onCommit={commit}
								/>
								<Range
									label="Padding"
									value={box.padding?.[0] ?? 0.35}
									max={1.5}
									onChange={(x) =>
										preview(
											setBox({
												padding: [
													x,
													x *
														(box.padding?.[0]
															? box.padding[1] / box.padding[0]
															: 0.4),
												],
											}),
										)
									}
									onCommit={commit}
								/>
							</>
						)}
					</Group>

					<Group
						label="Curve"
						isOn={warp !== undefined}
						onToggle={(isOn) =>
							set(
								isOn
									? { ...look, warp: { name: "arc-up", amount: 0.45 } }
									: without("warp"),
							)
						}
					>
						{warp && (
							<>
								<Choice
									label="Curve"
									value={warp.name}
									options={WARPS.map(({ name, label }) => ({
										value: name,
										name: label,
									}))}
									onChange={(name) => set({ ...look, warp: { ...warp, name } })}
								/>
								<Range
									label="Amount"
									value={warp.amount}
									min={0.1}
									max={2.5}
									onChange={(amount) =>
										preview({ ...look, warp: { ...warp, amount } })
									}
									onCommit={commit}
								/>
							</>
						)}
					</Group>

					<Group
						label="All caps"
						isOn={look.isUppercase ?? false}
						onToggle={(isOn) =>
							set({ ...look, isUppercase: isOn || undefined })
						}
					/>

					<div className="flex flex-col gap-2">
						<Label>Spoken word color</Label>
						<Color
							value={toHexColor({ paint: look.accent ?? "#ffe135" })}
							onChange={(accent) => preview({ ...look, accent })}
							onCommit={commit}
						/>
					</div>
				</SectionFields>
			</SectionContent>
		</Section>
	);
}

function Group({
	label,
	isOn,
	onToggle,
	children,
}: {
	label: string;
	isOn: boolean;
	onToggle: (isOn: boolean) => void;
	children?: ReactNode;
}) {
	return (
		<div className="flex flex-col gap-2">
			<div className="flex items-center justify-between">
				<Label>{label}</Label>
				<Switch aria-label={label} checked={isOn} onCheckedChange={onToggle} />
			</div>
			{isOn && children}
		</div>
	);
}

function Color({
	value,
	onChange,
	onCommit,
}: {
	value: Paint & string;
	onChange: (color: string) => void;
	onCommit: () => void;
}) {
	return (
		<ColorPicker
			value={value.replace(/^#/, "").toUpperCase()}
			onChange={(color) => onChange(`#${color}`)}
			onChangeEnd={(color) => {
				onChange(`#${color}`);
				onCommit();
			}}
		/>
	);
}

function Range({
	label,
	value,
	min = 0,
	max,
	step = 0.005,
	format = (current) => current.toFixed(2),
	onChange,
	onCommit,
}: {
	label: string;
	value: number;
	min?: number;
	max: number;
	step?: number;
	format?: (value: number) => string;
	onChange: (value: number) => void;
	onCommit: () => void;
}) {
	return (
		<div className="flex items-center gap-3">
			<span className="text-muted-foreground w-14 shrink-0 text-xs">
				{label}
			</span>
			<Slider
				aria-label={label}
				min={min}
				max={max}
				step={step}
				value={[value]}
				onValueChange={([next]) => onChange(next)}
				onValueCommit={onCommit}
			/>
			<span className="text-muted-foreground w-9 shrink-0 text-right text-xs tabular-nums">
				{format(value)}
			</span>
		</div>
	);
}

function Choice<TValue extends string>({
	label,
	value,
	options,
	onChange,
}: {
	label: string;
	value: TValue;
	options: { value: TValue; name: string }[];
	onChange: (value: TValue) => void;
}) {
	return (
		<Select
			value={value}
			onValueChange={(next) => {
				const option = options.find((entry) => entry.value === next);
				if (option) onChange(option.value);
			}}
		>
			<SelectTrigger aria-label={label}>
				<SelectValue />
			</SelectTrigger>
			<SelectContent>
				{options.map((option) => (
					<SelectItem key={option.value} value={option.value}>
						{option.name}
					</SelectItem>
				))}
			</SelectContent>
		</Select>
	);
}
