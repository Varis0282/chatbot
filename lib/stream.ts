export type StreamOptions = {
  delayMs?: number;
  chunkSize?: number;
};

export async function* mockStream(text: string, opts: StreamOptions = {}) {
  const delayMs = opts.delayMs ?? 25;
  const chunkSize = opts.chunkSize ?? 3;
  let i = 0;
  while (i < text.length) {
    const chunk = text.slice(i, i + chunkSize);
    yield chunk;
    i += chunkSize;
    // eslint-disable-next-line no-await-in-loop
    await new Promise((r) => setTimeout(r, delayMs));
  }
}


