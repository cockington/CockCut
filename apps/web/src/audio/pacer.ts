/** In milliseconds, so the app keeps responding meanwhile. */
const MAX_WORK = 10;

/** Unlike a timer, this isn't slowed down while the page is in the background. */
function takeBreak(): Promise<void> {
	return new Promise((resolve) => {
		const { port1, port2 } = new MessageChannel();
		port1.onmessage = () => {
			port1.close();
			resolve();
		};
		port2.postMessage(null);
	});
}

/** Lets long work breathe, and stops it when it isn't needed anymore. */
export class Pacer {
	private workStart = performance.now();

	constructor(private readonly signal?: AbortSignal) {}

	isDue(): boolean {
		return performance.now() - this.workStart > MAX_WORK;
	}

	async rest(): Promise<void> {
		await takeBreak();
		this.signal?.throwIfAborted();
		this.workStart = performance.now();
	}
}
