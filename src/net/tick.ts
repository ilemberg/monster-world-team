// The clock of net/awake.ts: a beat every so many ms, 0 = quiet.
let id: ReturnType<typeof setInterval> | undefined;
onmessage = (e: MessageEvent<number>) => { clearInterval(id); if (e.data) id = setInterval(() => (postMessage as (m: number) => void)(0), e.data); };
export {};
