import {
	type AiConnection,
	AiError,
	requestAiFile,
	runInParallel,
} from "./client";

const PARALLEL_REQUESTS = 3;

/** Has a service read pieces of text, as sound files in the same order. */
export function narrateWithAi({
	connection,
	pieces,
	voice,
	signal,
}: {
	connection: AiConnection;
	pieces: string[];
	voice: string;
	signal?: AbortSignal;
}): Promise<Blob[]> {
	return runInParallel({
		items: pieces,
		limit: PARALLEL_REQUESTS,
		run: async ({ item }) => {
			const file = await requestAiFile({
				server: connection,
				path: "/audio/speech",
				body: {
					model: connection.model,
					input: item,
					voice,
					response_format: "wav",
				},
				signal,
			});
			if (file.size === 0) {
				throw new AiError({ message: `${connection.name} sent no sound.` });
			}
			return file;
		},
	});
}
