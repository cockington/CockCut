/** Saved in projects: don't rename the keys. The order is that of the shader. */
export const OUTLINES = [
	{ key: "solid", name: "Solid" },
	{ key: "double", name: "Double" },
	{ key: "triple", name: "Echo" },
	{ key: "dashed", name: "Dashed" },
	{ key: "dotted", name: "Dotted" },
	{ key: "sketch", name: "Sketch" },
	{ key: "glow", name: "Glow" },
	{ key: "neon", name: "Neon" },
	{ key: "sticker", name: "Sticker" },
	{ key: "offset", name: "Offset" },
	{ key: "shadow", name: "Shadow" },
	{ key: "rainbow", name: "Rainbow" },
	{ key: "torn", name: "Torn paper" },
	{ key: "spiky", name: "Spiky" },
] as const;

export type OutlineStyle = (typeof OUTLINES)[number]["key"];

export const getOutlineNumber = (style: OutlineStyle) =>
	OUTLINES.findIndex(({ key }) => key === style);
