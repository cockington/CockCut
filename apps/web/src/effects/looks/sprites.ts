import { createCanvasSurface } from "@/services/renderer/canvas-utils";

type Context = OffscreenCanvasRenderingContext2D;
/**
 * Draws in a box from -1 to 1, y pointing down. In greys that get tinted, or in
 * its own colours if it only has one look: then the tint should stay white.
 */
type Draw = (ctx: Context) => void;

const CELL = 128;
const COLUMNS = 8;
const LETTER_CELL = 64;
const LETTER_COLUMNS = 16;
const LETTER_ROWS = 6;
const TAU = Math.PI * 2;

function shape({
	path,
	light = "#ffffff",
	dark = "#c9c9c9",
}: {
	path: string;
	light?: string;
	dark?: string;
}): Draw {
	return (ctx) => {
		const shade = ctx.createLinearGradient(-0.5, -0.9, 0.4, 0.9);
		shade.addColorStop(0, light);
		shade.addColorStop(1, dark);
		ctx.fillStyle = shade;
		ctx.fill(new Path2D(path));
	};
}

/** The same path as if drawn by hand with a marker. */
function doodle({
	path,
	width = 0.14,
	tint = "#fff",
}: {
	path: string;
	width?: number;
	tint?: string;
}): Draw {
	return (ctx) => {
		ctx.strokeStyle = tint;
		ctx.lineWidth = width;
		ctx.stroke(new Path2D(path));
	};
}

function polygon({
	points,
	inner,
	turn = -Math.PI / 2,
	outer = 0.9,
}: {
	points: number;
	/** Radius of the notches between the points, if any. */
	inner?: number;
	turn?: number;
	outer?: number;
}): string {
	const count = inner === undefined ? points : points * 2;
	return `${Array.from({ length: count }, (_, index) => {
		const radius = inner !== undefined && index % 2 === 1 ? inner : outer;
		const angle = turn + (index / count) * TAU;
		return `${index === 0 ? "M" : "L"}${(Math.cos(angle) * radius).toFixed(3)} ${(Math.sin(angle) * radius).toFixed(3)}`;
	}).join("")}Z`;
}

function repeat({ count, draw }: { count: number; draw: Draw }): Draw {
	return (ctx) => {
		for (let index = 0; index < count; index++) {
			ctx.save();
			ctx.rotate((index / count) * TAU);
			draw(ctx);
			ctx.restore();
		}
	};
}

function stack(...draws: Draw[]): Draw {
	return (ctx) => {
		for (const draw of draws) draw(ctx);
	};
}

function halo({ stops }: { stops: [number, string][] }): Draw {
	return (ctx) => {
		const fade = ctx.createRadialGradient(0, 0, 0, 0, 0, 0.95);
		for (const [at, color] of stops) fade.addColorStop(at, color);
		ctx.fillStyle = fade;
		ctx.fillRect(-1, -1, 2, 2);
	};
}

function pixels({ rows }: { rows: string[] }): Draw {
	return (ctx) => {
		const size = 1.8 / Math.max(rows.length, rows[0].length);
		for (const [y, row] of rows.entries()) {
			for (const [x, pixel] of [...row].entries()) {
				if (pixel === ".") continue;
				ctx.fillStyle = pixel === "o" ? "#fff" : "#bbb";
				ctx.fillRect(
					(x - row.length / 2) * size,
					(y - rows.length / 2) * size,
					size * 1.02,
					size * 1.02,
				);
			}
		}
	};
}

function symbol({ text, font }: { text: string; font: string }): Draw {
	return (ctx) => {
		ctx.fillStyle = "#fff";
		ctx.textAlign = "center";
		ctx.textBaseline = "middle";
		ctx.save();
		ctx.scale(0.02, 0.02);
		ctx.font = `bold 80px ${font}`;
		ctx.fillText(text, 0, 4);
		ctx.restore();
	};
}

