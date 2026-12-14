"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
	DialogBody,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useEditor } from "@/editor/use-editor";
import { closeClipDialog } from "@/timeline/clip-dialog-store";
import {
	type AttributeKey,
	applyAttributes,
	getCopiedClip,
	listForSelection,
	OFF_AT_FIRST,
} from "../attributes";

/** Kept until the page closes, as one tends to paste the same things again. */
let unchecked: ReadonlySet<AttributeKey> = new Set(OFF_AT_FIRST);

export function PasteAttributesDialog() {
	const editor = useEditor();
	const id = useId();
	const [choices] = useState(() => listForSelection({ editor }));
	const [off, setOff] = useState(unchecked);
	const count = editor.selection.getSelectedElements().length;
	const keys = choices.map(({ key }) => key).filter((key) => !off.has(key));
	const areAllOn = keys.length === choices.length;

	const change = (next: ReadonlySet<AttributeKey>) => {
		unchecked = next;
		setOff(next);
	};
	const toggle = (key: AttributeKey, isOn: boolean) => {
		const next = new Set(off);
		if (isOn) next.delete(key);
		else next.add(key);
		change(next);
	};
	const toggleAll = () => {
		const next = new Set(off);
		for (const { key } of choices) {
			if (areAllOn) next.add(key);
			else next.delete(key);
		}
		change(next);
	};

	return (
		<DialogContent className="max-w-sm">
			<DialogHeader>
				<DialogTitle>Paste attributes</DialogTitle>
				<DialogDescription className="truncate">
					From “{getCopiedClip({ editor })?.name}” to{" "}
					{count === 1 ? "the selected clip" : `${count} clips`}
				</DialogDescription>
			</DialogHeader>
			<DialogBody className="gap-3">
				{choices.map(({ key, label }) => (
					<div key={key} className="flex items-center gap-2.5">
						<Checkbox
							id={`${id}-${key}`}
							checked={!off.has(key)}
							onCheckedChange={(isOn) => toggle(key, isOn === true)}
						/>
						<Label htmlFor={`${id}-${key}`} className="cursor-pointer">
							{label}
						</Label>
					</div>
				))}
			</DialogBody>
			<DialogFooter>
				<Button variant="text" className="sm:mr-auto" onClick={toggleAll}>
					{areAllOn ? "Select none" : "Select all"}
				</Button>
				<Button variant="outline" onClick={closeClipDialog}>
					Cancel
				</Button>
				<Button
					disabled={keys.length === 0}
					onClick={() => {
						applyAttributes({ editor, keys });
						closeClipDialog();
					}}
				>
					Paste
				</Button>
			</DialogFooter>
		</DialogContent>
	);
}
