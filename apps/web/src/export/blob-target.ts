import { StreamTarget, type StreamTargetChunk } from "mediabunny";

/**
 * Collects a file piece by piece. Unlike one big buffer, the browser can move
 * the pieces to disk, so long 4K videos don't run out of memory.
 */
export class BlobCollector {
	private parts: Blob[] = [];
	private size = 0;

	write({
		data,
		position,
	}: {
		data: Uint8Array<ArrayBuffer>;
		position: number;
	}): void {
		const piece = new Blob([data]);
		if (position > this.size) {
			this.parts.push(new Blob([new Uint8Array(position - this.size)]));
			this.size = position;
		}
		if (position === this.size) {
			this.parts.push(piece);
			this.size += data.byteLength;
			return;
		}
		// Sizes and indexes that are only known at the end.
		const whole = new Blob(this.parts);
		const end = position + data.byteLength;
		this.parts = [whole.slice(0, position), piece, whole.slice(end)];
		this.size = Math.max(this.size, end);
	}

	toBlob({ type }: { type: string }): Blob {
		return new Blob(this.parts, { type });
	}
}

export function createBlobTarget(): {
	target: StreamTarget;
	collector: BlobCollector;
} {
	const collector = new BlobCollector();
	const target = new StreamTarget(
		new WritableStream<StreamTargetChunk>({
			write: ({ data, position }) => {
				collector.write({ data: new Uint8Array(data), position });
			},
		}),
		{ chunked: true, chunkSize: 8 * 1024 * 1024 },
	);
	return { target, collector };
}