const HEART =
	"M0 .85C-.35 .55-.95 .2-.95-.3C-.95-.65-.68-.82-.46-.82C-.22-.82-.06-.68 0-.5C.06-.68 .22-.82 .46-.82C.68-.82 .95-.65 .95-.3C.95 .2 .35 .55 0 .85Z";
const BAT =
	"M0-.3L.08-.5L.16-.3C.3-.4 .4-.55 .42-.7C.7-.6 .92-.3 .95 .2C.8 .02 .65 .05 .58 .25C.45 .05 .3 .1 .22 .4C.12 .25 .05 .35 0 .55C-.05 .35-.12 .25-.22 .4C-.3 .1-.45 .05-.58 .25C-.65 .05-.8 .02-.95 .2C-.92-.3-.7-.6-.42-.7C-.4-.55-.3-.4-.16-.3L-.08-.5Z";
const GHOST =
	"M-.6 .85V-.15C-.6-.65-.3-.9 0-.9S.6-.65 .6-.15V.85L.4 .65L.2 .85L0 .65L-.2 .85L-.4 .65Z";
const PUMPKIN =
	"M0-.55C.15-.68 .42-.68 .55-.5C.85-.5 .95-.1 .95 .15C.95 .55 .75 .85 .45 .82C.3 .92 .1 .9 0 .82C-.1 .9-.3 .92-.45 .82C-.75 .85-.95 .55-.95 .15C-.95-.1-.85-.5-.55-.5C-.42-.68-.15-.68 0-.55Z";
const FACE =
	"M-.55-.1L-.3-.35L-.12-.1ZM.55-.1L.3-.35L.12-.1ZM-.65 .25C-.35 .4 .35 .4 .65 .25C.55 .65 .25 .7 .2 .55L.05 .68L-.1 .55L-.25 .68C-.45 .62-.6 .5-.65 .25Z";
const PETAL = "M0 .9C-.6 .5-.65-.3-.25-.85L0-.62L.25-.85C.65-.3 .6 .5 0 .9Z";
const LEAF = "M0 .95C-.75 .5-.7-.35 0-.95C.7-.35 .75 .5 0 .95Z";
const MAPLE =
	"M0-.95L.16-.55L.4-.68L.34-.2L.62-.42L.68-.24L.95-.2L.72 .08L.82 .2L.42 .48L.46 .62L.06 .55V.95H-.06V.55L-.46 .62L-.42 .48L-.82 .2L-.72 .08L-.95-.2L-.68-.24L-.62-.42L-.34-.2L-.4-.68L-.16-.55Z";
const FLAME =
	"M.05-.95C.1-.55 .6-.3 .6 .3C.6 .7 .35 .92 0 .92S-.6 .7-.6 .3C-.6 .05-.45-.1-.35-.3C-.3-.15-.22-.08-.12-.05C-.2-.4-.12-.75 .05-.95Z";
const LIPS =
	"M-.95 0C-.6-.4-.3-.55-.15-.42C-.08-.36 .08-.36 .15-.42C.3-.55 .6-.4 .95 0C.6 .45 .3 .58 0 .58S-.6 .45-.95 0Z";
const BOLT = "M.2-.95L-.55 .12H-.05L-.25 .95L.6-.22H.08Z";
const CROWN =
	"M-.8 .6L-.95-.4L-.45 0L0-.75L.45 0L.95-.4L.8 .6ZM-.8 .68H.8V.85H-.8Z";
const DROP =
	"M0-.95C.2-.45 .55-.1 .55 .35C.55 .7 .3 .92 0 .92S-.55 .7-.55 .35C-.55-.1-.2-.45 0-.95Z";
const BANANA =
	"M.48-.92L.66-.86L.6-.6C.85 .1 .35 .8-.5 .82C-.72 .82-.86 .72-.84 .6C-.3 .5 .1 .1 .38-.6Z";
