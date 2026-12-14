"use client";

import { type ReactNode, useState } from "react";
import { AmountSlider } from "@/components/ui/amount-slider";
import { Button } from "@/components/ui/button";
import { useEditor } from "@/editor/use-editor";
import { CAPTION_STYLE_CATEGORIES } from "@/text-styles/catalog/captions";
import {
	CAPTION_STYLE_PRESETS,
	type CaptionStylePreset,
	searchTextPresets,
} from "@/text-styles/presets";
import { getTextPreviewKey, textPreviewService } from "@/text-styles/preview";
import type { TextElement } from "@/timeline/types";
import {
	LookGallery,
	LookThumbnail,
} from "@/transitions/components/look-gallery";
import { cn } from "@/utils/ui";
import type { CaptionTrack } from "../captions";
import { applyStyle, matchCaptions } from "../edit";
import {
	DEFAULT_CAPTION_POSITION,
	DEFAULT_CAPTION_SIZE,
	useCaptionsStore,
} from "../store";
import { buildWrap, getCaptionPosition, getCaptionSize } from "../style";
import { useCaptionTrack } from "./use-caption-track";

const THUMBNAIL_SCALE = 2;
const PREVIEW_MS = 4000;

export function StylesPanel({ header }: { header: ReactNode }) {
	const { track } = useCaptionTrack();
	return (
		<LookGallery
			noun="caption styles"
			categories={CAPTION_STYLE_CATEGORIES}
			minItemWidth={100}
			search={({ query }) =>
				searchTextPresets({
					presets: CAPTION_STYLE_PRESETS,
					categories: CAPTION_STYLE_CATEGORIES,
					query,
				})
			}
			renderLook={(style) => (
				<StyleItem key={style.type} style={style} track={track} />
			)}
			header={
				<>
					{header}
					{track ? (
						<AllCaptions key={track.id} track={track} />
					) : (
						<p className="text-muted-foreground text-xs">
							Pick a style for the captions you are about to make.
						</p>
					)}
				</>
			}
		/>
	);
}

/** Size and place of every caption at once. */
function AllCaptions({ track }: { track: CaptionTrack }) {
	const editor = useEditor();
	const change = useCaptionsStore((state) => state.change);
	const lastSize = useCaptionsStore((state) => state.size);
	const canvasSize = useEditor(
		(current) => current.project.getActive().settings.canvasSize,
	);
	const [first] = track.captions;
	const size = getCaptionSize({ element: first, canvasSize }) ?? lastSize;
	const position = getCaptionPosition({ element: first, canvasSize });
	const [draft, setDraft] = useState<{ size: number; position: number } | null>(
		null,
	);
	const shown = draft ?? { size, position };

	const selected = useEditor((current) => {
		const refs = current.selection.getSelectedElements();
		return refs.length === 1 ? refs[0].elementId : null;
	});
	const source = track.captions.find(({ id }) => id === selected);

	const preview = (changes: Partial<typeof shown>) => {
		const next = { ...shown, ...changes };
		setDraft(next);
		editor.timeline.previewElements({
			updates: track.captions.map((element) => ({
				trackId: track.id,
				elementId: element.id,
				updates: {
					params:
						changes.size === undefined
							? moved({
									element,
									offset:
										((next.position - position) / 100) * canvasSize.height,
								})
							: resized({ element, share: next.size / size, canvasSize }),
				},
			})),
		});
	};
	const commit = (changes: Partial<typeof shown>) =>
		// The slider reports its last value after this.
		queueMicrotask(() => {
			editor.timeline.commitPreview();
			change(changes);
			setDraft(null);
		});

	return (
		<div className="flex flex-col gap-2 py-1">
			<AmountSlider
				label="Size"
				min={40}
				max={250}
				resetTo={DEFAULT_CAPTION_SIZE}
				value={shown.size}
				onChange={(value) => preview({ size: value })}
				onCommit={() => commit({ size: shown.size })}
			/>
			<AmountSlider
				label="Height"
				min={-45}
				max={45}
				resetTo={DEFAULT_CAPTION_POSITION}
				value={shown.position}
				onChange={(value) => preview({ position: value })}
				onCommit={() => commit({ position: shown.position })}
			/>
			{source && track.captions.length > 1 && (
				<Button
					variant="secondary"
					size="sm"
					onClick={() => matchCaptions({ editor, trackId: track.id, source })}
				>
					Make all look like the selected one
				</Button>
			)}
		</div>
	);
}

function moved({
	element,
	offset,
}: {
	element: TextElement;
	offset: number;
}): TextElement["params"] {
	const before = Number(element.params["transform.positionY"] ?? 0);
	return {
		...element.params,
		"transform.positionY": Math.round(before + offset),
	};
}

function resized({
	element,
	share,
	canvasSize,
}: {
	element: TextElement;
	share: number;
	canvasSize: { width: number; height: number };
}): TextElement["params"] {
	const params: TextElement["params"] = {
		...element.params,
		fontSize: Math.round(Number(element.params.fontSize) * share * 10) / 10,
	};
	const wrap = buildWrap({ element: { ...element, params }, canvasSize });
	return { ...params, content: wrap(String(params.content)) };
}

function StyleItem({
	style,
	track,
}: {
	style: CaptionStylePreset;
	track: CaptionTrack | null;
}) {
	const editor = useEditor();
	const { type, name } = style;
	const change = useCaptionsStore((state) => state.change);
	const size = useCaptionsStore((state) => state.size);
	const chosen = useCaptionsStore((state) => state.styleType);
	const isUsed = (track ? track.captions[0].look?.preset : chosen) === type;

	const pick = () => {
		change({ styleType: type });
		// Not the size they have now: the canvas may have changed since.
		if (track) void applyStyle({ editor, trackId: track.id, style, size });
	};

	return (
		<button
			type="button"
			aria-pressed={isUsed}
			title={name}
			onClick={pick}
			className="group flex min-w-0 cursor-pointer flex-col gap-1 text-left"
		>
			<span
				className={cn(
					"bg-accent block aspect-video w-full overflow-hidden rounded-sm ring-offset-1",
					isUsed
						? "ring-primary-ink ring-2"
						: "group-hover:ring-primary group-hover:ring-2",
				)}
			>
				<LookThumbnail
					service={textPreviewService}
					lookKey={getTextPreviewKey({ kind: "caption", type })}
					stillProgress={0.55}
					loopMs={PREVIEW_MS}
					activeShare={1}
					scale={THUMBNAIL_SCALE}
				/>
			</span>
			<span className="text-muted-foreground w-full truncate text-[0.7rem]">
				{name}
			</span>
		</button>
	);
}
