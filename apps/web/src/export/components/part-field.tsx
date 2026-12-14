"use client";

import { formatTimecode } from "opencut-wasm";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { useEditor } from "@/editor/use-editor";
import type { ExportRange } from "@/export";
import { getTicksPerFrame } from "@/export/frames";
import { clampRange } from "@/export/settings";
import { roundMediaTime } from "@/wasm";

/** Which part of the timeline goes into the file. */
export function PartField({
	range,
	onChange,
}: {
	range: ExportRange | undefined;
	onChange: (range: ExportRange | undefined) => void;
}) {
	const editor = useEditor();
	const fps = useEditor((e) => e.project.getActive().settings.fps);
	const duration = useEditor((e) => e.timeline.getTotalDuration());
	const ticksPerFrame = getTicksPerFrame(fps);
	const { start, end } = clampRange({ range, duration, ticksPerFrame });

	const change = (next: ExportRange) => {
		const toFrame = (ticks: number) =>
			Math.round(ticks / ticksPerFrame) * ticksPerFrame;
		const snapped = clampRange({
			range: {
				start: toFrame(next.start),
				// The end of the last clip can fall between two frames.
				end: next.end >= duration ? duration : toFrame(next.end),
			},
			duration,
			ticksPerFrame,
		});
		const isEverything = snapped.start === 0 && snapped.end === duration;
		onChange(isEverything ? undefined : snapped);
	};

	const playhead = editor.playback.getCurrentTime();
	const selected = editor.timeline
		.getElementsWithTracks({
			elements: editor.selection.getSelectedElements(),
		})
		.map(({ element }) => element);
	const show = (time: number) =>
		formatTimecode({
			time: roundMediaTime({ time }),
			format: "HH:MM:SS:FF",
			rate: fps,
		}) ?? "";

	return (
		<div className="flex flex-col gap-3">
			<div className="flex items-center justify-between">
				<Label>Part of the video</Label>
				<span className="text-muted-foreground font-mono text-xs">
					{range ? `${show(start)} – ${show(end)}` : "Everything"}
				</span>
			</div>
			<Slider
				aria-label="Part of the video"
				min={0}
				max={Math.max(1, duration)}
				step={1}
				minStepsBetweenThumbs={ticksPerFrame}
				value={[start, end]}
				onValueChange={([nextStart, nextEnd]) =>
					change({ start: nextStart, end: nextEnd })
				}
			/>
			<div className="flex flex-wrap gap-2">
				<Button
					variant="secondary"
					size="sm"
					disabled={playhead >= end}
					onClick={() => change({ start: playhead, end })}
				>
					From playhead
				</Button>
				<Button
					variant="secondary"
					size="sm"
					disabled={playhead <= start}
					onClick={() => change({ start, end: playhead })}
				>
					To playhead
				</Button>
				{selected.length > 0 && (
					<Button
						variant="secondary"
						size="sm"
						onClick={() =>
							change({
								start: Math.min(...selected.map((clip) => clip.startTime)),
								end: Math.max(
									...selected.map((clip) => clip.startTime + clip.duration),
								),
							})
						}
					>
						Selected clips
					</Button>
				)}
				{range && (
					<Button
						variant="secondary"
						size="sm"
						onClick={() => onChange(undefined)}
					>
						Everything
					</Button>
				)}
			</div>
		</div>
	);
}
