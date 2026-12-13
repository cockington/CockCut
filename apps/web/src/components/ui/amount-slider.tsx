"use client";

import { Slider } from "./slider";

/** A slider on one line with its name and value. */
export function AmountSlider({
	label,
	value,
	min = -100,
	max = 100,
	step = 1,
	resetTo = 0,
	onChange,
	onCommit,
}: {
	label: string;
	value: number;
	min?: number;
	max?: number;
	step?: number;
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
				max={max}
				step={step}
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