const BELL =
	"M0-.9C.1-.9 .14-.82 .12-.74C.42-.62 .55-.35 .55 0C.55 .3 .65 .45 .8 .6H-.8C-.65 .45-.55 .3-.55 0C-.55-.35-.42-.62-.12-.74C-.14-.82-.1-.9 0-.9ZM-.2 .68H.2C.2 .95-.2 .95-.2 .68Z";
const TREE =
	"M0-.95L.4-.4H.2L.58 .05H.32L.72 .58H.12V.92H-.12V.58H-.72L-.32 .05H-.58L-.2-.4H-.4Z";
const CLOUD =
	"M-.6 .4C-1 .4-1-.1-.62-.12C-.6-.5-.15-.6 .05-.35C.3-.6 .7-.4 .66-.08C1-.05 1 .4 .65 .4Z";
const MOON = "M.3-.9A.9 .9 0 1 0 .3 .9A.75 .75 0 0 1 .3-.9Z";

const wings = ({ rounded }: { rounded: boolean }): Draw =>
	stack(
		(ctx) => {
			for (const side of [-1, 1]) {
				ctx.save();
				ctx.scale(side, 1);
				shape({
					path: rounded
						? "M.05-.1C.2-.8 .95-1 .92-.5C.9-.1 .5 .05 .05 .05ZM.05 .05C.6 .05 .75 .4 .55 .7C.35 .95 .08 .6 .05 .15Z"
						: "M.05-.05C.15-.6 .6-.95 .95-.85C.98-.4 .75 .05 .05 .08ZM.05 .08C.5 .1 .7 .3 .5 .6L.55 .92L.35 .68C.15 .6 .05 .4 .05 .15Z",
					dark: "#a8a8a8",
				})(ctx);
				ctx.fillStyle = "#ffffff90";
				ctx.beginPath();
				ctx.ellipse(0.62, -0.5, 0.14, 0.2, 0.6, 0, TAU);
				ctx.fill();
				ctx.restore();
			}
		},
		(ctx) => {
			ctx.fillStyle = "#555";
			ctx.beginPath();
			ctx.ellipse(0, 0.05, 0.05, 0.38, 0, 0, TAU);
			ctx.fill();
		},
	);

const snowflake = ({ branches }: { branches: string }): Draw =>
	repeat({
		count: 6,
		draw: doodle({ path: `M0 0V-.88${branches}`, width: 0.09 }),
	});

/** Leaves holes where the path is, for eyes and mouths. */
function cut({ path }: { path: string }): Draw {
	return (ctx) => {
		ctx.globalCompositeOperation = "destination-out";
		ctx.fill(new Path2D(path));
		ctx.globalCompositeOperation = "source-over";
	};
}

const circle = ({ x = 0, y = 0, r }: { x?: number; y?: number; r: number }) =>
	`M${x - r} ${y}A${r} ${r} 0 1 0 ${x + r} ${y}A${r} ${r} 0 1 0 ${x - r} ${y}Z`;

