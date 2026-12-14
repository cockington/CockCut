"use client";

import { Button } from "@/components/ui/button";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import type { SkinTone } from "@/stickers/emoji-index";
import { useSkinToneStore } from "@/stickers/skin-tone";
import { useStickersStore } from "@/stickers/stickers-store";
import { cn } from "@/utils/ui";

const TONES: { tone: SkinTone; name: string; hand: string }[] = [
	{ tone: 0, name: "Yellow", hand: "✋" },
	{ tone: 1, name: "Light", hand: "✋🏻" },
	{ tone: 2, name: "Medium-light", hand: "✋🏼" },
	{ tone: 3, name: "Medium", hand: "✋🏽" },
	{ tone: 4, name: "Medium-dark", hand: "✋🏾" },
	{ tone: 5, name: "Dark", hand: "✋🏿" },
];

/** The skin tone for every emoji of people that comes in them. */
export function SkinTonePicker() {
	const { tone, setTone } = useSkinToneStore();
	const refresh = useStickersStore((state) => state.refresh);

	return (
		<Popover>
			<PopoverTrigger asChild>
				<Button
					variant="text"
					size="icon"
					className="size-7 shrink-0 text-base"
					aria-label="Skin tone"
					title="Skin tone"
				>
					{TONES[tone].hand}
				</Button>
			</PopoverTrigger>
			<PopoverContent className="flex w-auto gap-1 p-1.5" align="end">
				{TONES.map(({ tone: choice, name, hand }) => (
					<button
						key={choice}
						type="button"
						aria-label={name}
						aria-pressed={choice === tone}
						title={name}
						className={cn(
							"hover:bg-accent size-8 rounded-md text-lg",
							choice === tone && "bg-accent ring-primary ring-2",
						)}
						onClick={() => {
							setTone(choice);
							refresh();
						}}
					>
						{hand}
					</button>
				))}
			</PopoverContent>
		</Popover>
	);
}
