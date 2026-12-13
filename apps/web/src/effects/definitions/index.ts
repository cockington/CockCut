import { effectsRegistry } from "../registry";
import { LOOK_EFFECTS } from "../looks/catalog";
import { blurEffectDefinition } from "./blur";

const defaultEffects = [blurEffectDefinition, ...LOOK_EFFECTS];

export function registerDefaultEffects(): void {
	for (const definition of defaultEffects) {
		if (effectsRegistry.has(definition.type)) {
			continue;
		}
		effectsRegistry.register({
			key: definition.type,
			definition,
		});
	}
}