/** In the order of their place in the atlas. Neighbours can be mixed at random. */
const SPRITES = {
	glow: halo({
		stops: [
			[0, "#ffffffff"],
			[0.25, "#ffffff90"],
			[0.6, "#ffffff22"],
			[1, "#ffffff00"],
		],
	}),
	disc: halo({
		stops: [
			[0, "#ffffff70"],
			[0.8, "#ffffff95"],
			[0.9, "#ffffffe0"],
			[0.96, "#ffffff00"],
		],
	}),
	hexagon: stack(
		shape({
			path: polygon({ points: 6 }),
			light: "#ffffff90",
			dark: "#ffffff70",
		}),
		doodle({ path: polygon({ points: 6, outer: 0.86 }), width: 0.06 }),
	),
	bubble: stack(
		halo({
			stops: [
				[0, "#ffffff08"],
				[0.75, "#ffffff18"],
				[0.92, "#ffffffb0"],
				[0.98, "#ffffff00"],
			],
		}),
		(ctx) => {
			ctx.fillStyle = "#ffffffd0";
			ctx.beginPath();
			ctx.ellipse(-0.4, -0.45, 0.2, 0.1, -0.7, 0, TAU);
			ctx.fill();
		},
	),
	sparkle: stack(
		halo({
			stops: [
				[0, "#ffffffb0"],
				[0.35, "#ffffff28"],
				[0.8, "#ffffff00"],
			],
		}),
		shape({ path: polygon({ points: 4, inner: 0.09 }), dark: "#fff" }),
	),
	sparkleLong: stack(
		halo({
			stops: [
				[0, "#ffffffc0"],
				[0.3, "#ffffff20"],
				[0.7, "#ffffff00"],
			],
		}),
		shape({
			path: "M0-.95L.05-.07L.5 0L.05 .07L0 .95L-.05 .07L-.5 0L-.05-.07Z",
			dark: "#fff",
		}),
	),
	star: shape({ path: polygon({ points: 5, inner: 0.42 }) }),
	starDoodle: doodle({ path: polygon({ points: 5, inner: 0.4, outer: 0.8 }) }),
	heart: stack(shape({ path: HEART }), (ctx) => {
		ctx.fillStyle = "#ffffffc0";
		ctx.beginPath();
		ctx.ellipse(-0.5, -0.45, 0.2, 0.12, -0.7, 0, TAU);
		ctx.fill();
	}),
	heartDoodle: (ctx) => {
		ctx.scale(0.86, 0.86);
		doodle({ path: HEART })(ctx);
	},
	heartPixel: pixels({
		rows: [
			".xx...xx.",
			"xoox.xxxx",
			"xooxxxxxx",
			"xxxxxxxxx",
			".xxxxxxx.",
			"..xxxxx..",
			"...xxx...",
			"....x....",
		],
	}),
	gem: stack(
		shape({ path: "M-.5-.6H.5L.92-.15L0 .85L-.92-.15Z", dark: "#9a9a9a" }),
		doodle({
			path: "M-.92-.15H.92M-.5-.6L-.3-.15L0 .85L.3-.15L.5-.6M-.3-.15L0-.6L.3-.15",
			width: 0.04,
		}),
	),
	butterfly: wings({ rounded: false }),
	butterflyRound: wings({ rounded: true }),
	petal: shape({ path: PETAL, dark: "#b5b5b5" }),
	petalRound: shape({
		path: "M0 .85C-.8 .5-.75-.6 0-.8C.75-.6 .8 .5 0 .85Z",
		dark: "#a5a5a5",
	}),
	flower: stack(
		repeat({
			count: 5,
			draw: shape({ path: "M0-.1C-.5-.4-.35-.95 0-.92C.35-.95 .5-.4 0-.1Z" }),
		}),
		shape({ path: circle({ r: 0.17 }), light: "#999", dark: "#777" }),
	),
	rose: stack(shape({ path: circle({ r: 0.85 }), dark: "#8a8a8a" }), (ctx) => {
		for (let ring = 0; ring < 4; ring++) {
			ctx.strokeStyle = ring % 2 ? "#00000045" : "#00000070";
			ctx.lineWidth = 0.07;
			for (let petal = 0; petal < 3; petal++) {
				const angle = petal * (TAU / 3) + ring * 1.1;
				ctx.beginPath();
				ctx.arc(
					Math.cos(angle) * 0.1,
					Math.sin(angle) * 0.1,
					0.16 + ring * 0.17,
					angle - 1,
					angle + 1,
				);
				ctx.stroke();
			}
		}
	}),
	leaf: stack(
		shape({ path: LEAF, dark: "#9a9a9a" }),
		doodle({ path: "M0-.7V.95", width: 0.04 }),
	),
	maple: shape({ path: MAPLE, dark: "#a0a0a0" }),
	feather: stack(
		shape({
			path: "M-.1 .95C-.05 .4-.45 .1-.3-.4C-.2-.75 .1-.95 .35-.95C.5-.6 .45-.1 .2 .25C.08 .45 0 .6-.03 .95Z",
			dark: "#b0b0b0",
		}),
		(ctx) => {
			ctx.strokeStyle = "#00000040";
			ctx.lineWidth = 0.035;
			ctx.stroke(new Path2D("M-.06 .95C0 .3 .1-.3 .3-.85"));
		},
	),
	cloud: shape({ path: CLOUD, dark: "#e0e0e0" }),
	snow: snowflake({ branches: "M0-.5L.2-.72M0-.5L-.2-.72" }),
	snowFern: snowflake({
		branches:
			"M0-.3L.2-.48M0-.3L-.2-.48M0-.55L.18-.73M0-.55L-.18-.73M0-.12L.1-.2M0-.12L-.1-.2",
	}),
	snowStar: snowflake({
		branches: "M-.13-.86H.13M0-.45L.26-.45L.13-.22ZM0-.45L-.26-.45",
	}),
	drop: shape({ path: DROP, dark: "#b0b0b0" }),
	bat: shape({ path: BAT, dark: "#fff" }),
	ghost: stack(
		shape({ path: GHOST, dark: "#d5d5d5" }),
		cut({
			path:
				circle({ x: -0.22, y: -0.3, r: 0.11 }) +
				circle({ x: 0.22, y: -0.3, r: 0.11 }) +
				circle({ y: 0.08, r: 0.14 }),
		}),
	),
	pumpkin: stack(
		shape({ path: PUMPKIN, light: "#ffa636", dark: "#c9480b" }),
		(ctx) => {
			ctx.strokeStyle = "#00000030";
			ctx.lineWidth = 0.05;
			ctx.stroke(
				new Path2D("M-.35-.5C-.6-.1-.6 .5-.35 .8M.35-.5C.6-.1 .6 .5 .35 .8"),
			);
		},
		shape({ path: "M-.06-.52L-.1-.9L.12-.95L.1-.52Z", light: "#7c9c3c", dark: "#3f5a1c" }),
		shape({ path: FACE, light: "#fff3a0", dark: "#ffc02e" }),
	),
	skull: stack(
		shape({
			path: "M-.75-.15C-.75-.65-.4-.92 0-.92S.75-.65 .75-.15C.75 .15 .65 .3 .45 .4V.8H-.45V.4C-.65 .3-.75 .15-.75-.15Z",
		}),
		cut({
			path: `${circle({ x: -0.32, y: -0.12, r: 0.2 })}${circle({ x: 0.32, y: -0.12, r: 0.2 })}M0 .12L.1 .35H-.1ZM-.2 .6H-.14V.85H-.2ZM-.03 .6H.03V.85H-.03ZM.14 .6H.2V.85H.14Z`,
		}),
	),
	confetti: shape({ path: "M-.42-.8H.42V.8H-.42Z", dark: "#b0b0b0" }),
	confettiRound: shape({ path: circle({ r: 0.6 }), dark: "#b0b0b0" }),
	streamer: doodle({
		path: "M-.5-.85C.6-.75-.6-.35 .3-.2S-.5 .3 .3 .4S-.2 .8 .4 .88",
		width: 0.2,
	}),
	balloon: stack(
		shape({
			path: "M0-.95C.45-.95 .65-.6 .6-.25C.55 .1 .25 .38 .06 .45L.12 .56H-.12L-.06 .45C-.25 .38-.55 .1-.6-.25C-.65-.6-.45-.95 0-.95Z",
			dark: "#9a9a9a",
		}),
		doodle({ path: "M0 .56C.15 .7-.12 .8 .02 .95", width: 0.035 }),
		(ctx) => {
			ctx.fillStyle = "#ffffffb0";
			ctx.beginPath();
			ctx.ellipse(-0.25, -0.58, 0.1, 0.18, 0.5, 0, TAU);
			ctx.fill();
		},
	),
	gift: stack(
		shape({ path: "M-.75-.2H.75V.85H-.75ZM-.85-.45H.85V-.15H-.85Z", light: "#ff5a5f", dark: "#b3121f" }),
		(ctx) => {
			ctx.fillStyle = "#ffd65a";
			ctx.fillRect(-0.12, -0.45, 0.24, 1.3);
		},
		doodle({
			tint: "#ffd65a",
			path: "M0-.45C-.1-.95-.6-.95-.5-.6C-.45-.48-.2-.45 0-.45C.1-.95 .6-.95 .5-.6C.45-.48 .2-.45 0-.45Z",
			width: 0.1,
		}),
	),
	tree: stack(shape({ path: TREE, light: "#4fae4c", dark: "#14532d" }), (ctx) => {
		for (const [x, y, color] of [
			[0, -0.88, "#ffd84d"],
			[0.08, -0.45, "#ff4d4d"],
			[-0.2, -0.12, "#4dc3ff"],
			[0.22, 0.02, "#ffd84d"],
			[-0.32, 0.42, "#ff4d4d"],
			[0.05, 0.3, "#ff8ad0"],
			[0.4, 0.46, "#4dc3ff"],
		] as const) {
			ctx.fillStyle = color;
			ctx.fill(new Path2D(circle({ x, y, r: 0.075 })));
		}
	}),
	bell: shape({ path: BELL, light: "#ffe98a", dark: "#c07f10" }),
	candyCane: (ctx) => {
		const cane = new Path2D("M-.3 .85V-.35C-.3-.9 .5-.9 .5-.35V-.2");
		ctx.strokeStyle = "#fff";
		ctx.lineWidth = 0.26;
		ctx.stroke(cane);
		ctx.globalCompositeOperation = "source-atop";
		ctx.strokeStyle = "#d81b2d";
		ctx.lineWidth = 0.14;
		for (let line = -8; line < 8; line++) {
			ctx.stroke(new Path2D(`M-1 ${line * 0.32}L1 ${line * 0.32 - 1}`));
		}
		ctx.globalCompositeOperation = "source-over";
	},
	lips: stack(shape({ path: LIPS, dark: "#b0b0b0" }), (ctx) => {
		ctx.strokeStyle = "#00000080";
		ctx.lineWidth = 0.06;
		ctx.stroke(new Path2D("M-.85 0C-.4 .08-.2-.05 0 .04C.2-.05 .4 .08 .85 0"));
	}),
	bolt: shape({ path: BOLT, dark: "#d0d0d0" }),
	crown: shape({ path: CROWN, dark: "#b0b0b0" }),
	flame: stack(shape({ path: FLAME, light: "#bbb", dark: "#999" }), (ctx) => {
		ctx.translate(0, 0.3);
		ctx.scale(0.55, 0.55);
		shape({ path: FLAME, dark: "#fff" })(ctx);
	}),
	note: shape({
		path: "M-.1-.85L.5-.65V-.25L.06-.4V.55C.06 .98-.6 .98-.55 .6C-.5 .32-.2 .3-.1 .38Z",
		dark: "#ddd",
	}),
	notes: shape({
		path: "M-.45-.65L.7-.9V.4C.75 .8 .15 .85 .2 .5C.22 .25 .45 .2 .52 .28V-.45L-.28-.27V.62C-.22 1-.82 1-.78 .68C-.75 .44-.52 .4-.45 .48Z",
		dark: "#ddd",
	}),
	question: symbol({ text: "?", font: "Arial, sans-serif" }),
	exclamation: symbol({ text: "!", font: "Arial, sans-serif" }),
	dollar: symbol({ text: "$", font: "Arial, sans-serif" }),
	banana: stack(shape({ path: BANANA, light: "#fff05a", dark: "#eeb512" }), (ctx) => {
		ctx.fillStyle = "#6b4a12";
		ctx.fill(new Path2D("M.48-.92L.66-.86L.64-.74L.44-.8Z"));
	}),
	moon: shape({ path: MOON, dark: "#e5e5e5" }),
	swirl: doodle({
		path: "M0 0C.2-.2 .4 .1 .15 .28C-.15 .45-.5 .1-.35-.25C-.15-.7 .55-.6 .68-.1C.8 .45 .35 .85-.1 .82",
	}),
	cross: doodle({ path: "M-.6-.6L.6 .6M.6-.6L-.6 .6", width: 0.2 }),
	arrow: doodle({ path: "M-.8 .5C-.4-.4 .2-.5 .75-.2M.4-.6L.78-.2L.35 .15" }),
	burst: repeat({ count: 10, draw: doodle({ path: "M0-.45V-.88" }) }),
	smile: stack(
		shape({ path: circle({ r: 0.88 }), light: "#ffec6b", dark: "#f5ae1b" }),
		shape({
			light: "#4a2c05",
			dark: "#4a2c05",
			path: `${circle({ x: -0.3, y: -0.22, r: 0.11 })}${circle({ x: 0.3, y: -0.22, r: 0.11 })}M-.5 .15C-.3 .7 .3 .7 .5 .15C.25 .4-.25 .4-.5 .15Z`,
		}),
	),
	spark: shape({ path: "M0-.95L.06 0L0 .95L-.06 0Z", dark: "#fff" }),
	web: stack(
		repeat({ count: 8, draw: doodle({ path: "M0 0V-.95", width: 0.025 }) }),
		...[0.25, 0.45, 0.65, 0.85].map((outer) =>
			doodle({ path: polygon({ points: 8, outer }), width: 0.025 }),
		),
	),
} satisfies Record<string, Draw>;

