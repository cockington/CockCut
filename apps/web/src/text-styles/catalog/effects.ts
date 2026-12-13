import {
	bands,
	blend,
	block,
	box,
	depth,
	fade,
	glow,
	label,
	line,
	neon,
	outlined,
	pattern,
	shadow,
	tube,
	warp,
} from "../looks";
import type { TextLook } from "../types";

export const TEXT_EFFECT_CATEGORIES = [
	{ id: "outline", name: "Outline" },
	{ id: "glow", name: "Glow" },
	{ id: "neon", name: "Neon" },
	{ id: "gradient", name: "Gradient" },
	{ id: "metal", name: "Metal" },
	{ id: "block", name: "3D" },
	{ id: "comic", name: "Comic" },
	{ id: "retro", name: "Retro" },
	{ id: "cute", name: "Cute" },
	{ id: "texture", name: "Texture" },
	{ id: "label", name: "Labels" },
	{ id: "bubble", name: "Bubbles" },
	{ id: "shape", name: "Curved" },
] as const;

export type TextEffectCategory = (typeof TEXT_EFFECT_CATEGORIES)[number]["id"];

const RAINBOW = [
	"#ff3b5c",
	"#ff9f1c",
	"#ffe14d",
	"#2ee59d",
	"#2aa8ff",
	"#a259ff",
];
const GOLD = ["#fff6c9", "#f7cf5a", "#b87a14", "#ffe58a", "#c98a1b"];
const SILVER = ["#ffffff", "#c9d1da", "#7d8793", "#eef2f6", "#9aa4b0"];
const INK = "#111111";

/** `[name, look]` by category and then by key. A look never changes the font. */
export const TEXT_EFFECTS: Record<
	TextEffectCategory,
	Record<string, [name: string, look: TextLook]>
