import {
	Command,
	createElementSelectionResult,
	type CommandResult,
} from "@/commands/base-command";
import { EditorCore } from "@/core";
import { insertBetween } from "@/timeline/insert-between";
import type { SceneTracks, TimelineElement } from "@/timeline/types";

/** Puts a clip on a track and moves what comes after it out of the way. */
export class InsertBetweenCommand extends Command {
	private savedState: SceneTracks | null = null;
	private readonly trackId: string;
	private readonly element: TimelineElement;

	constructor({
		trackId,
		element,
	}: {
		trackId: string;
		element: TimelineElement;
	}) {
		super();
		this.trackId = trackId;
		this.element = element;
	}

	execute(): CommandResult | undefined {
		const editor = EditorCore.getInstance();
		this.savedState = editor.scenes.getActiveScene().tracks;
		editor.timeline.updateTracks(
			insertBetween({
				tracks: this.savedState,
				trackId: this.trackId,
				element: this.element,
			}),
		);
		return createElementSelectionResult([
			{ trackId: this.trackId, elementId: this.element.id },
		]);
	}

	undo(): void {
		if (this.savedState) {
			EditorCore.getInstance().timeline.updateTracks(this.savedState);
		}
	}
}