export type SpriteName = keyof typeof SPRITES;

const SPRITE_NAMES = Object.keys(SPRITES);

/** Its place in the atlas, as the shaders want it. */
export function getSpriteId({ name }: { name: SpriteName }): number {
	return SPRITE_NAMES.indexOf(name);
}

export function drawSpriteAtlas(): OffscreenCanvas {
	const size = CELL * COLUMNS;
	const { canvas, context } = createCanvasSurface({
		width: size,
		height: size,
	});
	for (const [index, draw] of Object.values(SPRITES).entries()) {
		context.save();
		context.translate(
			((index % COLUMNS) + 0.5) * CELL,
			(Math.floor(index / COLUMNS) + 0.5) * CELL,
		);
		context.scale(CELL * 0.45, CELL * 0.45);
		context.beginPath();
		context.rect(-1.1, -1.1, 2.2, 2.2);
		context.clip();
		context.lineCap = "round";
		context.lineJoin = "round";
		draw(context);
		context.restore();
	}
	return canvas;
}

/** White letters on black, for the text on cameras, players and countdowns. */
export function drawLetterAtlas(): OffscreenCanvas {
	const { canvas, context } = createCanvasSurface({
		width: LETTER_CELL * LETTER_COLUMNS,
		height: LETTER_CELL * LETTER_ROWS,
	});
	context.fillStyle = "#000";
	context.fillRect(0, 0, canvas.width, canvas.height);
	context.fillStyle = "#fff";
	context.font = `bold ${LETTER_CELL * 0.9}px Consolas, Menlo, "DejaVu Sans Mono", monospace`;
	context.textAlign = "center";
	context.textBaseline = "middle";
	for (let code = 33; code < 127; code++) {
		const index = code - 32;
		context.fillText(
			String.fromCharCode(code),
			((index % LETTER_COLUMNS) + 0.5) * LETTER_CELL,
			(Math.floor(index / LETTER_COLUMNS) + 0.54) * LETTER_CELL,
			LETTER_CELL * 0.62,
		);
	}
	return canvas;
}
