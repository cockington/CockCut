"use client";

import { Check, Copy, Download, RotateCcw } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { isTransparentBackground } from "@/background/color";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useEditor } from "@/editor/use-editor";
import {
	type ExportOptions,
	type ExportRange,
	getExportFilename,
} from "@/export";
import { getTicksPerFrame } from "@/export/frames";
import {
	clampRange,
	DEFAULT_AUDIO_BITRATE,
	estimateAudioBytes,
	estimateGifBytes,
	estimateVideoBytes,
	FORMAT_CODECS,
	formatBytes,
	formatTimeLeft,
	getExportSize,
	getVideoBitrate,
} from "@/export/settings";
import { type ExportTab, useExportSettings } from "@/export/settings-store";
import { floatToFrameRate, frameRateToFloat } from "@/fps/utils";
import { downloadBlob } from "@/utils/browser";
import { cn } from "@/utils/ui";
import { TICKS_PER_SECOND } from "@/wasm";
import { CoverPanel } from "./cover-panel";
import { AudioFields, GifFields, VideoFields } from "./format-fields";
import { PartField } from "./part-field";

/** What the choices add up to, for the encoder and for the person. */
function useExportPlan({ range }: { range: ExportRange | undefined }): {
	options: ExportOptions;
	summary: string;
	recommendedBitrate: number;
} {
	const { tab, video, gif, audio } = useExportSettings();
	const { canvasSize, fps: projectFps } = useEditor(
		(e) => e.project.getActive().settings,
	);
	const duration = useEditor((e) => e.timeline.getTotalDuration());
	const part = clampRange({
		range,
		duration,
		ticksPerFrame: getTicksPerFrame(projectFps),
	});
	const seconds = (part.end - part.start) / TICKS_PER_SECOND;

	const codec = video.codec ?? FORMAT_CODECS[video.format][0];
	const videoFps = video.fps ? floatToFrameRate(video.fps) : projectFps;
	const videoSize = getExportSize({
		canvasSize,
		resolution: video.resolution,
	});
	const recommendedBitrate = getVideoBitrate({
		size: videoSize,
		fps: frameRateToFloat(videoFps),
		codec,
		quality: video.quality,
	});
	const summarize = (details: string[], bytes: number) =>
		[
			...details,
			seconds < 60
				? `${seconds.toFixed(1)} s`
				: `${Math.floor(seconds / 60)} min ${Math.floor(seconds % 60)} s`,
			`about ${formatBytes(bytes)}`,
		].join(" · ");

	switch (tab) {
		case "gif": {
			const size = getExportSize({ canvasSize, resolution: gif.resolution });
			return {
				recommendedBitrate,
				options: {
					format: "gif",
					quality: video.quality,
					resolution: gif.resolution,
					fps: floatToFrameRate(gif.fps),
					keepTransparency: gif.keepTransparency,
					range,
				},
				summary: summarize(
					[`${size.width} × ${size.height}`, `${gif.fps} fps`],
					estimateGifBytes({ seconds, size, fps: gif.fps }),
				),
			};
		}
		case "audio":
			return {
				recommendedBitrate,
				options: {
					format: audio.format,
					quality: video.quality,
					audioBitrate: audio.bitrate,
					range,
				},
				summary: summarize(
					[audio.format.toUpperCase()],
					estimateAudioBytes({ seconds, ...audio }),
				),
			};
		case "video":
			return {
				recommendedBitrate,
				options: {
					format: video.format,
					codec,
					quality: video.quality,
					bitrate: video.bitrate ?? undefined,
					resolution: video.resolution ?? undefined,
					fps: videoFps,
					includeAudio: video.includeAudio,
					startWithCover: video.startWithCover,
					range,
				},
				summary: summarize(
					[
						`${videoSize.width} × ${videoSize.height}`,
						`${Number(frameRateToFloat(videoFps).toFixed(2))} fps`,
					],
					estimateVideoBytes({
						seconds,
						bitrate: video.bitrate ?? recommendedBitrate,
						audioBitrate: video.includeAudio ? DEFAULT_AUDIO_BITRATE : 0,
					}),
				),
			};
	}
}

