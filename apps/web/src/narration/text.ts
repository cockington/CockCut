/** Cuts text between sentences, or else between words, into readable pieces. */
export function splitForReading({
	text,
	maxLength,
}: {
	text: string;
	maxLength: number;
}): string[] {
	const pieces: string[] = [];
	let piece = "";
	const add = (part: string) => {
		if (piece && piece.length + 1 + part.length > maxLength) {
			pieces.push(piece);
			piece = "";
		}
		piece = piece ? `${piece} ${part}` : part;
	};
	for (const line of text.split(/\n+/)) {
		const sentences =
			line.trim().match(/[^.!?…。！？]+[.!?…。！？]*["'”»)]*/g) ?? [];
		for (const sentence of sentences.map((part) => part.trim())) {
			if (!sentence) continue;
			if (sentence.length <= maxLength) {
				add(sentence);
				continue;
			}
			for (const word of sentence.split(/\s+/)) {
				// Some languages don't put spaces between words.
				for (let at = 0; at < word.length; at += maxLength) {
					add(word.slice(at, at + maxLength));
				}
			}
		}
		if (piece) {
			pieces.push(piece);
			piece = "";
		}
	}
	return pieces;
}

/** Puts spoken pieces after each other with a breath between, trimmed. */
export function joinSpeech({
	pieces,
	sampleRate,
	pause = 0.28,
}: {
	pieces: Float32Array[];
	sampleRate: number;
	pause?: number;
}): Float32Array {
	const trimmed = pieces.map((piece) => trimSilence({ piece, sampleRate }));
	const gap = Math.round(pause * sampleRate);
	const length = trimmed.reduce((sum, piece) => sum + piece.length + gap, 0);
	const joined = new Float32Array(Math.max(1, length));
	let at = 0;
	for (const piece of trimmed) {
		joined.set(piece, at);
		at += piece.length + gap;
	}
	return joined;
}

export function trimSilence({
	piece,
	sampleRate,
	limit = 0.006,
}: {
	piece: Float32Array;
	sampleRate: number;
	limit?: number;
}): Float32Array {
	let start = 0;
	let end = piece.length;
	while (start < end && Math.abs(piece[start]) < limit) start++;
	while (end > start && Math.abs(piece[end - 1]) < limit) end--;
	const room = Math.round(0.06 * sampleRate);
	return piece.slice(
		Math.max(0, start - room),
		Math.min(piece.length, end + room),
	);
}
