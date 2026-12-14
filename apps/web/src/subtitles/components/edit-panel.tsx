"use client";

import {
	ArrowDown01Icon,
	Delete02Icon,
	MoreHorizontalIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import {
	type KeyboardEvent,
	memo,
	type ReactNode,
	useEffect,
	useRef,
	useState,
} from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { useEditor } from "@/editor/use-editor";
import type { TextElement } from "@/timeline/types";
import { cn } from "@/utils/ui";
import {
	findKeywords,
	getCaptionText,
	removeFillers,
	removePunctuation,
	toSeconds,
} from "../captions";
import {
	deleteCaption,
	markWords,
	mergeWithNext,
	rewriteCaptions,
	splitCaption,
} from "../edit";
import { changeTracks, removeCaptions } from "../insert";
import { useCaptionsStore } from "../store";
import { splitWords } from "../words";
import { useCaptionTrack } from "./use-caption-track";

interface Focus {
	id: string;
	/** Where the cursor goes, in letters. */
	at: number;
}

const formatTime = (ticks: number): string => {
	const tenths = Math.floor(toSeconds(ticks) * 10);
	const seconds = ((tenths % 600) / 10).toFixed(1).padStart(4, "0");
	return `${Math.floor(tenths / 600)}:${seconds}`;
};

export function EditPanel({ header }: { header: ReactNode }) {
	const editor = useEditor();
	const { track } = useCaptionTrack();
	const setPanel = useCaptionsStore((state) => state.setPanel);
	const [query, setQuery] = useState("");
	const [replacement, setReplacement] = useState("");
	const [isMarking, setIsMarking] = useState(false);
	const [focus, setFocus] = useState<Focus | null>(null);
	const activeId = useActiveCaption({ captions: track?.captions });

	if (!track) {
		return (
			<div className="flex h-full flex-col gap-2 px-2 pt-2">
				{header}
				<div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
					<p className="text-muted-foreground text-sm">
						There are no captions yet.
					</p>
					<Button size="sm" onClick={() => setPanel("create")}>
						Make some
					</Button>
				</div>
			</div>
		);
	}

	const { id: trackId, captions } = track;
	const wanted = query.trim().toLowerCase();
	const rows = captions
		.map((element, index) => ({
			element,
			previousId: captions[index - 1]?.id,
			isLast: index === captions.length - 1,
		}))
		.filter(
			({ element }) =>
				!wanted || getCaptionText({ element }).toLowerCase().includes(wanted),
		);

	const rewrite = ({
		change,
		verb,
	}: {
		change: (texts: string[]) => string[];
		verb: string;
	}) => {
		const before = captions.map((element) => getCaptionText({ element }));
		const after = change(before);
		const texts = new Map(
			captions.flatMap(({ id }, index) =>
				after[index] === before[index] ? [] : [[id, after[index]] as const],
			),
		);
		rewriteCaptions({ editor, trackId, texts });
		toast.info(
			texts.size === 0
				? "Nothing to change"
				: `${verb} ${texts.size} ${texts.size === 1 ? "caption" : "captions"}`,
		);
	};

	const replaceAll = () => {
		const pattern = new RegExp(
			query.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
			"giu",
		);
		rewrite({
			change: (texts) =>
				texts.map((text) => text.replace(pattern, () => replacement.trim())),
			verb: "Changed",
		});
	};

	const markKeywords = () => {
		const keywords = findKeywords({
			texts: captions.map((element) => getCaptionText({ element })),
		});
		markWords({
			editor,
			trackId,
			marks: new Map(captions.map(({ id }, index) => [id, keywords[index]])),
		});
		setIsMarking(true);
	};

	return (
		<div className="flex h-full flex-col pt-2">
			<div className="flex shrink-0 flex-col gap-2 border-b px-2 pb-2">
				{header}
				<div className="flex gap-1.5">
					<Input
						size="sm"
						placeholder="Search captions..."
						aria-label="Search captions"
						value={query}
						onChange={(event) => setQuery(event.target.value)}
						showClearIcon
						onClear={() => setQuery("")}
						containerClassName="w-full"
					/>
					<DropdownMenu>
						<DropdownMenuTrigger asChild>
							<Button variant="secondary" size="sm" aria-label="More tools">
								<HugeiconsIcon icon={MoreHorizontalIcon} size={16} />
							</Button>
						</DropdownMenuTrigger>
						<DropdownMenuContent align="end">
							<DropdownMenuItem onClick={markKeywords}>
								Highlight keywords
							</DropdownMenuItem>
							<DropdownMenuItem
								onClick={() =>
									markWords({
										editor,
										trackId,
										marks: new Map(captions.map(({ id }) => [id, []])),
									})
								}
							>
								Clear highlights
							</DropdownMenuItem>
							<DropdownMenuSeparator />
							<DropdownMenuItem
								onClick={() =>
									rewrite({
										change: (texts) => removeFillers({ texts }),
										verb: "Cleaned",
									})
								}
							>
								Remove "uh" and "um"
							</DropdownMenuItem>
							<DropdownMenuItem
								onClick={() =>
									rewrite({
										change: (texts) =>
											texts.map((text) => removePunctuation({ text })),
										verb: "Cleaned",
									})
								}
							>
								Remove punctuation
							</DropdownMenuItem>
							<DropdownMenuSeparator />
							<DropdownMenuItem
								variant="destructive"
								onClick={() =>
									changeTracks({
										editor,
										change: (tracks) => removeCaptions({ tracks, trackId }),
									})
								}
							>
								Delete these captions
							</DropdownMenuItem>
						</DropdownMenuContent>
					</DropdownMenu>
				</div>
				{wanted ? (
					<div className="flex gap-1.5">
						<Input
							size="sm"
							placeholder="Replace with..."
							aria-label="Replace with"
							value={replacement}
							onChange={(event) => setReplacement(event.target.value)}
							containerClassName="w-full"
						/>
						<Button
							variant="secondary"
							size="sm"
							disabled={rows.length === 0}
							onClick={replaceAll}
						>
							Replace all
						</Button>
					</div>
				) : (
					<button
						type="button"
						aria-pressed={isMarking}
						onClick={() => setIsMarking(!isMarking)}
						className={cn(
							"cursor-pointer rounded-md px-2 py-1 text-xs font-medium",
							isMarking
								? "bg-primary text-primary-foreground"
								: "bg-accent text-muted-foreground hover:text-foreground",
						)}
					>
						{isMarking ? "Done picking words" : "Pick words to highlight"}
					</button>
				)}
			</div>
			<ol className="min-h-0 flex-1 overflow-y-auto px-2 py-2">
				{rows.length === 0 && (
					<li className="text-muted-foreground py-8 text-center text-sm">
						No captions found
					</li>
				)}
				{rows.map(({ element, previousId, isLast }) => (
					<CaptionRow
						key={element.id}
						element={element}
						trackId={trackId}
						isActive={element.id === activeId}
						isMarking={isMarking && !wanted}
						isLast={isLast}
						previousId={previousId}
						focusAt={focus?.id === element.id ? focus.at : null}
						setFocus={setFocus}
					/>
				))}
			</ol>
		</div>
	);
}

/** The caption at the playhead, without drawing the panel for every frame. */
function useActiveCaption({
	captions,
}: {
	captions?: TextElement[];
}): string | null {
	const editor = useEditor();
	const [activeId, setActiveId] = useState<string | null>(null);
	useEffect(() => {
		const update = () => {
			const time = editor.playback.getCurrentTime();
			const active = captions?.find(
				({ startTime, duration }) =>
					time >= startTime && time < startTime + duration,
			);
			setActiveId(active?.id ?? null);
		};
		update();
		const stops = [
			editor.playback.onUpdate(update),
			editor.playback.onSeek(update),
		];
		return () => {
			for (const stop of stops) stop();
		};
	}, [editor, captions]);
	return activeId;
}

const CaptionRow = memo(function CaptionRow({
	element,
	trackId,
	isActive,
	isMarking,
	isLast,
	previousId,
	focusAt,
	setFocus,
}: {
	element: TextElement;
	trackId: string;
	isActive: boolean;
	isMarking: boolean;
	isLast: boolean;
	previousId?: string;
	focusAt: number | null;
	setFocus: (focus: Focus | null) => void;
}) {
	const editor = useEditor();
	const rowRef = useRef<HTMLLIElement>(null);
	const inputRef = useRef<HTMLTextAreaElement>(null);
	const [draft, setDraft] = useState<string | null>(null);
	const { id, startTime } = element;
	const saved = getCaptionText({ element });
	const text = draft ?? saved;

	useEffect(() => {
		if (isActive && editor.playback.getIsPlaying())
			rowRef.current?.scrollIntoView({ block: "nearest" });
	}, [isActive, editor]);

	useEffect(() => {
		if (focusAt === null) return;
		inputRef.current?.focus();
		inputRef.current?.setSelectionRange(focusAt, focusAt);
		setFocus(null);
	}, [focusAt, setFocus]);

	const show = () => {
		editor.playback.seek({ time: startTime });
		editor.selection.setSelectedElements({
			elements: [{ trackId, elementId: id }],
		});
	};

	const save = () => {
		setDraft(null);
		// Emptied by mistake? Deleting has its own button.
		if (draft === null || draft.trim() === saved || draft.trim() === "") return;
		rewriteCaptions({ editor, trackId, texts: new Map([[id, draft]]) });
	};

	const splitAt = (cursor: number) => {
		const index = splitWords({ text: text.slice(0, cursor) }).length;
		setDraft(null);
		const next = splitCaption({ editor, trackId, id, text, index });
		if (next) setFocus({ id: next, at: 0 });
	};

	const joinWithPrevious = (previous: string) => {
		save();
		const [found] = editor.timeline.getElementsWithTracks({
			elements: [{ trackId, elementId: previous }],
		});
		const at =
			found?.element.type === "text"
				? getCaptionText({ element: found.element }).length
				: 0;
		mergeWithNext({ editor, trackId, id: previous });
		setFocus({ id: previous, at });
	};

	const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
		const { currentTarget, key, nativeEvent } = event;
		if (nativeEvent.isComposing) return;
		const { selectionStart, selectionEnd } = currentTarget;
		if (key === "Escape") {
			setDraft(null);
		} else if (key === "Enter") {
			event.preventDefault();
			splitAt(selectionStart);
		} else if (key === "Backspace" && selectionEnd === 0 && previousId) {
			event.preventDefault();
			joinWithPrevious(previousId);
		}
	};

	return (
		<li
			ref={rowRef}
			className={cn(
				"group flex items-start gap-1.5 rounded-md px-1 py-1 [contain-intrinsic-size:auto_2.25rem] [content-visibility:auto]",
				isActive ? "bg-primary/40" : "hover:bg-accent/60",
			)}
		>
			<button
				type="button"
				onClick={show}
				aria-label={`Go to ${formatTime(startTime)}`}
				className="text-muted-foreground hover:text-foreground w-11 shrink-0 cursor-pointer pt-1 text-left text-[0.68rem] tabular-nums"
			>
				{formatTime(startTime)}
			</button>
			{isMarking ? (
				<WordPicker element={element} trackId={trackId} />
			) : (
				<textarea
					ref={inputRef}
					rows={1}
					aria-label={`Caption at ${formatTime(startTime)}`}
					value={text}
					onFocus={show}
					onChange={(event) =>
						setDraft(event.target.value.replace(/\s*\n\s*/g, " "))
					}
					onBlur={save}
					onKeyDown={handleKeyDown}
					className="focus:bg-background focus:border-primary min-w-0 flex-1 resize-none rounded-sm border border-transparent bg-transparent px-1 py-0.5 text-xs leading-5 outline-none [field-sizing:content]"
				/>
			)}
			<div className="flex shrink-0 opacity-0 group-focus-within:opacity-100 group-hover:opacity-100">
				<Button
					variant="text"
					size="icon"
					className="size-6"
					disabled={isLast}
					title="Join with the next one"
					aria-label="Join with the next one"
					onClick={() => mergeWithNext({ editor, trackId, id })}
				>
					<HugeiconsIcon icon={ArrowDown01Icon} size={14} />
				</Button>
				<Button
					variant="text"
					size="icon"
					className="size-6"
					title="Delete"
					aria-label="Delete"
					onClick={() => deleteCaption({ editor, trackId, id })}
				>
					<HugeiconsIcon icon={Delete02Icon} size={14} />
				</Button>
			</div>
		</li>
	);
});

function WordPicker({
	element,
	trackId,
}: {
	element: TextElement;
	trackId: string;
}) {
	const editor = useEditor();
	const marks = element.caption?.marks ?? [];
	const toggle = (index: number) => {
		const next = marks.includes(index)
			? marks.filter((mark) => mark !== index)
			: [...marks, index].sort((a, b) => a - b);
		markWords({ editor, trackId, marks: new Map([[element.id, next]]) });
	};
	return (
		<div className="flex min-w-0 flex-1 flex-wrap gap-1 py-0.5">
			{splitWords({ text: getCaptionText({ element }) }).map((word, index) => (
				<button
					// biome-ignore lint/suspicious/noArrayIndexKey: the same word can come twice
					key={index}
					type="button"
					aria-pressed={marks.includes(index)}
					onClick={() => toggle(index)}
					className={cn(
						"cursor-pointer rounded-sm px-1 text-xs leading-5",
						marks.includes(index)
							? "bg-primary text-primary-foreground font-semibold"
							: "bg-accent hover:bg-primary/50",
					)}
				>
					{word}
				</button>
			))}
		</div>
	);
}
