import type { EffectDefinition } from "@/effects/types";
import { ART_EFFECTS } from "./art";
import { BASIC_EFFECTS } from "./basic";
import { BLING_EFFECTS } from "./bling";
import { COLOR_EFFECTS } from "./color";
import { DISTORTION_EFFECTS } from "./distortion";
import { FRAME_EFFECTS } from "./frame";
import { GLITCH_EFFECTS } from "./glitch";
import { HOLIDAY_EFFECTS } from "./holiday";
import { LENS_EFFECTS } from "./lens";
import { LIGHT_EFFECTS } from "./light";
import { LOVE_EFFECTS } from "./love";
import { MOTION_EFFECTS } from "./motion";
import { NATURE_EFFECTS } from "./nature";
import { OPEN_CLOSE_EFFECTS } from "./openclose";
import { PARTY_EFFECTS } from "./party";
import { RETRO_EFFECTS } from "./retro";
import { SCREEN_EFFECTS } from "./screen";
import { SPLIT_EFFECTS } from "./split";
import { SPOOKY_EFFECTS } from "./spooky";

/** Everything drawn by `LookEffectRenderer`, in the order of the panel. */
export const LOOK_EFFECTS: EffectDefinition[] = [
	...BASIC_EFFECTS,
	...OPEN_CLOSE_EFFECTS,
	...MOTION_EFFECTS,
	...PARTY_EFFECTS,
	...LENS_EFFECTS,
	...GLITCH_EFFECTS,
	...RETRO_EFFECTS,
	...LIGHT_EFFECTS,
	...BLING_EFFECTS,
	...LOVE_EFFECTS,
	...NATURE_EFFECTS,
	...DISTORTION_EFFECTS,
	...SPLIT_EFFECTS,
	...ART_EFFECTS,
	...COLOR_EFFECTS,
	...FRAME_EFFECTS,
	...SCREEN_EFFECTS,
	...HOLIDAY_EFFECTS,
	...SPOOKY_EFFECTS,
];
