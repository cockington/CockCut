"use client";

import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { cn } from "@/utils/ui";
import { type CaptionsPanel, useCaptionsStore } from "../store";
import { CreatePanel } from "./create-panel";
import { EditPanel } from "./edit-panel";
import { StylesPanel } from "./styles-panel";
import { useCaptionTrack } from "./use-caption-track";

const PANELS: { id: CaptionsPanel; name: string }[] = [
	{ id: "create", name: "Create" },
	{ id: "styles", name: "Styles" },
	{ id: "edit", name: "Edit" },
];

export function Captions() {
	const panel = useCaptionsStore((state) => state.panel);
	const setPanel = useCaptionsStore((state) => state.setPanel);

	const header = (
		<>
			<div className="bg-accent flex rounded-md p-0.5">
				{PANELS.map(({ id, name }) => (
					<button
						key={id}
						type="button"
						aria-pressed={panel === id}
						onClick={() => setPanel(id)}
						className={cn(
							"flex-auto cursor-pointer rounded-sm px-1 py-1 text-xs font-medium",
							panel === id
								? "bg-background text-foreground shadow-sm"
								: "text-muted-foreground hover:text-foreground",
						)}
					>
						{name}
					</button>
				))}
			</div>
			{panel !== "create" && <TrackPicker />}
		</>
	);

	if (panel === "styles") return <StylesPanel header={header} />;
	if (panel === "edit") return <EditPanel header={header} />;
	return <CreatePanel header={header} />;
}

/** Only with more than one, as when there is a translation. */
function TrackPicker() {
	const { tracks, track } = useCaptionTrack();
	const setTrackId = useCaptionsStore((state) => state.setTrackId);
	if (!track || tracks.length < 2) return null;
	return (
		<Select value={track.id} onValueChange={setTrackId}>
			<SelectTrigger aria-label="Caption track">
				<SelectValue />
			</SelectTrigger>
			<SelectContent>
				{tracks.map(({ id, name, captions }, index) => (
					<SelectItem key={id} value={id}>
						{`${index + 1}. ${name} (${captions.length})`}
					</SelectItem>
				))}
			</SelectContent>
		</Select>
	);
}
