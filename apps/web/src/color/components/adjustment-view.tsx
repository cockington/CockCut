"use client";

import { toast } from "sonner";
import { PanelView } from "@/components/editor/panels/assets/views/base-panel";
import { useAssetsPanelStore } from "@/components/editor/panels/assets/assets-panel-store";
import { usePropertiesStore } from "@/components/editor/panels/properties/stores/properties-store";
import { Button } from "@/components/ui/button";
import { useEditor } from "@/editor/use-editor";
import { buildGradeLayer } from "@/timeline/element-utils";
import {
	ADJUST_TAB_ID,
	getGradeTargets,
	NO_GRADE_TARGET_MESSAGE,
} from "../targets";

export function AdjustmentView() {
	const editor = useEditor();
	const setPropertiesTab = usePropertiesStore((state) => state.setActiveTab);
	const setAssetsTab = useAssetsPanelStore((state) => state.setActiveTab);

	const adjustClip = () => {
		const [clip] = getGradeTargets({ editor });
		if (!clip) {
			toast.info(NO_GRADE_TARGET_MESSAGE);
			return;
		}
		for (const elementType of ["video", "image"]) {
			setPropertiesTab({ elementType, tabId: ADJUST_TAB_ID });
		}
		editor.selection.setSelectedElements({ elements: [clip] });
	};

	const addLayer = () =>
		editor.timeline.insertElement({
			placement: { mode: "auto", trackType: "effect" },
			element: buildGradeLayer({
				name: "Adjustment",
				startTime: editor.playback.getCurrentTime(),
			}),
		});

	return (
		<PanelView title="Adjustment">
			<div className="flex flex-col gap-5">
				<Choice
					label="Adjust a clip"
					text="Light, color, curves, wheels and LUTs for one video or photo. The controls open on the right."
					onClick={adjustClip}
				/>
				<Choice
					label="Add an adjustment layer"
					text="Changes everything below it on the timeline for as long as it lasts. Stretch it to cover more clips."
					onClick={addLayer}
				/>
				<Choice
					label="Browse filters"
					text="Ready-made looks that go on with one click."
					onClick={() => setAssetsTab("filters")}
				/>
			</div>
		</PanelView>
	);
}

function Choice({
	label,
	text,
	onClick,
}: {
	label: string;
	text: string;
	onClick: () => void;
}) {
	return (
		<div className="flex flex-col gap-1.5">
			<Button variant="secondary" className="w-full" onClick={onClick}>
				{label}
			</Button>
			<p className="text-muted-foreground px-0.5 text-xs">{text}</p>
		</div>
	);
}
