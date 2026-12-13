"use client";

import { type PointerEvent, useRef } from "react";
import { buildCurve } from "../transform";
import type { CurveChannel, CurvePoint } from "../types";

const SIZE = 200;
const STEPS = 64;
/** Closest two points can be, and how near a click grabs one. */
const MIN_GAP = 0.02;
const GRAB_DISTANCE = 0.07;
const STRAIGHT: CurvePoint[] = [
	[0, 0],
	[1, 1],
];

const COLORS: Record<CurveChannel, string> = {
	rgb: "currentColor",
	red: "#ef4444",
	green: "#22c55e",
	blue: "#3b82f6",
};

const clamp = (value: number, min = 0, max = 1) =>
	Math.max(min, Math.min(max, value));

/** Click to add a point, drag to move it, double-click to remove it. */
export function CurveEditor({
	channel,
	points = STRAIGHT,
	onChange,
	onCommit,
}: {
	channel: CurveChannel;
	points?: CurvePoint[];
	onChange: (points: CurvePoint[]) => void;
	onCommit: () => void;
}) {
	const dragRef = useRef<{ index: number; points: CurvePoint[] } | null>(null);

	const getPosition = (event: {
		currentTarget: SVGSVGElement;
		clientX: number;
		clientY: number;
	}): CurvePoint => {
		const box = event.currentTarget.getBoundingClientRect();
		return [
			clamp((event.clientX - box.left) / box.width),
			clamp(1 - (event.clientY - box.top) / box.height),
		];
	};

	const findPoint = ([x, y]: CurvePoint) => {
		const distances = points.map(([px, py]) => Math.hypot(px - x, py - y));
		const closest = Math.min(...distances);
		return closest < GRAB_DISTANCE ? distances.indexOf(closest) : -1;
	};

	const onPointerDown = (event: PointerEvent<SVGSVGElement>) => {
		const position = getPosition(event);
		let index = findPoint(position);
		let next = points;
		if (index < 0) {
			const [x] = position;
			if (points.some(([px]) => Math.abs(px - x) < MIN_GAP)) return;
			next = [...points, position].sort((a, b) => a[0] - b[0]);
			index = next.indexOf(position);
			onChange(next);
		}
		dragRef.current = { index, points: next };
		event.currentTarget.setPointerCapture(event.pointerId);
	};

	const onPointerMove = (event: PointerEvent<SVGSVGElement>) => {
		const drag = dragRef.current;
		if (!drag) return;
		const [x, y] = getPosition(event);
		const { index, points: current } = drag;
		const before = index > 0 ? current[index - 1][0] + MIN_GAP : 0;
		const after =
			index < current.length - 1 ? current[index + 1][0] - MIN_GAP : 1;
		drag.points = current.map((point, other) =>
			other === index ? [clamp(x, before, after), y] : point,
		);
		onChange(drag.points);
	};

	const onPointerUp = () => {
		if (!dragRef.current) return;
		dragRef.current = null;
		onCommit();
	};

	const curve = buildCurve({ points });
	const line = Array.from({ length: STEPS + 1 }, (_, step) => {
		const x = step / STEPS;
		return `${x * SIZE},${(1 - clamp(curve(x))) * SIZE}`;
	}).join(" ");

	return (
		<svg
			role="application"
			aria-label="Curve: click to add a point, drag to move it, double-click to remove it"
			viewBox={`0 0 ${SIZE} ${SIZE}`}
			className="bg-accent text-foreground w-full cursor-crosshair touch-none rounded-md"
			style={{ overflow: "visible" }}
			// Keeps double clicks from selecting the text around.
			onMouseDown={(event) => event.preventDefault()}
			onPointerDown={onPointerDown}
			onPointerMove={onPointerMove}
			onPointerUp={onPointerUp}
			onPointerCancel={onPointerUp}
			onDoubleClick={(event) => {
				const index = findPoint(getPosition(event));
				if (index <= 0 || index === points.length - 1) return;
				onChange(points.filter((_, other) => other !== index));
				onCommit();
			}}
		>
			{[1, 2, 3].map((step) => (
				<path
					key={step}
					d={`M${(step * SIZE) / 4} 0V${SIZE}M0 ${(step * SIZE) / 4}H${SIZE}`}
					className="stroke-border"
					strokeWidth={1}
				/>
			))}
			<path
				d={`M0 ${SIZE}L${SIZE} 0`}
				className="stroke-border"
				strokeWidth={1}
				strokeDasharray="4 4"
			/>
			<polyline
				points={line}
				fill="none"
				stroke={COLORS[channel]}
				strokeWidth={2}
			/>
			{points.map(([x, y], index) => (
				<circle
					// biome-ignore lint/suspicious/noArrayIndexKey: points have nothing else
					key={index}
					cx={x * SIZE}
					cy={(1 - y) * SIZE}
					r={4.5}
					fill={COLORS[channel]}
					className="stroke-background"
					strokeWidth={1.5}
				/>
			))}
		</svg>
	);
}
