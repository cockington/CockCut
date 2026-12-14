export interface AiConnection {
	/** The service's name, for messages. */
	name: string;
	baseUrl: string;
	key: string;
	model: string;
}

export type AiServer = Pick<AiConnection, "name" | "baseUrl" | "key">;

export class AiError extends Error {
	readonly status: number | null;

	constructor({ message, status }: { message: string; status?: number }) {
		super(message);
		this.name = "AiError";
		this.status = status ?? null;
	}
}

const MAX_TRIES = 4;
const MAX_WAIT_MS = 30_000;

export function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isAbort(error: unknown): boolean {
	return error instanceof DOMException && error.name === "AbortError";
}

function wait({
	ms,
	signal,
}: {
	ms: number;
	signal?: AbortSignal;
}): Promise<void> {
	return new Promise((resolve, reject) => {
		const abort = () => {
			clearTimeout(timer);
			reject(new DOMException("Cancelled", "AbortError"));
		};
		const timer = setTimeout(() => {
			signal?.removeEventListener("abort", abort);
			resolve();
		}, ms);
		if (signal?.aborted) abort();
		else signal?.addEventListener("abort", abort, { once: true });
	});
}

async function readFailure({ response }: { response: Response }): Promise<{
	detail: string;
	code: string;
}> {
	const text = await response.text().catch(() => "");
	try {
		const body: unknown = JSON.parse(text);
		const error = isRecord(body) ? (body.error ?? body.detail ?? body) : body;
		if (typeof error === "string") return { detail: error, code: "" };
		if (isRecord(error)) {
			return {
				detail: typeof error.message === "string" ? error.message : "",
				code: typeof error.code === "string" ? error.code : "",
			};
		}
	} catch {
		// Not JSON: an error page from something in between.
	}
	return { detail: "", code: "" };
}

function describeFailure({
	server,
	status,
	detail,
}: {
	server: AiServer;
	status: number;
	detail: string;
}): string {
	const reason = detail ? ` It said: ${detail.slice(0, 300)}` : "";
	if (status === 401)
		return `${server.name} didn't accept the key. Check it in Settings > AI.`;
	if (status === 403) return `${server.name} refused the request.${reason}`;
	if (status === 404)
		return `${server.name} doesn't have that model or feature.${reason}`;
	if (status === 402 || status === 429)
		return `${server.name} is over its limit or out of credit.${reason}`;
	if (status === 413) return `The file is too big for ${server.name}.`;
	return `${server.name} couldn't do it (error ${status}).${reason}`;
}

interface AiRequest {
	server: AiServer;
	path: string;
	/** Form data or something to send as JSON. Without it this is a GET. */
	body?: FormData | Record<string, unknown>;
	signal?: AbortSignal;
}

/** Calls the service and returns its JSON, waiting and retrying when it's busy. */
export function requestAi(request: AiRequest): Promise<unknown> {
	return sendRequest({ ...request, read: (response) => response.json() });
}

/** The same, for answers that are a file. */
export function requestAiFile(request: AiRequest): Promise<Blob> {
	return sendRequest({
		...request,
		read: async (response) => {
			const type = response.headers.get("content-type") ?? "";
			if (/json|html/.test(type)) throw new Error(`Not a file: ${type}`);
			return response.blob();
		},
	});
}

async function sendRequest<Answer>({
	server,
	path,
	body,
	signal,
	read,
}: AiRequest & {
	read: (response: Response) => Promise<Answer>;
}): Promise<Answer> {
	const headers: Record<string, string> = {};
	if (server.key) headers.Authorization = `Bearer ${server.key}`;
	if (body && !(body instanceof FormData))
		headers["Content-Type"] = "application/json";

	for (let attempt = 1; ; attempt++) {
		let response: Response;
		try {
			response = await fetch(`${server.baseUrl}${path}`, {
				method: body ? "POST" : "GET",
				headers,
				body: body instanceof FormData || !body ? body : JSON.stringify(body),
				signal,
				credentials: "omit",
				referrerPolicy: "no-referrer",
			});
		} catch (error) {
			if (isAbort(error)) throw error;
			throw new AiError({
				message: `Couldn't reach ${server.name}. Check your connection and the address. Your own server also has to allow requests from this website (CORS).`,
			});
		}

		if (response.ok) {
			try {
				return await read(response);
			} catch (error) {
				if (isAbort(error)) throw error;
				throw new AiError({
					message: `${server.name} sent something that isn't an AI answer. Check the address in Settings > AI.`,
				});
			}
		}

		const { detail, code } = await readFailure({ response });
		const isBusy =
			(response.status === 429 && code !== "insufficient_quota") ||
			response.status === 502 ||
			response.status === 503;
		const retryAfter = Number(response.headers.get("retry-after"));
		const delay = retryAfter > 0 ? retryAfter * 1000 : 1000 * 2 ** attempt;
		if (!isBusy || attempt >= MAX_TRIES || delay > MAX_WAIT_MS) {
			throw new AiError({
				message: describeFailure({ server, status: response.status, detail }),
				status: response.status,
			});
		}
		await wait({ ms: delay, signal });
	}
}

/** Runs jobs a few at a time, keeping their order. The first failure stops it. */
export async function runInParallel<Item, Result>({
	items,
	limit,
	run,
}: {
	items: Item[];
	limit: number;
	run: (args: { item: Item; index: number }) => Promise<Result>;
}): Promise<Result[]> {
	const results: Result[] = new Array(items.length);
	let next = 0;
	let hasFailed = false;
	const work = async () => {
		while (next < items.length && !hasFailed) {
			const index = next++;
			try {
				results[index] = await run({ item: items[index], index });
			} catch (error) {
				hasFailed = true;
				throw error;
			}
		}
	};
	await Promise.all(
		Array.from({ length: Math.min(limit, items.length) }, work),
	);
	return results;
}

/** Checks the address and key, and lists the models if the service says. */
export async function checkServer({
	server,
	path,
}: {
	server: AiServer;
	path: string;
}): Promise<string[]> {
	const answer = await requestAi({ server, path });
	const list =
		path === "/models"
			? answer
			: await requestAi({ server, path: "/models" }).catch(() => null);
	const data = isRecord(list) && Array.isArray(list.data) ? list.data : [];
	return data
		.flatMap((model: unknown) =>
			isRecord(model) && typeof model.id === "string" ? [model.id] : [],
		)
		.sort();
}
