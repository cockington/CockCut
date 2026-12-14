"use client";

import { useState } from "react";
import { Slider } from "@/components/ui/slider";

/** A slider with its name and value. Clicking the value puts it back to nothing. */
export function SliderField({
	label,
	value,
	min = 0,
	max,
	step,
	format,
	onPreview,
	onCommit,
}: {
	label: string;
	value: number;
	min?: number;
	max: number;
	step: number;
	format: (value: number) => string;
	/** Left out when trying it would take too long. */
	onPreview?: (value: number) => void;
	onCommit: (value: number) => void;
}) {
	const [dragged, setDragged] = useState<number | null>(null);
	const shown = dragged ?? value;
	return (
		<div className="flex flex-col gap-2">
			<div className="flex items-center justify-between text-sm">
				<span>{label}</span>
				<button
					type="button"
					className="text-muted-foreground hover:text-foreground cursor-pointer text-xs tabular-nums"
					title="Back to nothing"
					onClick={() => onCommit(0)}
				>
					{format(shown)}
				</button>
			</div>
			<Slider
				aria-label={label}
				min={min}
				max={max}
				step={step}
				value={[shown]}
				onValueChange={([next]) => {
					setDragged(next);
					onPreview?.(next);
				}}
				onValueCommit={([next]) => {
					setDragged(null);
					onCommit(next);
				}}
			/>
		</div>
	);
}
