/** Writes 16-bit sound with one or two channels. */
export function encodeWavFile({
	channels,
	sampleRate,
	name,
}: {
	channels: Float32Array[];
	sampleRate: number;
	name: string;
}): File {
	const frames = channels[0].length;
	const frameBytes = channels.length * 2;
	const view = new DataView(new ArrayBuffer(44 + frames * frameBytes));
	const write = (at: number, text: string) => {
		for (let i = 0; i < text.length; i++) {
			view.setUint8(at + i, text.charCodeAt(i));
		}
	};
	write(0, "RIFF");
	view.setUint32(4, 36 + frames * frameBytes, true);
	write(8, "WAVEfmt ");
	view.setUint32(16, 16, true);
	view.setUint16(20, 1, true);
	view.setUint16(22, channels.length, true);
	view.setUint32(24, sampleRate, true);
	view.setUint32(28, sampleRate * frameBytes, true);
	view.setUint16(32, frameBytes, true);
	view.setUint16(34, 16, true);
	write(36, "data");
	view.setUint32(40, frames * frameBytes, true);
	let at = 44;
	for (let i = 0; i < frames; i++) {
		for (const data of channels) {
			const sample = Math.max(-1, Math.min(1, data[i]));
			view.setInt16(at, Math.round(sample * 0x7fff), true);
			at += 2;
		}
	}
	return new File([view.buffer], name, { type: "audio/wav" });
}
