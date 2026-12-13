import { useAssetsPanelStore } from "@/components/editor/panels/assets/assets-panel-store";
import { Button } from "@/components/ui/button";

/** Stands in for a feature until its AI service is set up. */
export function AiSetupNotice({ text }: { text: string }) {
	const openAiSettings = useAssetsPanelStore((state) => state.openAiSettings);
	return (
		<div className="flex flex-col gap-2">
			<p className="text-muted-foreground text-xs">{text}</p>
			<Button variant="secondary" className="w-full" onClick={openAiSettings}>
				Set up AI
			</Button>
		</div>
	);
}