> = {
	outline: {
		"black-outline": ["Black Outline", outlined("#ffffff", [INK, 0.07])],
		"white-outline": ["White Outline", outlined(INK, ["#ffffff", 0.07])],
		"yellow-bold": ["Yellow Bold", outlined("#ffe135", [INK, 0.08])],
		"red-outline": ["Red Outline", outlined("#ffffff", ["#e5222f", 0.07])],
		"blue-outline": ["Blue Outline", outlined("#ffffff", ["#1c62ff", 0.07])],
		"green-outline": ["Green Outline", outlined("#d8ff4f", ["#0b3d24", 0.08])],
		"pink-outline": ["Pink Outline", outlined("#ffffff", ["#ff4f9a", 0.07])],
		"double-outline": [
			"Double Outline",
			outlined("#ffffff", [INK, 0.05], ["#ffffff", 0.05]),
		],
		"double-yellow": [
			"Double Yellow",
			outlined(INK, ["#ffe135", 0.05], [INK, 0.05]),
		],
		"triple-outline": [
			"Triple Outline",
			outlined(
				"#ffffff",
				["#ff4f9a", 0.045],
				["#ffffff", 0.04],
				["#3a6bff", 0.045],
			),
		],
		sticker: [
			"Sticker",
			{
				...outlined("#ff5a36", ["#ffffff", 0.11]),
				shadows: [shadow("rgba(0,0,0,0.45)", 0.02, 0.06, 0.14)],
			},
		],
		hollow: ["Hollow", outlined("transparent", ["#ffffff", 0.022])],
		"hollow-yellow": [
			"Hollow Yellow",
			{
				...outlined("transparent", ["#ffe135", 0.022]),
				shadows: [shadow("rgba(255,225,53,0.35)", 0.07, 0.07)],
			},
		],
		"hollow-echo": [
			"Hollow Echo",
			{
				fill: "#ffffff",
				outlines: [line(INK, 0.02)],
				shadows: [shadow("#ff3b5c", 0.14, 0.14), shadow("#2aa8ff", 0.07, 0.07)],
			},
		],
		"rainbow-outline": [
			"Rainbow Outline",
			outlined("#ffffff", [blend(RAINBOW), 0.07]),
		],
		"sunset-outline": [
			"Sunset Outline",
			outlined("#ffffff", [fade(["#ffb02e", "#ff3b5c", "#7a2bff"]), 0.075]),
		],
	},
	glow: {
		"soft-white": ["Soft White", glow("#ffffff", "#ffffff", 0.4)],
		"warm-glow": ["Warm Glow", glow("#fff3d6", "#ffb02e", 0.55)],
		"pink-glow": ["Pink Glow", glow("#ffffff", "#ff4fa3", 0.6)],
		"blue-glow": ["Blue Glow", glow("#ffffff", "#2a8bff", 0.6)],
		"purple-glow": ["Purple Glow", glow("#f6ecff", "#9a3dff", 0.6)],
		"green-glow": ["Green Glow", glow("#f1ffe8", "#3dff6e", 0.6)],
		"red-glow": ["Red Glow", glow("#ffe9e9", "#ff1f2e", 0.65)],
		"golden-glow": [
			"Golden Glow",
			{ ...glow(fade(["#fff8d6", "#ffd24a", "#ffae1a"]), "#ffb21a", 0.6) },
		],
		moonlight: [
			"Moonlight",
			glow(fade(["#ffffff", "#b9d4ff"]), "#6ea0ff", 0.8),
		],
		firelight: [
			"Firelight",
			{
				fill: fade(["#fff4b0", "#ffb02e", "#ff4a1a"]),
				glows: [
					{ color: "#ff2a00", size: 0.9 },
					{ color: "#ff8a1a", size: 0.4 },
				],
			},
		],
		ice: [
			"Ice",
			{
				fill: fade(["#ffffff", "#bfeaff", "#5cc2ff"]),
				outlines: [line("#e6f8ff", 0.02)],
				glows: [{ color: "#4ab8ff", size: 0.6 }],
			},
		],
		"dark-aura": [
			"Dark Aura",
			{
				fill: "#0b0b0f",
				outlines: [line("#ff2b4a", 0.018)],
				glows: [
					{ color: "#ff1238", size: 0.8 },
					{ color: "#ff1238", size: 0.3 },
				],
			},
		],
		dreamy: [
			"Dreamy",
			glow(blend(["#ffd1ec", "#d7c9ff", "#bfe8ff"]), "#e3a8ff", 0.7),
		],
		"shadow-glow": [
			"Night Shadow",
			{ fill: "#ffffff", shadows: [shadow("rgba(0,0,0,0.85)", 0, 0.05, 0.25)] },
		],
	},
	neon: {
		"neon-pink": ["Neon Pink", neon("#ff2bd6")],
		"neon-blue": ["Neon Blue", neon("#1fa2ff")],
		"neon-cyan": ["Neon Cyan", neon("#12f3ff")],
		"neon-green": ["Neon Green", neon("#39ff14")],
		"neon-yellow": ["Neon Yellow", neon("#ffe600")],
		"neon-orange": ["Neon Orange", neon("#ff7a00")],
		"neon-red": ["Neon Red", neon("#ff1b3d")],
		"neon-purple": ["Neon Purple", neon("#a020ff")],
		"tube-pink": ["Pink Tube", tube("#ff2bd6", "#ffd3f6")],
		"tube-blue": ["Blue Tube", tube("#1fa2ff", "#d3efff")],
		"tube-green": ["Green Tube", tube("#39ff14", "#e0ffd8")],
		"tube-gold": ["Gold Tube", tube("#ffae00", "#fff0c9")],
		"neon-duo": [
			"Neon Duo",
			{
				fill: "#ffffff",
				outlines: [line("#ff2bd6", 0.025), line("#12f3ff", 0.025)],
				glows: [
					{ color: "#12f3ff", size: 0.8 },
					{ color: "#ff2bd6", size: 0.3 },
				],
			},
		],
		"neon-sign": [
			"Neon Sign",
			{
				...tube("#ff2b4a", "#ffe0e4"),
				boxes: [
					box("rect", "rgba(10,8,20,0.75)", {
						radius: 0.3,
						padding: [0.45, 0.2],
						outline: { color: "#12f3ff", width: 0.03 },
					}),
				],
			},
		],
		cyber: [
			"Cyber",
			{
				fill: blend(["#12f3ff", "#ff2bd6"]),
				outlines: [line("#0a0618", 0.03)],
				glows: [{ color: "#7a2bff", size: 0.7 }],
				shadows: [shadow("#ff2bd6", -0.03, 0.02)],
			},
		],
	},
	gradient: {
		sunset: ["Sunset", { fill: fade(["#ffd24a", "#ff6a3d", "#e0278c"]) }],
		ocean: ["Ocean", { fill: fade(["#b8f6ff", "#2ab6ff", "#1a4dff"]) }],
		candy: ["Candy", { fill: blend(["#ff7ac6", "#ffb86b", "#fff27a"]) }],
		aurora: ["Aurora", { fill: blend(["#3dffb0", "#2ab6ff", "#b04bff"]) }],
		grape: ["Grape", { fill: fade(["#e7c2ff", "#a04bff", "#4a12b8"]) }],
		lime: ["Lime", { fill: fade(["#f4ff8a", "#8dea2e", "#169c4a"]) }],
		peach: ["Peach", { fill: fade(["#fff0dc", "#ffb89a", "#ff7a8a"]) }],
		rainbow: ["Rainbow", { fill: blend(RAINBOW) }],
		"rainbow-letters": [
			"Rainbow Letters",
			{
				fill: blend(RAINBOW, { isHard: true }),
				outlines: [line("#ffffff", 0.05)],
				shadows: [shadow("rgba(0,0,0,0.5)", 0.03, 0.05, 0.08)],
			},
		],
		"hot-pink": [
			"Hot Pink",
			{
				fill: fade(["#ffc2e8", "#ff3d9a"]),
				outlines: [line("#ffffff", 0.04), line("#c4126a", 0.04)],
			},
		],
		"blue-sky": [
			"Blue Sky",
			{
				fill: fade(["#ffffff", "#7accff"]),
				outlines: [line("#1a5fd0", 0.06)],
			},
		],
		"orange-pop": [
			"Orange Pop",
			{
				fill: fade(["#ffe76a", "#ff8a1a"]),
				outlines: [line("#7a2400", 0.06), line("#ffffff", 0.04)],
			},
		],
		holo: [
			"Holo",
			{
				fill: blend(["#a8fff0", "#c9b8ff", "#ffb8e6", "#fff3b8", "#a8e6ff"], {
					angle: 35,
				}),
				outlines: [line("rgba(255,255,255,0.9)", 0.02)],
				shadows: [shadow("rgba(60,20,120,0.5)", 0.02, 0.05, 0.1)],
			},
		],
	},
	metal: {
		gold: [
			"Gold",
			{
				fill: fade(GOLD),
				outlines: [line("#6b3f05", 0.025)],
				shadows: [shadow("rgba(0,0,0,0.6)", 0.03, 0.06, 0.1)],
			},
		],
		silver: [
			"Silver",
			{
				fill: fade(SILVER),
				outlines: [line("#3b424b", 0.025)],
				shadows: [shadow("rgba(0,0,0,0.6)", 0.03, 0.06, 0.1)],
			},
		],
		"rose-gold": [
			"Rose Gold",
			{
				fill: fade(["#ffeae2", "#f0b29c", "#a85c4a", "#ffd5c6", "#b8705c"]),
				outlines: [line("#5c2a1f", 0.022)],
			},
		],
		bronze: [
			"Bronze",
			{
				fill: fade(["#ffdfb0", "#c9813a", "#6b3a12", "#e0a05c", "#7a4418"]),
				outlines: [line("#331a06", 0.025)],
			},
		],
		chrome: [
			"Chrome",
			{
				fill: fade(["#eaf6ff", "#8fb9dc", "#ffffff", "#33414f", "#c9dbea"]),
				outlines: [line("#ffffff", 0.018), line("#1b2733", 0.03)],
			},
		],
		"gold-luxury": [
			"Luxury Gold",
			{
				fill: fade(GOLD),
				outlines: [line("#1a1206", 0.04), line(fade(GOLD), 0.025)],
				glows: [{ color: "#ffb21a", size: 0.4 }],
			},
		],
		"gold-block": [
			"Gold Block",
			{
				fill: fade(GOLD),
				outlines: [line("#fff2bd", 0.014)],
				depth: depth("#7a4a08", 0.05, 0.12),
				shadows: [shadow("rgba(0,0,0,0.55)", 0.1, 0.22, 0.16)],
			},
		],
		steel: [
			"Steel",
			{
				fill: bands(["#f2f5f8", "#bcc6cf", "#8d99a5", "#dfe5ea"]),
				depth: depth("#3f4a55", 0.05, 0.08),
			},
		],
	},
	block: {
		"block-yellow": [
			"Yellow Block",
			block("#ffe135", "#b86e00", { edge: INK }),
		],
		"block-red": [
			"Red Block",
			block("#ff4a4a", "#7a0f18", { edge: "#ffffff" }),
		],
		"block-blue": [
			"Blue Block",
			block("#4ac2ff", "#123f9c", { edge: "#ffffff" }),
		],
		"block-white": ["White Block", block("#ffffff", "#8a8f99")],
		"block-pink": [
			"Pink Block",
			block("#ff9ad5", "#b02a7a", { edge: "#ffffff" }),
		],
		"block-green": [
			"Green Block",
			block("#8dff6a", "#13702e", { x: 0, y: 0.15, edge: "#0a3d1a" }),
		],
		"block-purple": [
			"Purple Block",
			block("#d3a8ff", "#4a1a9c", { x: -0.09, y: 0.09, edge: "#ffffff" }),
		],
		"long-shadow": [
			"Long Shadow",
			{ fill: "#ffffff", depth: depth("rgba(0,0,0,0.12)", 0.5, 0.5) },
		],
		"tall-block": [
			"Tall Block",
			block(fade(["#fff27a", "#ff9f1c"]), "#8a2a08", {
				x: 0,
				y: 0.22,
				edge: "#5c1a04",
			}),
		],
		"hard-shadow": [
			"Hard Shadow",
			{ fill: "#ffffff", shadows: [shadow(INK, 0.07, 0.07)] },
		],
		"red-shadow": [
			"Red Shadow",
			{ fill: "#ffffff", shadows: [shadow("#e5222f", 0.06, 0.06)] },
		],
		"split-shadow": [
			"Split Shadow",
			{
				fill: "#ffffff",
				shadows: [shadow("#ff0044", 0.05, 0), shadow("#00e5ff", -0.05, 0)],
			},
		],
		gamer: [
			"Gamer",
			{
				fill: fade(["#ffffff", "#8dffef", "#12b8ff"]),
				outlines: [line("#0a1a4a", 0.05), line("#12f3ff", 0.025)],
				depth: depth("#2a0a8a", 0.06, 0.12),
			},
		],
	},
	comic: {
		pow: [
			"Pow",
			{
				fill: fade(["#fff27a", "#ffb01a"]),
				outlines: [line("#e5222f", 0.05), line(INK, 0.05)],
				depth: depth(INK, 0.07, 0.09),
			},
		],
		boom: [
			"Boom",
			{
				fill: "#ffffff",
				outlines: [line(INK, 0.05)],
				boxes: [
					box("burst", "#ff3b30", {
						padding: [0.4, 0.22],
						outline: { color: INK, width: 0.05 },
					}),
				],
			},
		],
		"pop-dots": [
			"Pop Dots",
			{
				fill: pattern("dots", ["#ffe135", "#ff5a36"], 0.14),
				outlines: [line(INK, 0.05)],
				shadows: [shadow("#2aa8ff", 0.09, 0.09)],
			},
		],
		superhero: [
			"Superhero",
			{
				fill: fade(["#ff6a5c", "#d0101c"]),
				outlines: [line("#ffe135", 0.05), line("#12307a", 0.05)],
				depth: depth("#0a1a4a", 0.06, 0.1),
			},
		],
		meme: ["Meme", { ...outlined("#ffffff", [INK, 0.08]), isUppercase: true }],
		manga: [
			"Manga",
			{
				fill: INK,
				outlines: [line("#ffffff", 0.09), line(INK, 0.02)],
			},
		],
		variety: [
			"Variety Show",
			{
				fill: fade(["#ffffff", "#ffe135"]),
				outlines: [
					line("#ff2b7a", 0.06),
					line("#ffffff", 0.035),
					line("#4a12b8", 0.045),
				],
			},
		],
		splat: [
			"Splat",
			{
				fill: pattern("spots", ["#b4ff3d", "#4ad01a"], 0.4),
				outlines: [line("#12380a", 0.06)],
				depth: depth("#12380a", 0.03, 0.08),
			},
		],
	},
	retro: {
		seventies: [
			"Seventies",
			{
				fill: "#fff0d0",
				shadows: [
					shadow("#7a2a1a", 0.18, 0.18),
					shadow("#d0502a", 0.12, 0.12),
					shadow("#f0a03a", 0.06, 0.06),
				],
			},
		],
		eighties: [
			"Eighties",
			{
				fill: fade(["#2a0a5c", "#ff2bd6", "#ffd24a"]),
				outlines: [line("#ffffff", 0.02), line("#12b8ff", 0.03)],
				glows: [{ color: "#ff2bd6", size: 0.5 }],
			},
		],
		vaporwave: [
			"Vaporwave",
			{
				fill: blend(["#ff9ae6", "#9ab8ff", "#8dffef"]),
				shadows: [shadow("#5c2aff", 0.08, 0.08), shadow("#ff2bd6", 0.04, 0.04)],
			},
		],
		vhs: [
			"VHS",
			{
				fill: "#f4f4ff",
				shadows: [
					shadow("rgba(255,0,60,0.85)", 0.045, 0.01),
					shadow("rgba(0,210,255,0.85)", -0.045, -0.01),
				],
				glows: [{ color: "rgba(120,140,255,0.7)", size: 0.25 }],
			},
		],
		diner: [
			"Diner",
			{
				fill: "#e5222f",
				outlines: [line("#fff3dc", 0.05), line("#12607a", 0.04)],
				depth: depth("#12607a", 0.06, 0.06),
			},
		],
		"pixel-green": ["Old Monitor", { ...glow("#5cff7a", "#12c93a", 0.45) }],
		"film-title": [
			"Film Title",
			{
				fill: "#f5e6c0",
				shadows: [shadow("rgba(60,20,0,0.9)", 0.04, 0.04, 0.04)],
			},
		],
		stripes: [
			"Retro Stripes",
			{
				fill: bands(["#ffd24a", "#ff9f1c", "#ff5a36", "#c4247a", "#5c2a9c"]),
				outlines: [line("#fff3dc", 0.04)],
			},
		],
		cassette: [
			"Cassette",
			{
				fill: "#fff3dc",
				outlines: [
					line("#e0503a", 0.035),
					line("#f0a03a", 0.035),
					line("#2a8a8a", 0.035),
				],
			},
		],
	},
	cute: {
		bubblegum: [
			"Bubblegum",
			{
				fill: fade(["#ffe0f2", "#ff8ac9"]),
				outlines: [line("#ffffff", 0.05), line("#ff5aa8", 0.05)],
				shadows: [shadow("rgba(196,18,106,0.4)", 0, 0.08, 0.1)],
			},
		],
		marshmallow: [
			"Marshmallow",
			{
				fill: "#ffffff",
				outlines: [line("#ffc2dc", 0.08)],
				shadows: [shadow("#f08ab8", 0, 0.07)],
			},
		],
		honey: [
			"Honey",
			{
				fill: fade(["#fff3a8", "#ffb81a"]),
				outlines: [line("#8a4a08", 0.06)],
				shadows: [shadow("#5c2e04", 0, 0.06)],
			},
		],
		banana: [
			"Banana",
			{
				fill: pattern("spots", ["#ffe135", "#c98a1b"], 0.7),
				outlines: [line("#5c3a08", 0.05), line("#ffffff", 0.05)],
			},
		],
		polka: [
			"Polka",
			{
				fill: pattern("dots", ["#ff6ab0", "#ffffff"], 0.2),
				outlines: [line("#ffffff", 0.05), line("#ff6ab0", 0.035)],
			},
		],
		lovely: [
			"Lovely",
			{
				fill: pattern("hearts", ["#ff5a7a", "#ffd1dc"], 0.28),
				outlines: [line("#ffffff", 0.06)],
				shadows: [shadow("rgba(176,15,60,0.5)", 0.02, 0.07, 0.08)],
			},
		],
		mint: [
			"Mint",
			{
				fill: "#e0fff2",
				outlines: [line("#2ac49a", 0.06), line("#ffffff", 0.04)],
			},
		],
		lavender: [
			"Lavender",
			{
				fill: fade(["#ffffff", "#d8c2ff"]),
				outlines: [line("#8a5cf0", 0.055)],
				shadows: [shadow("#c9b0ff", 0.05, 0.06)],
			},
		],
		unicorn: [
			"Unicorn",
			{
				fill: blend(["#ff9ad5", "#ffd88a", "#a8ffc9", "#9ac9ff", "#d3a8ff"]),
				outlines: [line("#ffffff", 0.055), line("#b58bff", 0.035)],
			},
		],
		jelly: [
			"Jelly",
			{
				fill: fade(["rgba(255,255,255,0.95)", "rgba(110,220,255,0.75)"]),
				outlines: [line("#2a9cf0", 0.045)],
				glows: [{ color: "#8ae0ff", size: 0.35 }],
			},
		],
	},
	texture: {
		glitter: [
			"Glitter",
			{
				fill: pattern("glitter", ["#e0b040", "#fff6c9", "#a8741a"], 0.6),
				outlines: [line("#5c3a08", 0.025)],
			},
		],
		"pink-glitter": [
			"Pink Glitter",
			{
				fill: pattern("glitter", ["#ff6ab0", "#ffe0f2", "#c4247a"], 0.6),
				outlines: [line("#ffffff", 0.035)],
			},
		],
		chalk: ["Chalk", { fill: pattern("chalk", ["#f5f5f0"]) }],
		grunge: ["Grunge", { fill: pattern("grunge", ["#ffffff"]) }],
		"grunge-red": ["Blood Grunge", { fill: pattern("grunge", ["#c4101c"]) }],
		"barber-pole": [
			"Barber Pole",
			{
				fill: pattern("stripes", ["#ffffff", "#e5222f"], 0.3),
				outlines: [line("#7a0f18", 0.04)],
			},
		],
		caution: [
			"Caution",
			{
				fill: pattern("stripes", ["#ffd21a", INK], 0.36),
				outlines: [line(INK, 0.04), line("#ffd21a", 0.035)],
			},
		],
		racing: [
			"Racing",
			{
				fill: pattern("checks", ["#ffffff", INK], 0.2),
				outlines: [line("#e5222f", 0.05)],
			},
		],
		starry: [
			"Starry",
			{
				fill: pattern("stars", ["#12207a", "#ffe58a"], 0.35),
				outlines: [line("#ffe58a", 0.03)],
				glows: [{ color: "#3a5cff", size: 0.45 }],
			},
		],
		zigzag: [
			"Zigzag",
			{
				fill: pattern("zigzag", ["#ffb02e", "#e0278c"], 0.3),
				outlines: [line("#ffffff", 0.045)],
			},
		],
		sea: [
			"Sea",
			{
				fill: pattern("waves", ["#1a7ad0", "#8ae0ff"], 0.3),
				outlines: [line("#ffffff", 0.045)],
			},
		],
		scanlines: [
			"Scan Lines",
			{
				fill: pattern("lines", ["#8dffef", "#12707a"], 0.09),
				glows: [{ color: "#12f3ff", size: 0.35 }],
			},
		],
		dalmatian: [
			"Dalmatian",
			{
				fill: pattern("spots", ["#ffffff", INK], 0.45),
				outlines: [line(INK, 0.04)],
			},
		],
	},
	label: {
		"label-black": [
			"Black Label",
			label("#ffffff", "rect", INK, { by: "line" }),
		],
		"label-white": [
			"White Label",
			label(INK, "rect", "#ffffff", { by: "line" }),
		],
		"label-yellow": [
			"Yellow Label",
			label(INK, "rect", "#ffe135", { by: "line", radius: 0.12 }),
		],
		"label-red": [
			"Red Label",
			label("#ffffff", "slant", "#e5222f", { by: "line" }),
		],
		"label-glass": [
			"Glass Label",
			label("#ffffff", "rect", "rgba(255,255,255,0.22)", {
				radius: 0.25,
				padding: [0.45, 0.2],
				outline: { color: "rgba(255,255,255,0.55)", width: 0.02 },
			}),
		],
		pill: [
			"Pill",
			label("#ffffff", "pill", blend(["#7a2bff", "#ff2b9c"]), {
				by: "line",
				padding: [0.5, 0.12],
			}),
		],
		marker: [
			"Marker",
			label(INK, "brush", "#fff04a", { by: "line", padding: [0.25, 0.02] }),
		],
		"brush-red": [
			"Red Brush",
			label("#ffffff", "brush", "#d0101c", { padding: [0.5, 0.15] }),
		],
		tape: [
			"Tape",
			label("#3a2a12", "tape", "rgba(245,225,160,0.92)", {
				by: "line",
				padding: [0.5, 0.1],
			}),
		],
		"torn-paper": [
			"Torn Paper",
			label(INK, "torn", "#f5f0e4", {
				padding: [0.5, 0.2],
				shadow: shadow("rgba(0,0,0,0.5)", 0.02, 0.06, 0.12),
			}),
		],
		ransom: [
			"Ransom Note",
			{
				fill: INK,
				boxes: [box("torn", "#f5f0e4", { by: "word", padding: [0.2, 0.06] })],
				warp: warp("jumble", 0.5),
			},
		],
		ribbon: [
			"Ribbon",
			label("#ffffff", "ribbon", "#d0204a", { padding: [0.7, 0.12] }),
		],
		"price-tag": [
			"Price Tag",
			label(INK, "tag", "#ffd21a", { padding: [0.6, 0.15] }),
		],
		underline: [
			"Underline",
			{ fill: "#ffffff", boxes: [box("underline", "#ffe135", { by: "line" })] },
		],
		frame: [
			"Frame",
			label("#ffffff", "rect", undefined, {
				padding: [0.5, 0.25],
				outline: { color: "#ffffff", width: 0.045 },
			}),
		],
		corners: [
			"Corners",
			label("#ffffff", "corners", "#ffffff", { padding: [0.5, 0.25] }),
		],
		ticket: [
			"Ticket",
			label("#5c1a1a", "ticket", "#ffe0b0", { padding: [0.7, 0.2] }),
		],
	},
	bubble: {
		"speech-white": [
			"Speech Bubble",
			label(INK, "bubble", "#ffffff", {
				padding: [0.55, 0.3],
				outline: { color: INK, width: 0.04 },
			}),
		],
		"speech-right": [
			"Speech Right",
			label("#ffffff", "bubble-right", "#1a84ff", { padding: [0.5, 0.22] }),
		],
		"speech-grey": [
			"Chat Grey",
			label(INK, "bubble", "#e6e6eb", { padding: [0.5, 0.22] }),
		],
		"speech-yellow": [
			"Yellow Bubble",
			label(INK, "bubble", "#ffe135", {
				padding: [0.55, 0.3],
				outline: { color: INK, width: 0.05 },
				shadow: shadow(INK, 0.08, 0.08),
			}),
		],
		thought: [
			"Thought",
			label(INK, "thought", "#ffffff", {
				padding: [0.8, 0.5],
				outline: { color: INK, width: 0.04 },
			}),
		],
		shout: [
			"Shout",
			label(INK, "burst", "#ffffff", {
				padding: [0.4, 0.22],
				outline: { color: INK, width: 0.05 },
			}),
		],
		cloud: [
			"Cloud",
			label("#3a7ad0", "cloud", "#ffffff", {
				padding: [0.8, 0.5],
				shadow: shadow("rgba(40,90,160,0.4)", 0, 0.08, 0.15),
			}),
		],
		heart: [
			"Heart",
			label("#ffffff", "heart", fade(["#ff7a9c", "#e0204a"]), {
				padding: [0.2, 0.5],
			}),
		],
		oval: [
			"Oval",
			label("#ffffff", "ellipse", "#7a2bff", { padding: [0.8, 0.45] }),
		],
		window: [
			"Window",
			label(INK, "window", "#ffffff", { padding: [0.6, 0.45] }),
		],
		"film-strip": [
			"Film Strip",
			label("#ffffff", "film", INK, { padding: [0.6, 0.45] }),
		],
	},
	shape: {
		"arc-up": [
			"Arch",
			{ ...outlined("#ffffff", [INK, 0.05]), warp: warp("arc-up", 0.8) },
		],
		"arc-down": [
			"Smile",
			{ ...outlined("#ffe135", [INK, 0.05]), warp: warp("arc-down", 0.8) },
		],
		badge: [
			"Round Badge",
			{
				fill: fade(GOLD),
				outlines: [line("#5c3a08", 0.03)],
				warp: warp("arc-up", 1.5),
			},
		],
		wavy: [
			"Wavy",
			{
				fill: blend(["#12f3ff", "#7a4bff"]),
				outlines: [line("#ffffff", 0.04)],
				warp: warp("wave"),
			},
		],
		rise: [
			"Rising",
			{
				...block("#ffe135", "#c4241a", { edge: INK }),
				warp: warp("rise"),
			},
		],
		fall: [
			"Falling",
			{
				fill: "#ffffff",
				depth: depth("#2a5cff", 0.06, 0.08),
				warp: warp("fall"),
			},
		],
		bulge: [
			"Bulge",
			{
				fill: fade(["#fff27a", "#ff8a1a"]),
				outlines: [line("#7a1a04", 0.06)],
				warp: warp("bulge"),
			},
		],
		pinch: [
			"Pinch",
			{
				fill: fade(["#c9ffe0", "#12b87a"]),
				outlines: [line("#04402a", 0.05)],
				warp: warp("pinch"),
			},
		],
		jumble: [
			"Jumble",
			{
				fill: blend(["#ff5c8a", "#ffb02e", "#3dd68c", "#2aa8ff"], {
					isHard: true,
				}),
				outlines: [line("#ffffff", 0.06)],
				shadows: [shadow("rgba(0,0,0,0.45)", 0.03, 0.06, 0.06)],
				warp: warp("jumble"),
			},
		],
		steps: [
			"Steps",
			{ ...outlined("#ffffff", ["#7a2bff", 0.06]), warp: warp("steps") },
		],
	},
};