export function ExportDialog({
	open,
	onOpenChange,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const editor = useEditor();
	const isExporting = useEditor((e) => e.project.getExportState().isExporting);
	return (
		<Dialog
			open={open}
			onOpenChange={(next) => {
				// Only Cancel stops an export, not a stray click next to it.
				if (isExporting) return;
				if (!next) editor.project.clearExportState();
				onOpenChange(next);
			}}
		>
			<DialogContent
				className={cn(
					"max-w-3xl",
					// The close button, which would do nothing meanwhile.
					isExporting && "[&>button:last-child]:hidden",
				)}
				aria-describedby={undefined}
			>
				<ExportForm onDone={() => onOpenChange(false)} />
			</DialogContent>
		</Dialog>
	);
}

function ExportForm({ onDone }: { onDone: () => void }) {
	const editor = useEditor();
	const { metadata, settings } = useEditor((e) => e.project.getActive());
	const duration = useEditor((e) => e.timeline.getTotalDuration());
	const { isExporting, progress, secondsLeft, result } = useEditor((e) =>
		e.project.getExportState(),
	);
	const { tab, setTab } = useExportSettings();
	const [name, setName] = useState(metadata.name);
	const [range, setRange] = useState<ExportRange>();
	const { options, summary, recommendedBitrate } = useExportPlan({ range });

	const handleExport = async () => {
		editor.playback.pause();
		const { success, blob } = await editor.project.export({ options });
		if (!success || !blob) {
			// Errors stay on screen.
			if (editor.project.getExportState().result?.cancelled) {
				editor.project.clearExportState();
			}
			return;
		}
		const filename = getExportFilename({ name, format: options.format });
		downloadBlob({ blob, filename });
		toast.success(`Saved ${filename} (${formatBytes(blob.size)})`);
		editor.project.clearExportState();
		onDone();
	};

	if (isExporting) {
		return (
			<div className="flex flex-col gap-4 p-6">
				<DialogTitle>Exporting {name}</DialogTitle>
				<DialogDescription>
					{summary}. Keep this tab open until it is done.
				</DialogDescription>
				<Progress value={progress * 100} />
				<div className="text-muted-foreground flex justify-between text-sm tabular-nums">
					<span>{Math.floor(progress * 100)}%</span>
					<span>
						{secondsLeft === null
							? "Getting ready…"
							: formatTimeLeft(secondsLeft)}
					</span>
				</div>
				<Button variant="outline" onClick={() => editor.project.cancelExport()}>
					Cancel
				</Button>
			</div>
		);
	}

	if (result && !result.success) {
		return (
			<ExportError
				error={result.error ?? "Unknown error"}
				onRetry={handleExport}
				onBack={() => editor.project.clearExportState()}
			/>
		);
	}

	return (
		<>
			<div className="border-b p-6 py-5">
				<DialogTitle>Export</DialogTitle>
			</div>
			<div className="grid max-h-[calc(100vh-14rem)] gap-6 overflow-y-auto p-6 sm:grid-cols-[16rem_1fr]">
				<CoverPanel name={name} />
				<div className="flex min-w-0 flex-col gap-5">
					<div className="flex flex-col gap-1.5">
						<Label htmlFor="export-name">Name</Label>
						<Input
							id="export-name"
							value={name}
							onChange={(event) => setName(event.target.value)}
						/>
					</div>
					<Tabs
						value={tab}
						onValueChange={(value) => setTab(value as ExportTab)}
						className="flex flex-col gap-4"
					>
						<TabsList>
							<TabsTrigger value="video">Video</TabsTrigger>
							<TabsTrigger value="gif">GIF</TabsTrigger>
							<TabsTrigger value="audio">Sound only</TabsTrigger>
						</TabsList>
						<TabsContent value="video">
							<VideoFields
								canvasSize={settings.canvasSize}
								projectFps={frameRateToFloat(settings.fps)}
								recommendedBitrate={recommendedBitrate}
							/>
						</TabsContent>
						<TabsContent value="gif">
							<GifFields
								canvasSize={settings.canvasSize}
								isTransparent={isTransparentBackground({
									background: settings.background,
								})}
							/>
						</TabsContent>
						<TabsContent value="audio">
							<AudioFields />
						</TabsContent>
					</Tabs>
					<PartField range={range} onChange={setRange} />
				</div>
			</div>
			<div className="flex items-center justify-between gap-4 border-t p-6 py-4">
				<span className="text-muted-foreground text-sm">
					{duration > 0 ? summary : "Add something to the timeline first"}
				</span>
				<Button onClick={handleExport} disabled={duration === 0}>
					<Download className="size-4" />
					Export
				</Button>
			</div>
		</>
	);
}

function ExportError({
	error,
	onRetry,
	onBack,
}: {
	error: string;
	onRetry: () => void;
	onBack: () => void;
}) {
	const [copied, setCopied] = useState(false);

	const handleCopy = async () => {
		await navigator.clipboard.writeText(error);
		setCopied(true);
		setTimeout(() => setCopied(false), 1000);
	};

	return (
		<div className="flex flex-col gap-4 p-6">
			<DialogTitle className="text-destructive">Export failed</DialogTitle>
			<DialogDescription>{error}</DialogDescription>
			<div className="flex justify-end gap-2">
				<Button variant="outline" onClick={handleCopy}>
					{copied ? <Check className="text-constructive" /> : <Copy />}
					Copy
				</Button>
				<Button variant="outline" onClick={onRetry}>
					<RotateCcw />
					Retry
				</Button>
				<Button onClick={onBack}>Change settings</Button>
			</div>
		</div>
	);
}
