"use client";

import { type PointerEvent, useRef } from "react";
import type { ToneTint } from "../types";

const NEUTRAL: ToneTint = { hue: 0, amount: 0 };

/** Pulls the dark, middle or light parts towards a colour. */
export function ColorWheel({
	label,
	value = NEUTRAL,
	onChange,
	onCommit,
}: {
	label: string;
	value?: ToneTint;
	onChange: (value: ToneTint) => void;
	onCommit: () => void;
}) {
	const isDragging = useRef(false);

	const pick = (event: PointerEvent<HTMLDivElement>) => {
		const box = event.currentTarget.getBoundingClientRect();
		const x = ((event.clientX - box.left) / box.width) * 2 - 1;
		const y = 1 - ((event.clientY - box.top) / box.height) * 2;
		const degrees = Math.round((Math.atan2(y, x) * 180) / Math.PI);
		onChange({
			...value,
			hue: (degrees + 360) % 360,
			amount: Math.round(Math.min(1, Math.hypot(x, y)) * 100),
		});
	};

	const stop = () => {
		if (!isDragging.current) return;
		isDragging.current = false;
		onCommit();
	};

	const angle = (value.hue * Math.PI) / 180;
	const reach = value.amount / 2;

	return (
		<div className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
			<div
				role="application"
				aria-label={`${label} color: drag to pick, double-click to reset`}
				className="relative aspect-square w-full cursor-crosshair touch-none rounded-full border"
				style={{
					// CSS starts at the top and goes clockwise; hues start at the right.
					background: `radial-gradient(closest-side, hsl(0 0% 50%), transparent),
						conic-gradient(from 90deg, hsl(360 80% 50%), hsl(300 80% 50%),
						hsl(240 80% 50%), hsl(180 80% 50%), hsl(120 80% 50%),
						hsl(60 80% 50%), hsl(0 80% 50%))`,
				}}
				onMouseDown={(event) => event.preventDefault()}
				onPointerDown={(event) => {
					isDragging.current = true;
					event.currentTarget.setPointerCapture(event.pointerId);
					pick(event);
				}}
				onPointerMove={(event) => {
					if (isDragging.current) pick(event);
				}}
				onPointerUp={stop}
				onPointerCancel={stop}
				onDoubleClick={() => {
					onChange({ ...value, amount: 0 });
					onCommit();
				}}
			>
				<span
					className="pointer-events-none absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_#0008]"
					style={{
						left: `${50 + Math.cos(angle) * reach}%`,
						top: `${50 - Math.sin(angle) * reach}%`,
					}}
				/>
			</div>
			<span className="text-muted-foreground text-xs">{label}</span>
		</div>
	);
}
