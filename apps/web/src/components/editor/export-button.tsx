"use client";

import { useState } from "react";
import { TransitionTopIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useEditor } from "@/editor/use-editor";
import { ExportDialog } from "@/export/components/export-dialog";
import { cn } from "@/utils/ui";

export function ExportButton() {
	const [isOpen, setIsOpen] = useState(false);
	const hasProject = useEditor((e) => !!e.project.getActiveOrNull());

	return (
		<>
			<button
				type="button"
				className={cn(
					"flex items-center gap-1.5 rounded-md bg-[#3b2506] px-[0.12rem] py-[0.12rem] text-[#2a1903]",
					hasProject ? "cursor-pointer" : "cursor-not-allowed opacity-50",
				)}
				onClick={() => setIsOpen(true)}
				disabled={!hasProject}
			>
				<div className="relative flex items-center gap-1.5 rounded-[0.6rem] bg-linear-270 from-[#ffb800] to-[#ffe23d] px-4 py-1 shadow-[0_1px_3px_0px_rgba(0,0,0,0.65)]">
					<HugeiconsIcon icon={TransitionTopIcon} className="z-50 size-3.5" />
					<span className="z-50 text-[0.875rem]">Export</span>
					<div className="absolute top-0 left-0 z-10 flex size-full items-center justify-center rounded-[0.6rem] bg-linear-to-t from-white/0 to-white/50">
						<div className="absolute top-[0.08rem] z-50 h-[calc(100%-2px)] w-[calc(100%-2px)] rounded-[0.6rem] bg-linear-270 from-[#ffb800] to-[#ffe23d]"></div>
					</div>
				</div>
			</button>
			{hasProject && <ExportDialog open={isOpen} onOpenChange={setIsOpen} />}
		</>
	);
}
