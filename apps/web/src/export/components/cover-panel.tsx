"use client";

import { ImagePlus, RotateCcw, Save } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { useEditor } from "@/editor/use-editor";
import { getExportFilename } from "@/export";
import { readCoverPicture, toJpeg } from "@/export/cover";
import { getExportSize } from "@/export/settings";
import type { ProjectCover } from "@/project/types";
import { downloadBlob } from "@/utils/browser";

const PREVIEW_RESOLUTION = 320;

export function CoverPanel({ name }: { name: string }) {
	const editor = useEditor();
	const { cover, canvasSize } = useEditor(
		(e) => e.project.getActive().settings,
	);
	const lastFrame = useEditor((e) => e.timeline.getLastFrameTime());
	const [picture, setPicture] = useState<string | null>(null);
	const [dragged, setDragged] = useState<number | null>(null);
	const inputRef = useRef<HTMLInputElement>(null);
	const isBusyRef = useRef(false);
	const nextRef = useRef<(() => Promise<HTMLCanvasElement>) | null>(null);

	/** One drawing at a time; of those asked for meanwhile only the last counts. */
	const show = useCallback(async (draw: () => Promise<HTMLCanvasElement>) => {
		nextRef.current = draw;
		if (isBusyRef.current) return;
		isBusyRef.current = true;
		try {
			while (nextRef.current) {
				const next: () => Promise<HTMLCanvasElement> = nextRef.current;
				nextRef.current = null;
				setPicture((await next()).toDataURL("image/jpeg", 0.85));
			}
		} catch (error) {
			console.error("The cover could not be drawn:", error);
		} finally {
			isBusyRef.current = false;
		}
	}, []);

	const size = getExportSize({ canvasSize, resolution: PREVIEW_RESOLUTION });
	// biome-ignore lint/correctness/useExhaustiveDependencies: `cover` is what renderCover draws
	useEffect(() => {
		void show(() =>
			editor.renderer.renderCover({
				size: { width: size.width, height: size.height },
			}),
		);
	}, [cover, editor, show, size.width, size.height]);

	const setCover = (next: ProjectCover | undefined) => {
		void editor.project.updateSettings({ settings: { cover: next } });
	};

	const upload = async (file: File) => {
		try {
			setCover({ type: "image", dataUrl: await readCoverPicture({ file }) });
		} catch {
			toast.error("That picture can't be opened");
		}
	};

	const save = async () => {
		const canvas = await editor.renderer.renderCover({
			size: getExportSize({ canvasSize }),
		});
		downloadBlob({
			blob: await toJpeg(canvas),
			filename: getExportFilename({ name: `${name} cover`, format: "jpg" }),
		});
	};

	const time = dragged ?? (cover?.type === "frame" ? cover.time : 0);
	return (
		<div className="flex flex-col gap-3">
			<div className="flex items-center justify-between">
				<Label>Cover</Label>
				{cover && (
					<Button
						variant="text"
						size="sm"
						className="text-muted-foreground h-auto p-0 text-xs"
						onClick={() => setCover(undefined)}
					>
						<RotateCcw className="size-3" />
						First frame
					</Button>
				)}
			</div>
			<div className="bg-accent flex h-52 items-center justify-center overflow-hidden rounded-md">
				{picture && (
					// biome-ignore lint/performance/noImgElement: drawn in this page
					<img
						src={picture}
						alt="Cover of the video"
						className="max-h-full max-w-full object-contain"
					/>
				)}
			</div>
			<Slider
				aria-label="Frame of the cover"
				min={0}
				max={Math.max(1, lastFrame)}
				step={1}
				value={[Math.min(time, Math.max(1, lastFrame))]}
				onValueChange={([next]) => {
					setDragged(next);
					void show(() => editor.renderer.renderStill({ time: next, size }));
				}}
				onValueCommit={([next]) => {
					setDragged(null);
					setCover({ type: "frame", time: next });
				}}
			/>
			<input
				ref={inputRef}
				type="file"
				accept="image/*"
				aria-label="Cover picture"
				className="hidden"
				onChange={(event) => {
					const file = event.target.files?.[0];
					// So that choosing the same file again counts as a change.
					event.target.value = "";
					if (file) void upload(file);
				}}
			/>
			<div className="flex gap-2">
				<Button
					variant="secondary"
					size="sm"
					className="flex-1"
					onClick={() => inputRef.current?.click()}
				>
					<ImagePlus />
					Upload
				</Button>
				<Button
					variant="secondary"
					size="sm"
					className="flex-1"
					onClick={() => void save()}
				>
					<Save />
					Save JPG
				</Button>
			</div>
		</div>
	);
}
