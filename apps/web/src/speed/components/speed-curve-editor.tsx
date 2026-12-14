"use client";

import { type PointerEvent, useRef } from "react";
import {
	getCurveRateAt,
	MAX_CURVE_RATE,
	MIN_CURVE_RATE,
	type SpeedPoint,
} from "@/retime";

const WIDTH = 240;
const HEIGHT = 150;
const STEPS = 120;
const MIN_GAP = 0.02;
/** In pixels. */
const GRAB_DISTANCE = 14;
const LINES = [10, 5, 2, 1, 0.5, 0.2, 0.1];

const clamp = (value: number, min = 0, max = 1) =>
	Math.max(min, Math.min(max, value));

/** 1x sits in the middle, with as much room to speed up as to slow down. */
const getHeight = (rate: number) =>
	Math.log(rate / MIN_CURVE_RATE) / Math.log(MAX_CURVE_RATE / MIN_CURVE_RATE);
const getRate = (height: number) => {
	const rate = MIN_CURVE_RATE * (MAX_CURVE_RATE / MIN_CURVE_RATE) ** height;
	// Easy to get back to normal speed.
	return Math.abs(rate - 1) < 0.06 ? 1 : Number(rate.toFixed(2));
};

const getLine = ({
	points,
	width,
	height,
	steps,
}: {
	points: SpeedPoint[];
	width: number;
	height: number;
	steps: number;
}) =>
	Array.from({ length: steps + 1 }, (_, step) => {
		const at = step / steps;
		const y = (1 - getHeight(getCurveRateAt({ points, at }))) * height;
		return `${(at * width).toFixed(1)},${y.toFixed(1)}`;
	}).join(" ");

export function SpeedCurveThumbnail({ points }: { points: SpeedPoint[] }) {
	return (
		<svg
			viewBox="-2 -2 64 36"
			aria-hidden="true"
			className="h-8 w-full"
			preserveAspectRatio="none"
		>
			<path d="M0 16H60" className="stroke-border" strokeWidth={1} />
			<polyline
				points={getLine({ points, width: 60, height: 32, steps: 48 })}
				fill="none"
				stroke="currentColor"
				strokeWidth={1.75}
				strokeLinejoin="round"
			/>
		</svg>
	);
}

/** Click to add a point, drag to move it, double-click to remove it. */
export function SpeedCurveEditor({
	points,
	selected,
	playhead,
	onSelect,
	onChange,
	onCommit,
}: {
	points: SpeedPoint[];
	selected: number | null;
	/** Where playback is, from 0 to 1, if it's inside the clip. */
	playhead: number | null;
	onSelect: (index: number | null) => void;
	onChange: (points: SpeedPoint[]) => void;
	onCommit: (points: SpeedPoint[]) => void;
}) {
	const dragRef = useRef<{
		index: number;
		points: SpeedPoint[];
		hasMoved: boolean;
	} | null>(null);

	const getPosition = (event: {
		currentTarget: SVGSVGElement;
		clientX: number;
		clientY: number;
	}) => {
		const box = event.currentTarget.getBoundingClientRect();
		const x = event.clientX - box.left;
		const y = event.clientY - box.top;
		const distances = points.map(({ at, rate }) =>
			Math.hypot(at * box.width - x, (1 - getHeight(rate)) * box.height - y),
		);
		const closest = Math.min(...distances);
		return {
			at: clamp(x / box.width),
			rate: getRate(clamp(1 - y / box.height)),
			index: closest < GRAB_DISTANCE ? distances.indexOf(closest) : -1,
		};
	};

	const onPointerDown = (event: PointerEvent<SVGSVGElement>) => {
		const { at, rate, index: found } = getPosition(event);
		let index = found;
		let next = points;
		if (index < 0) {
			if (points.some((point) => Math.abs(point.at - at) < MIN_GAP)) return;
			const point = { at, rate };
			next = [...points, point].sort((a, b) => a.at - b.at);
			index = next.indexOf(point);
			onChange(next);
		}
		onSelect(index);
		dragRef.current = { index, points: next, hasMoved: next !== points };
		event.currentTarget.setPointerCapture(event.pointerId);
	};

	const onPointerMove = (event: PointerEvent<SVGSVGElement>) => {
		const drag = dragRef.current;
		if (!drag) return;
		const { at, rate } = getPosition(event);
		const { index, points: current } = drag;
		const isEdge = index === 0 || index === current.length - 1;
		const next = current.map((point, other) =>
			other === index
				? {
						at: isEdge
							? point.at
							: clamp(
									at,
									current[index - 1].at + MIN_GAP,
									current[index + 1].at - MIN_GAP,
								),
						rate,
					}
				: point,
		);
		if (
			next[index].at === current[index].at &&
			next[index].rate === current[index].rate
		) {
			return;
		}
		dragRef.current = { index, points: next, hasMoved: true };
		onChange(next);
	};

	const onPointerUp = () => {
		const drag = dragRef.current;
		dragRef.current = null;
		if (drag?.hasMoved) onCommit(drag.points);
	};

	return (
		<svg
			role="application"
			aria-label="Speed curve: click to add a point, drag to move it, double-click to remove it"
			viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
			className="bg-accent text-primary-ink w-full cursor-crosshair touch-none rounded-md"
			style={{ overflow: "visible" }}
			// Keeps double clicks from selecting the text around.
			onMouseDown={(event) => event.preventDefault()}
			onPointerDown={onPointerDown}
			onPointerMove={onPointerMove}
			onPointerUp={onPointerUp}
			onPointerCancel={onPointerUp}
			onDoubleClick={(event) => {
				const { index } = getPosition(event);
				if (index <= 0 || index === points.length - 1) return;
				onSelect(null);
				onCommit(points.filter((_, other) => other !== index));
			}}
		>
			{LINES.map((rate) => {
				const y = (1 - getHeight(rate)) * HEIGHT;
				return (
					<g key={rate}>
						<path
							d={`M0 ${y}H${WIDTH}`}
							className={
								rate === 1 ? "stroke-muted-foreground/50" : "stroke-border"
							}
							strokeWidth={1}
							strokeDasharray={rate === 1 ? "4 4" : undefined}
						/>
						<text
							x={WIDTH - 3}
							y={clamp(y - 2, 8, HEIGHT - 3)}
							textAnchor="end"
							className="fill-muted-foreground text-[7px] select-none"
						>
							{rate}x
						</text>
					</g>
				);
			})}
			{playhead !== null && (
				<path
					d={`M${playhead * WIDTH} 0V${HEIGHT}`}
					className="stroke-foreground/60"
					strokeWidth={1}
				/>
			)}
			<polyline
				points={getLine({ points, width: WIDTH, height: HEIGHT, steps: STEPS })}
				fill="none"
				stroke="currentColor"
				strokeWidth={2}
				strokeLinejoin="round"
			/>
			{points.map(({ at, rate }, index) => (
				<circle
					// biome-ignore lint/suspicious/noArrayIndexKey: points have nothing else
					key={index}
					cx={at * WIDTH}
					cy={(1 - getHeight(rate)) * HEIGHT}
					r={index === selected ? 6 : 4.5}
					fill="currentColor"
					className="stroke-background"
					strokeWidth={1.5}
				/>
			))}
		</svg>
	);
}
