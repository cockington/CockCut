"use client";

import { toast } from "sonner";
import { DraggableItem } from "@/components/editor/panels/assets/draggable-item";
import { useEditor } from "@/editor/use-editor";
import {
	LookGallery,
	LookThumbnail,
} from "@/transitions/components/look-gallery";
import {
	FILTER_CATEGORIES,
	type FilterDefinition,
	searchFilters,
} from "../filters";
import { GRADE_LAYER_TYPE } from "../grade";
import { FILTER_PREVIEW_SCALE, filterPreviewService } from "../preview";
import {
	applyFilter,
	getGradeTargets,
	NO_GRADE_TARGET_MESSAGE,
} from "../targets";

export function FiltersView() {
	return (
		<LookGallery
			noun="filters"
			categories={FILTER_CATEGORIES}
			search={searchFilters}
			minItemWidth={84}
			renderLook={(filter) => <FilterItem key={filter.type} filter={filter} />}
		/>
	);
}

function FilterItem({ filter: { type, name } }: { filter: FilterDefinition }) {
	const editor = useEditor();

	const apply = () => {
		const clips = getGradeTargets({ editor });
		if (clips.length === 0) {
			toast.info(NO_GRADE_TARGET_MESSAGE);
			return;
		}
		applyFilter({ editor, clips, type });
	};

	return (
		<DraggableItem
			name={name}
			preview={
				<LookThumbnail
					service={filterPreviewService}
					lookKey={type}
					stillProgress={1}
					scale={FILTER_PREVIEW_SCALE}
				/>
			}
			dragData={{
				id: `filter:${type}`,
				name,
				type: "effect",
				effectType: GRADE_LAYER_TYPE,
				filterType: type,
				targetElementTypes: ["video", "image"],
			}}
			onAddToTimeline={apply}
			aspectRatio={16 / 9}
			isRounded
			variant="card"
			containerClassName="w-full"
		/>
	);
}
