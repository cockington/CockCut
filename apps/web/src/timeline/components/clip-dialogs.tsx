"use client";

import { PasteAttributesDialog } from "@/clipboard/components/paste-attributes-dialog";
import { Dialog } from "@/components/ui/dialog";
import { CropDialog } from "@/crop/components/crop-dialog";
import { closeClipDialog, useClipDialogStore } from "../clip-dialog-store";
import { ReplaceMediaDialog } from "./replace-media-dialog";

export function ClipDialogs() {
	const dialog = useClipDialogStore((state) => state.dialog);
	return (
		<Dialog
			open={dialog !== null}
			onOpenChange={(isOpen) => {
				if (!isOpen) closeClipDialog();
			}}
		>
			{dialog?.type === "crop" && <CropDialog {...dialog.clip} />}
			{dialog?.type === "replace" && <ReplaceMediaDialog {...dialog.clip} />}
			{dialog?.type === "paste-attributes" && <PasteAttributesDialog />}
		</Dialog>
	);
}
