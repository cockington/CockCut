import { getPersistedKeybindingsState } from "../persisted-state";

/** Adds the key of "paste attributes", unless it's already in use. */
export function v7ToV8({ state }: { state: unknown }): unknown {
	const v7 = getPersistedKeybindingsState({ state });
	if (!v7) return state;
	return {
		...v7,
		keybindings: { "ctrl+shift+v": "paste-attributes", ...v7.keybindings },
	};
}
