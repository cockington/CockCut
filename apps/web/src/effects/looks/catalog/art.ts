import { color, fx } from "../builders";
import { defineEffects } from "../define";

/** Pen lines in one direction, thicker where the picture is darker. */
const HATCH = `
float hatch(vec2 q, float angle, float ink, float n) {
	vec2 v = turn(angle) * q;
	float line = abs(fract(v.y * n + noise(v * 9.0) * 0.5) - 0.5) * 2.0;
	return smoothstep(ink + 0.15, ink - 0.15, line) * step(0.02, ink);
}`;

/** White paper with a little tooth to it. */
const PAPER = `vec3(0.97, 0.96, 0.93) - 0.05 * noise(q * 240.0) - 0.04 * fbm(q * 14.0)`;

/** Hand-drawn lines that are redrawn a few times a second. */
const BOIL = `float boil = floor(TIME * 8.0);
	vec2 w = uv + (vec2(noise(q * 14.0 + boil * 3.0), noise(q * 14.0 + 50.0 + boil * 3.0)) - 0.5) * 0.008;`;

export const ART_EFFECTS = defineEffects({
	category: "art",
	keepsShape: true,
	entries: {
		"comic": ["Comic Book", "cartoon pop art dots ink", fx(`vec3 p = posterize(grade(oil(uv, 0.012), 1.6, 1.15, 0.05), 5.0);
	float d = dots(q, 62.0 / SIZE, 0.5, 0.75 - luma(p));
	c = mix(p, p * 0.62, d) * (1.0 - smoothstep(0.25, 0.6, edge(uv, 0.003)));`)],
		"comic-mono": ["Manga", "comic black white screentone ink", fx(`float l = luma(oil(uv, 0.01));
	float tone = l > 0.62 ? 1.0 : l > 0.28 ? 1.0 - dots(q, 80.0 / SIZE, 0.785, (0.75 - l) * 0.9) : 0.04;
	c = vec3(tone * (1.0 - smoothstep(0.2, 0.5, edge(uv, 0.0028))));`)],
		"comic-beat": ["Comic Pop", "cartoon beat color action", fx(`float n = floor(TIME * 2.5);
	vec3 p = posterize(grade(oil(scaled(uv, 1.0 + 0.12 * hit(TIME, 2.5)), 0.012), 1.7, 1.2, 0.04), 4.0);
	float r = step(0.5, fract(atan(q.y, q.x) / PI * 12.0 + n * 0.3));
	vec3 sky = mix(hsv(hash(n), 0.8, 1.0), hsv(hash(n) + 0.08, 0.6, 1.0), r);
	c = mix(p, sky, smoothstep(0.55, 0.8, luma(p)) * 0.8) * (1.0 - smoothstep(0.25, 0.6, edge(uv, 0.003)));`)],
		"cartoon": ["Cartoon", "anime flat cel shading lines", fx(`vec3 p = oil(uv, 0.016 * SIZE);
	float l = luma(p), s = posterize(vec3(l), 6.0).r;
	c = grade(p * (s + 0.08) / (l + 0.08), 1.4, 1.05, 0.03) * (1.0 - 0.85 * smoothstep(0.22, 0.5, edge(uv, 0.0025)));`)],
		"anime-sky": ["Anime Film", "painted bright soft cel", fx(`vec3 p = oil(uv, 0.012);
	c = grade(p, 1.45, 1.0, 0.05) * vec3(0.98, 1.02, 1.06);
	c = screen(c, bloom(uv, 0.06, 0.6) * 0.5) * (1.0 - 0.45 * smoothstep(0.25, 0.6, edge(uv, 0.002)));`)],
		"oil-paint": ["Oil Painting", "brush canvas classic art", fx(`c = grade(oil(uv, 0.02 * SIZE), 1.25, 1.08, 0.0);
	float h = luma(oil(uv + vec2(0.003, 0.003), 0.02 * SIZE)) - luma(c);
	c = c * (0.96 + 0.07 * noise(q * vec2(260.0, 60.0))) + h * 0.5;`)],
		"watercolor": ["Watercolor", "paint wash paper soft", fx(`vec2 w = uv + (vec2(fbm(q * 7.0), fbm(q * 7.0 + 30.0)) - 0.5) * 0.03 * SIZE;
	vec3 p = grade(oil(w, 0.018), 1.3, 0.9, 0.14), paper = ${PAPER};
	c = mix(p, vec3(1.0), smoothstep(0.35, 0.7, fbm(q * 4.0 + 8.0)) * 0.3) * paper;
	c *= 1.0 - 0.3 * smoothstep(0.1, 0.4, edge(w, 0.004));`)],
		"van-gogh": ["Starry Brush", "van gogh swirl paint strokes", fx(`vec2 v = uv;
	for (int i = 0; i < 8; i++) {
		float a = fbm(sq(v) * 3.0 + TIME * 0.05) * 12.0;
		v += vec2(cos(a) / aspect(), sin(a)) * 0.006 * SIZE;
	}
	float a = fbm(q * 3.0 + TIME * 0.05) * 12.0;
	vec2 s = turn(a) * q;
	c = grade(srcLod(v, lodOf(0.006)), 1.6, 1.15, 0.0) * (0.84 + 0.32 * noise(s * vec2(24.0, 130.0)));`)],
		"pointillism": ["Pointillism", "dots paint seurat", fx(`vec3 sum = vec3(0.96, 0.94, 0.88);
	for (float l = 0.0; l < 4.0; l++) {
		float n = (44.0 + l * 12.0) / SIZE;
		vec2 p = turn(l * 0.9) * q * n, id = floor(p), o = vec2(hash(id + l * 9.0), hash(id + 40.0 + l)) - 0.5;
		vec2 at = id + 0.5 + o * 0.5;
		vec3 s = srcLod(unsq(turn(-l * 0.9) * at / n), lodOf(0.008));
		sum = mix(sum, grade(s, 1.5, 1.05, 0.0) + (hash(id * 1.7) - 0.5) * 0.18, smoothstep(0.46, 0.4, length(p - at)));
	}
	c = sum;`)],
		"mosaic-tiles": ["Stone Mosaic", "roman tiles ceramic church", fx(`vec3 s = shards(q * 34.0 / SIZE);
	c = srcLod(unsq((s.xy + 0.5) * SIZE / 34.0), lodOf(0.012));
	c = grade(c, 1.25, 1.1, 0.0) * (0.85 + 0.3 * hash(s.xy)) * mix(0.3, 1.0, smoothstep(0.03, 0.12, s.z));`)],
		"stained-glass": ["Stained Glass", "church window lead color", fx(`vec3 s = shards(q * 13.0 / SIZE);
	c = srcLod(unsq((s.xy + 0.5) * SIZE / 13.0), lodOf(0.04));
	c = grade(c, 1.9, 1.15, -0.04) * (0.8 + 0.35 * noise(q * 30.0)) * smoothstep(0.02, 0.055, s.z);
	c += bloom(uv, 0.08, 0.5) * 0.25 * step(0.05, s.z);`)],
		"sketch": ["Pencil Sketch", "drawing graphite black white", fx(`${BOIL}
	float l = luma(haze(w, 0.004)), ink = 1.0 - l;
	float h = max(hatch(q, 0.7, ink * 1.1 - 0.35, 90.0), hatch(q, -0.6, ink * 1.1 - 0.62, 90.0));
	c = (${PAPER}) * (1.0 - 0.45 * h) * (1.0 - 0.9 * smoothstep(0.1, 0.5, edge(w, 0.0025)));`, HATCH)],
		"sketch-color": ["Colored Pencils", "drawing crayon school", fx(`${BOIL}
	vec3 p = grade(haze(w, 0.006), 1.5, 1.0, 0.08);
	float ink = 1.0 - luma(p), h = max(hatch(q, 0.7, ink * 0.8 + 0.2, 80.0), hatch(q, 0.45, ink - 0.25, 95.0));
	c = mix(${PAPER}, p, 0.35 + 0.6 * h) * (1.0 - 0.7 * smoothstep(0.15, 0.55, edge(w, 0.0025)));`, HATCH)],
		"line-art": ["Line Art", "outline drawing white clean", fx(`c = (${PAPER}) * (1.0 - smoothstep(0.1, 0.38, edge(uv, 0.0022 * SIZE)));`)],
		"line-art-dark": ["Chalkboard", "blackboard chalk outline drawing", fx(`${BOIL}
	float e = smoothstep(0.1, 0.45, edge(w, 0.003)) * (0.6 + 0.6 * noise(q * 180.0));
	c = vec3(0.1, 0.2, 0.16) + 0.06 * fbm(q * 5.0) + vec3(0.95, 0.95, 0.88) * e;`)],
		"line-draw": ["Drawing Reveal", "outline appears sketch to color", fx(`float k = cycle(TIME, 3.0), s = smoothstep(0.0, 0.5, k) * 1.3 - 0.15;
	float e = smoothstep(0.12, 0.4, edge(uv, 0.0025)) * smoothstep(0.0, 0.08, s - fbm(q * 3.0) * 0.6 - uv.x * 0.4);
	vec3 d = (${PAPER}) * (1.0 - e);
	c = mix(d, c, smoothstep(0.0, 0.1, (k - 0.5) * 2.8 - cloudy(q * 2.5)) * step(0.5, k));`), 1.7],
		"blueprint": ["Blueprint", "architect plan grid lines", fx(`vec2 g = abs(fract(q * 16.0) - 0.5), h = abs(fract(q * 4.0) - 0.5);
	float grid = step(0.48, max(g.x, g.y)) * 0.1 + step(0.494, max(h.x, h.y)) * 0.2;
	c = ${color("#12439b")} * (0.9 + 0.2 * fbm(q * 6.0)) + grid + smoothstep(0.1, 0.4, edge(uv, 0.0025)) * vec3(0.85, 0.93, 1.0);`)],
		"neon-lines": ["Neon Lines", "outline glow dark rainbow", fx(`float e = edge(uv, 0.003 * SIZE), g = glowEdge(uv, 0.006 * SIZE);
	c = c * 0.08 + hsv(q.x * 0.5 + q.y * 0.4 + TIME * 0.2, 0.9, 1.0) * (e * 1.4 + g * 1.1) + pow(e, 3.0) * 0.6;`)],
		"neon-lines-blue": ["Tron Lines", "outline glow dark electric", fx(`float e = edge(uv, 0.003 * SIZE), g = glowEdge(uv, 0.007 * SIZE);
	c = c * vec3(0.03, 0.05, 0.1) + ${color("#1fb6ff")} * (e * 1.5 + g * 1.3) + pow(e, 3.0);`)],
		"halftone": ["Halftone", "print dots newspaper black white", fx(`c = mix(vec3(0.97, 0.95, 0.9), vec3(0.08), dots(q, 46.0 / SIZE, 0.785, 1.05 - luma(srcLod(uv, lodOf(0.006))) * 1.1));`)],
		"halftone-color": ["CMYK Print", "dots halftone magazine offset", fx(`vec3 k = 1.0 - srcLod(uv, lodOf(0.005));
	float b = min(k.r, min(k.g, k.b)) * 0.8, n = 52.0 / SIZE;
	c = vec3(0.98, 0.97, 0.94);
	c *= mix(vec3(1.0), vec3(0.0, 0.68, 0.94), dots(q, n, 0.26, k.r - b));
	c *= mix(vec3(1.0), vec3(0.93, 0.0, 0.55), dots(q, n, 1.31, k.g - b));
	c *= mix(vec3(1.0), vec3(1.0, 0.95, 0.0), dots(q, n, 0.0, k.b - b));
	c *= mix(vec3(1.0), vec3(0.12), dots(q, n, 0.785, b));`)],
		"halftone-duo": ["Pop Dots", "halftone pink yellow poster", fx(`c = mix(${color("#ffe14d")}, ${color("#f0187a")}, dots(q, 34.0 / SIZE, 0.6, 1.0 - luma(srcLod(uv, lodOf(0.008)))));`)],
		"halftone-lines": ["Engraved Lines", "banknote halftone stripes etching", fx(`float l = luma(srcLod(uv, lodOf(0.004))), v = q.y * 78.0 / SIZE + sin(q.x * 7.0) * 1.4;
	float w = abs(fract(v) - 0.5) * 2.0;
	c = mix(vec3(0.93, 0.95, 0.88), ${color("#1d4a3a")}, smoothstep(0.12, -0.12, w - (1.02 - l * 1.05)));`)],
		"woodcut": ["Woodcut", "linocut print carved ink", fx(`float l = luma(haze(uv, 0.005)), a = fbm(q * 2.0) * 5.0;
	vec2 v = turn(a * 0.4) * q;
	float s = 0.5 + 0.5 * sin(v.y * 230.0 / SIZE + noise(v * 12.0) * 4.0);
	c = mix(vec3(0.94, 0.9, 0.8), vec3(0.1, 0.07, 0.06), smoothstep(-0.08, 0.08, 0.36 + (s - 0.5) * 0.5 - l + 0.1));`)],
		"paper-cut": ["Paper Cut-out", "layers craft shadow collage", fx(`float l = luma(haze(uv, 0.012 * SIZE)), up = luma(haze(uv + vec2(-0.006, 0.009), 0.012 * SIZE));
	float s = floor(l * 6.0), t = floor(up * 6.0);
	vec3 p = haze(uv, 0.02);
	c = grade(p / (luma(p) + 0.05) * (s + 0.7) / 6.5, 1.25, 1.0, 0.05) * (0.95 + 0.08 * noise(q * 210.0));
	c *= t > s ? 0.68 : 1.0;`)],
		"emboss": ["Emboss", "relief metal stone carved", fx(`vec2 d = vec2(0.0025 / aspect(), 0.0025) * SIZE;
	c = vec3(0.52) + (luma(srcLod(uv + d, 1.0)) - luma(srcLod(uv - d, 1.0))) * 2.6;
	c = mix(c, c * hued(vec3(1.0, 0.93, 0.8)), 0.6);`)],
		"gold-relief": ["Gold Relief", "emboss metal luxury coin", fx(`vec2 d = vec2(0.003 / aspect(), 0.003) * SIZE;
	float h = (luma(srcLod(uv + d, 1.0)) - luma(srcLod(uv - d, 1.0))) * 2.4, l = luma(haze(uv, 0.006));
	float s = 0.35 + h + 0.35 * l + 0.12 * sin((q.x + q.y) * 9.0 + TIME * 2.0 + l * 9.0);
	c = mix(${color("#4a2a05")}, ${color("#ffd566")}, clamp(s, 0.0, 1.0)) + pow(max(0.0, s), 6.0) * 0.5;`)],
		"ascii": ["ASCII", "text letters code terminal", fx(`vec2 n = floor(vec2(aspect() / LETTER, 1.0) * 36.0 / SIZE), g = floor(uv * n), f = fract(uv * n);
	vec3 s = srcLod((g + 0.5) / n, lodOf(0.01));
	int k = int(clamp(luma(s) * 1.1, 0.0, 0.99) * 9.0);
	c = s * 0.16 + grade(s, 1.3, 1.1, 0.12) * letter(vec2(f.x * LETTER, f.y), 1, int[9](32, 46, 58, 45, 43, 42, 35, 37, 64)[k]);`)],
		"ascii-green": ["Terminal", "ascii text green code hacker", fx(`vec2 n = floor(vec2(aspect() / LETTER, 1.0) * 38.0 / SIZE), g = floor(uv * n), f = fract(uv * n);
	float l = luma(srcLod((g + 0.5) / n, lodOf(0.01)));
	int k = int(clamp(l * 1.15, 0.0, 0.99) * 9.0);
	c = ${color("#35ff6b")} * (0.03 + (0.35 + l) * letter(vec2(f.x * LETTER, f.y), 1, int[9](32, 46, 58, 45, 43, 42, 35, 37, 64)[k]));`)],
		"cross-stitch": ["Cross Stitch", "embroidery fabric thread craft", fx(`vec2 p = q * 46.0 / SIZE, id = floor(p), g = fract(p) - 0.5;
	float a = abs(g.x - g.y), b = abs(g.x + g.y), x = min(a, b);
	vec3 s = posterize(srcLod(unsq((id + 0.5) * SIZE / 46.0), lodOf(0.008)), 8.0);
	c = mix(vec3(0.9, 0.87, 0.8) * (0.85 + 0.15 * step(0.1, abs(g.x))), s * (1.12 - x * 1.9) * (a < b ? 1.0 : 0.85), smoothstep(0.26, 0.2, x));`)],
		"lego": ["Toy Bricks", "lego plastic studs blocks", fx(`vec2 p = q * 40.0 / SIZE, id = floor(p), g = fract(p) - 0.5;
	vec3 s = posterize(grade(srcLod(unsq((id + 0.5) * SIZE / 40.0), lodOf(0.014)), 1.35, 1.05, 0.0), 7.0);
	float d = length(g) - 0.3, l = dot(normalize(g + 1e-4), vec2(-0.6, 0.8));
	c = s * (0.94 + 0.3 * l * smoothstep(0.07, 0.0, abs(d)));
	c *= 1.0 - 0.35 * smoothstep(0.45, 0.5, max(abs(g.x), abs(g.y)));`)],
		"beads": ["Beads", "round pearls perler craft", fx(`vec2 p = q * 38.0 / SIZE, id = floor(p), g = fract(p) - 0.5;
	vec3 s = srcLod(unsq((id + 0.5) * SIZE / 38.0), lodOf(0.01));
	float r = length(g) / 0.48;
	c = grade(s, 1.3, 1.05, 0.0) * sqrt(max(0.0, 1.0 - r * r * 0.8)) * step(r, 1.0) + smoothstep(0.22, 0.0, length(g - vec2(-0.14, 0.17))) * 0.5;`)],
		"knitted": ["Knitted", "wool sweater yarn fabric", fx(`vec2 p = q * vec2(34.0, 30.0) / SIZE;
	float side = step(0.5, fract(p.x));
	p.y += abs(fract(p.x) - 0.5) * 1.3;
	vec2 id = floor(p), g = fract(p);
	vec3 s = srcLod(unsq((id + vec2(0.5, 0.2)) * SIZE / vec2(34.0, 30.0)), lodOf(0.012));
	float x = fract(p.x * 2.0) - 0.5;
	c = s * (1.15 - 1.5 * x * x - 0.9 * pow(abs(g.y - 0.5), 2.0)) * (0.88 + 0.2 * noise(p * vec2(9.0, 3.0))) * (0.92 + 0.08 * side);`)],
		"poster-paint": ["Screen Print", "stencil street art four colors", fx(`float l = luma(haze(uv, 0.005 * SIZE));
	c = l < 0.22 ? vec3(0.06, 0.1, 0.2) : l < 0.42 ? ${color("#d7263d")} : l < 0.64 ? ${color("#5fa8a8")} : vec3(0.98, 0.9, 0.7);
	c = l > 0.42 && l < 0.53 && fract(uv.y * 120.0) < 0.5 ? vec3(0.98, 0.9, 0.7) : c;`)],
		"graffiti": ["Spray Paint", "graffiti street wall drips", fx(`vec2 brick = vec2(uv.x * aspect() * 9.0 + 0.5 * mod(floor(uv.y * 18.0), 2.0), uv.y * 18.0), b = abs(fract(brick) - 0.5);
	vec3 p = posterize(grade(haze(uv + (hash(floor(q * 300.0)) - 0.5) * 0.006, 0.008), 1.9, 1.3, 0.04), 4.0);
	c = p * (0.82 + 0.22 * hash(floor(brick))) * (b.x > 0.47 || b.y > 0.44 ? 0.72 : 1.0);
	c *= 1.0 - 0.8 * smoothstep(0.2, 0.5, edge(uv, 0.005));`)],
		"low-poly": ["Low Poly", "triangles geometric facets 3d", fx(`vec3 s = shards(q * 18.0 / SIZE);
	vec2 at = (s.xy + vec2(hash(s.xy), hash(s.xy + 41.0))) * SIZE / 18.0, d = q - at;
	float side = floor((atan(d.y, d.x) / PI + 1.0) * 2.5);
	c = srcLod(unsq(at), lodOf(0.02)) * (0.88 + 0.24 * hash(s.xy + side));`)],
		"crumpled": ["Crumpled Paper", "wrinkle fold texture poster", fx(`vec3 a = shards(q * 3.2 + 4.0), b = shards(q * 6.5 + 9.0);
	float h = (hash(a.xy) - 0.5) * 0.28 + (hash(b.xy) - 0.5) * 0.14;
	c = grade(src(uv + (vec2(hash(a.xy + 2.0), hash(a.xy + 5.0)) - 0.5) * 0.008), 0.85, 0.92, 0.04) * (1.0 + h * AMT) + (smoothstep(0.03, 0.0, a.z) * 0.14 + smoothstep(0.025, 0.0, b.z) * 0.07) * AMT;`)],
		"canvas-texture": ["Canvas", "fabric weave painting texture", fx(`float w = sin(q.x * 620.0 / SIZE) * sin(q.y * 620.0 / SIZE) * 0.5 + (noise(q * vec2(40.0, 400.0)) + noise(q * vec2(400.0, 40.0)) - 1.0) * 0.5;
	c = mix(c, oil(uv, 0.008), 0.6) * (1.0 + w * 0.22 * AMT);`)],
	},
});
