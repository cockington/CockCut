"use client";

import { useEffect, useState } from "react";
import { PauseIcon, PlayIcon, PlusSignIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useEditor } from "@/editor/use-editor";
import { insertSound } from "@/media/add-sound";
import { LIBRARY_SOUNDS, SOUND_GROUPS } from "../library/effects";
import { getLibrarySeconds, makeLibrarySound } from "../library/library";
import { LIBRARY_TRACKS, MUSIC_MOODS } from "../library/music";
import { stopPreview, togglePreview, usePreviewStore } from "../preview-player";
import { FreesoundView } from "./assets-view";
import { VoiceView } from "./voice-view";

const HAS_FREESOUND = process.env.NEXT_PUBLIC_STATIC_EXPORT !== "1";

interface Row {
	key: string;
	name: string;
	group: string;
	detail: string;
}

const MUSIC: Row[] = LIBRARY_TRACKS.map(({ key, name, mood, style }) => ({
	key,
	name,
	group: mood,
	detail: `${style.bpm} BPM`,
}));
const EFFECTS: Row[] = LIBRARY_SOUNDS.map(({ key, name, group }) => ({
	key,
	name,
	group,
	detail: "",
}));

export function SoundsView() {
	useEffect(() => stopPreview, []);
	return (
		<Tabs defaultValue="music" className="flex h-full flex-col">
			<div className="px-3 pt-3">
				<TabsList>
					<TabsTrigger value="music">Music</TabsTrigger>
					<TabsTrigger value="effects">Effects</TabsTrigger>
					<TabsTrigger value="voice">Voice</TabsTrigger>
					{HAS_FREESOUND && (
						<TabsTrigger value="freesound">Freesound</TabsTrigger>
					)}
				</TabsList>
			</div>
			<TabsContent value="music" className="mt-0 min-h-0 flex-1">
				<Library rows={MUSIC} groups={MUSIC_MOODS} noun="music" />
			</TabsContent>
			<TabsContent value="effects" className="mt-0 min-h-0 flex-1">
				<Library rows={EFFECTS} groups={SOUND_GROUPS} noun="effects" />
			</TabsContent>
			<TabsContent value="voice" className="mt-0 min-h-0 flex-1">
				<VoiceView />
			</TabsContent>
			{HAS_FREESOUND && (
				<TabsContent value="freesound" className="mt-0 min-h-0 flex-1">
					<FreesoundView />
				</TabsContent>
			)}
		</Tabs>
	);
}

function Library({
	rows,
	groups,
	noun,
}: {
	rows: Row[];
	groups: readonly string[];
	noun: string;
}) {
	const [query, setQuery] = useState("");
	const [group, setGroup] = useState<string | null>(null);
	const wanted = query.trim().toLowerCase();
	const found = rows.filter(
		(row) =>
			(!group || row.group === group) &&
			(!wanted || `${row.name} ${row.group}`.toLowerCase().includes(wanted)),
	);
	return (
		<div className="flex h-full flex-col gap-2 pt-3">
			<div className="flex flex-col gap-2 px-3">
				<Input
					placeholder={`Search ${noun}`}
					aria-label={`Search ${noun}`}
					value={query}
					onChange={({ currentTarget }) => setQuery(currentTarget.value)}
					showClearIcon
					onClear={() => setQuery("")}
				/>
				<div className="flex flex-wrap gap-1">
					{[null, ...groups].map((name) => (
						<Button
							key={name ?? "all"}
							size="sm"
							variant={group === name ? "secondary" : "text"}
							className="h-6 px-2 text-xs"
							onClick={() => setGroup(name)}
						>
							{name ?? "All"}
						</Button>
					))}
				</div>
			</div>
			<div className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
				{found.map((row) => (
					<SoundRow key={row.key} row={row} />
				))}
				{found.length === 0 && (
					<p className="text-muted-foreground px-1 py-4 text-sm">
						Nothing found
					</p>
				)}
				<p className="text-muted-foreground px-1 pt-3 text-xs">
					Made by the app itself, with nothing to download.
				</p>
			</div>
		</div>
	);
}

function SoundRow({ row: { key, name, group, detail } }: { row: Row }) {
	const editor = useEditor();
	const isCurrent = usePreviewStore((state) => state.key === key);
	const isLoading = usePreviewStore((state) => state.isLoading) && isCurrent;
	const [isAdding, setIsAdding] = useState(false);
	const seconds = getLibrarySeconds(key);

	const add = async () => {
		setIsAdding(true);
		try {
			const startTime = editor.playback.getCurrentTime();
			const asset = await makeLibrarySound({ editor, key });
			if (asset) insertSound({ editor, asset, startTime });
		} catch (error) {
			console.error("Adding a sound failed:", error);
			toast.error("Couldn't add the sound");
		} finally {
			setIsAdding(false);
		}
	};

	return (
		// biome-ignore lint/a11y/noStaticElementInteractions: dragging is extra, the plus button does the same
		<div
			className="group hover:bg-accent/60 flex items-center gap-2.5 rounded-md px-1 py-1"
			draggable
			onDragStart={(event) =>
				editor.timeline.dragSource.begin({
					dataTransfer: event.dataTransfer,
					dragData: { type: "sound", id: key, name, seconds },
				})
			}
			onDragEnd={() => editor.timeline.dragSource.end()}
		>
			<button
				type="button"
				className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-left"
				aria-label={`${isCurrent ? "Stop" : "Play"} ${name}`}
				onClick={() =>
					togglePreview(key).catch((error) => {
						console.error("Playing a sound failed:", error);
						stopPreview();
					})
				}
			>
				<span className="bg-accent flex size-9 shrink-0 items-center justify-center rounded-md">
					{isLoading ? (
						<Spinner className="size-4" />
					) : (
						<HugeiconsIcon
							icon={isCurrent ? PauseIcon : PlayIcon}
							className="size-4"
						/>
					)}
				</span>
				<span className="min-w-0 flex-1">
					<span className="block truncate text-sm">{name}</span>
					<span className="text-muted-foreground block truncate text-xs tabular-nums">
						{[group, detail, formatLength(seconds)].filter(Boolean).join(" · ")}
					</span>
				</span>
			</button>
			<Button
				variant="text"
				size="icon"
				aria-label={`Add ${name} to the timeline`}
				title="Add at the playhead, or drag it to the timeline"
				disabled={isAdding}
				onClick={() => void add()}
			>
				{isAdding ? (
					<Spinner className="size-4" />
				) : (
					<HugeiconsIcon icon={PlusSignIcon} />
				)}
			</Button>
		</div>
	);
}

function formatLength(seconds: number): string {
	if (seconds < 10) return `${seconds.toFixed(1)}s`;
	const whole = Math.round(seconds);
	return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}
