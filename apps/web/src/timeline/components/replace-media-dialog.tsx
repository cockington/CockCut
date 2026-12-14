"use client";

import { ImagePlus, Music, Video } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
	DialogBody,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Slider } from "@/components/ui/slider";
import { readPicture } from "@/cutout/source-picture";
import { useEditor } from "@/editor/use-editor";
import { processMediaAssets } from "@/media/processing";
import type { MediaAsset } from "@/media/types";
import { cn } from "@/utils/ui";
import { TICKS_PER_SECOND } from "@/wasm";
import { closeClipDialog } from "../clip-dialog-store";
import {
	canReplaceWith,
	findReplaceable,
	getNeededSpan,
	replaceMedia,
} from "../replace-media";
import type { ElementRef } from "../types";

const formatSeconds = (seconds: number) => `${seconds.toFixed(1)}s`;

/** Puts another file in a clip that keeps everything else. */
export function ReplaceMediaDialog(ref: ElementRef) {
	const editor = useEditor();
	const assets = useEditor((e) => e.media.getAssets());
	const [element] = useState(() => findReplaceable({ editor, ...ref }));
	const [pickedId, setPickedId] = useState<string | null>(null);
	const [start, setStart] = useState(0);
	const [isAdding, setIsAdding] = useState(false);
	const inputRef = useRef<HTMLInputElement>(null);
	if (!element) return null;

	const currentId = "mediaId" in element ? element.mediaId : null;
	const choices = assets.filter(
		(asset) => asset.id !== currentId && canReplaceWith({ element, asset }),
	);
	// The newest are the likeliest, and one just added should be in sight.
	choices.reverse();
	const picked = choices.find(({ id }) => id === pickedId) ?? null;
	const needed = getNeededSpan({ element }) / TICKS_PER_SECOND;
	const spare =
		picked && picked.type !== "image" ? (picked.duration ?? 0) - needed : 0;

	const pick = (id: string) => {
		setPickedId(id);
		setStart(0);
	};

	const addFile = async (file: File) => {
		const projectId = editor.project.getActive().metadata.id;
		setIsAdding(true);
		try {
			const [processed] = await processMediaAssets({ files: [file] });
			if (
				!processed ||
				editor.project.getActiveOrNull()?.metadata.id !== projectId
			) {
				return;
			}
			const asset = await editor.media.addMediaAsset({
				projectId,
				asset: processed,
			});
			if (!asset) return;
			if (canReplaceWith({ element, asset })) pick(asset.id);
			else toast.error("That kind of file doesn't fit this clip");
		} finally {
			setIsAdding(false);
		}
	};

	return (
		<DialogContent className="max-w-2xl">
			<DialogHeader>
				<DialogTitle>Replace media</DialogTitle>
				<DialogDescription>
					The clip keeps its place, effects, adjustments and speed.
				</DialogDescription>
			</DialogHeader>
			<DialogBody>
				<div className="grid max-h-72 grid-cols-4 gap-2 overflow-y-auto p-0.5">
					<button
						type="button"
						disabled={isAdding}
						className="hover:bg-accent text-muted-foreground flex aspect-video cursor-pointer flex-col items-center justify-center gap-1 rounded-md border border-dashed text-xs disabled:opacity-50"
						onClick={() => inputRef.current?.click()}
					>
						<ImagePlus className="size-5" />
						{isAdding ? "Adding…" : "From this device"}
					</button>
					{choices.map((asset) => (
						<button
							key={asset.id}
							type="button"
							aria-pressed={asset.id === pickedId}
							className="group flex min-w-0 cursor-pointer flex-col gap-1 text-left"
							onClick={() => pick(asset.id)}
						>
							<AssetPicture asset={asset} isPicked={asset.id === pickedId} />
							<span className="text-muted-foreground w-full truncate text-xs">
								{asset.name}
							</span>
						</button>
					))}
				</div>
				<input
					ref={inputRef}
					type="file"
					className="hidden"
					accept={element.type === "audio" ? "audio/*" : "video/*,image/*"}
					onChange={(event) => {
						const file = event.target.files?.[0];
						event.target.value = "";
						if (file) void addFile(file);
					}}
				/>
				{picked && picked.type !== "image" && spare < -0.02 && (
					<p className="text-muted-foreground text-sm">
						This file has {formatSeconds(picked.duration ?? 0)} and the clip
						plays {formatSeconds(needed)}, so the clip gets shorter.
					</p>
				)}
				{picked && spare > 0.05 && (
					<div className="flex items-center gap-4">
						{picked.type === "video" && (
							<Moment asset={picked} seconds={start} />
						)}
						<div className="flex flex-1 flex-col gap-2">
							<div className="flex items-center justify-between text-sm">
								<span>Start at</span>
								<span className="text-muted-foreground text-xs tabular-nums">
									{formatSeconds(start)} – {formatSeconds(start + needed)} of{" "}
									{formatSeconds(picked.duration ?? 0)}
								</span>
							</div>
							<Slider
								aria-label="Start at"
								min={0}
								max={spare}
								step={0.01}
								value={[start]}
								onValueChange={([next]) => setStart(next)}
							/>
						</div>
					</div>
				)}
			</DialogBody>
			<DialogFooter>
				<Button variant="outline" onClick={closeClipDialog}>
					Cancel
				</Button>
				<Button
					disabled={!picked}
					onClick={() => {
						if (picked) replaceMedia({ editor, ...ref, asset: picked, start });
						closeClipDialog();
					}}
				>
					Replace
				</Button>
			</DialogFooter>
		</DialogContent>
	);
}

function AssetPicture({
	asset,
	isPicked,
}: {
	asset: MediaAsset;
	isPicked: boolean;
}) {
	const src = asset.thumbnailUrl ?? (asset.type === "image" ? asset.url : null);
	const Icon = asset.type === "audio" ? Music : Video;
	return (
		<span
			className={cn(
				"bg-accent relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-md",
				isPicked ? "ring-primary ring-2" : "group-hover:opacity-80",
			)}
		>
			{src ? (
				// biome-ignore lint/performance/noImgElement: a file of the project
				<img src={src} alt="" className="size-full object-contain" />
			) : (
				<Icon className="text-muted-foreground size-5" />
			)}
			{asset.duration !== undefined && asset.type !== "image" && (
				<span className="absolute right-1 bottom-1 rounded bg-black/60 px-1 text-[10px] text-white tabular-nums">
					{formatSeconds(asset.duration)}
				</span>
			)}
		</span>
	);
}

/** What the clip would begin with. */
function Moment({ asset, seconds }: { asset: MediaAsset; seconds: number }) {
	const canvasRef = useRef<HTMLCanvasElement>(null);
	useEffect(() => {
		let isCurrent = true;
		readPicture({ asset, seconds, maxSide: 320 })
			.then((picture) => {
				const canvas = canvasRef.current;
				if (!isCurrent || !canvas || !picture) return;
				canvas.width = picture.width;
				canvas.height = picture.height;
				canvas.getContext("2d")?.drawImage(picture, 0, 0);
			})
			.catch((error) => console.warn("No picture of the new file:", error));
		return () => {
			isCurrent = false;
		};
	}, [asset, seconds]);
	return (
		<canvas
			ref={canvasRef}
			className="bg-accent h-24 w-40 rounded-md object-contain"
		/>
	);
}
