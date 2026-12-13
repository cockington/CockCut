"use client";

import { Delete02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@/components/ui/button";
import { PopoverContent } from "@/components/ui/popover";
import { Slider } from "@/components/ui/slider";

/** What opens when a transition or animation on the timeline is clicked. */
export function LookEditor({
	name,
	noun,
	seconds,
	minSeconds,
	maxSeconds,
	onDurationChange,
	onDurationCommit,
	onReplace,
	onApplyToAll,
	onRemove,
}: {
	name: string;
	noun: string;
	seconds: number;
	minSeconds: number;
	maxSeconds: number;
	onDurationChange: (seconds: number) => void;
	onDurationCommit: () => void;
	onReplace: () => void;
	onApplyToAll: () => void;
	onRemove: () => void;
}) {
	return (
		<PopoverContent
			side="top"
			className="flex w-64 flex-col gap-3"
			onMouseDown={(event) => event.stopPropagation()}
		>
			<div className="flex items-center justify-between">
				<span className="text-sm font-medium">{name}</span>
				<Button
					variant="ghost"
					size="icon"
					aria-label={`Remove ${noun}`}
					onClick={onRemove}
				>
					<HugeiconsIcon icon={Delete02Icon} />
				</Button>
			</div>
			<div className="flex items-center gap-3">
				<Slider
					aria-label={`Duration of the ${noun}`}
					min={Math.min(minSeconds, maxSeconds)}
					max={maxSeconds}
					step={0.05}
					value={[seconds]}
					onValueChange={([value]) => onDurationChange(value)}
					// With the keyboard, the slider commits just before it reports the change.
					onValueCommit={() => queueMicrotask(onDurationCommit)}
				/>
				<span className="text-muted-foreground w-10 shrink-0 text-right text-xs tabular-nums">
					{seconds.toFixed(2)}s
				</span>
			</div>
			<div className="flex gap-2">
				<Button
					variant="secondary"
					size="sm"
					className="flex-1"
					onClick={onReplace}
				>
					Replace
				</Button>
				<Button
					variant="secondary"
					size="sm"
					className="flex-1"
					onClick={onApplyToAll}
				>
					Apply to all
				</Button>
			</div>
		</PopoverContent>
	);
}
