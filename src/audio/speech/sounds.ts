/** The sound of a letter inside a line: "/s/... sun starts with /s/." (which clip it is: SOUND in text.ts) */
export const CLIP = /\/([a-z]{1,2})\//g;
/** for a voice that has no clips (Chrome's own): the letter's name instead; on the screen a small speaker, which gives nothing away */
export const plainSounds = (s: string, as = '$1') => s.replace(CLIP, as);
/** a letter's sound as grown-ups write it, for the screen: "sss" */
export const written = (c: string) => ('sfzvmnlr'.includes(c) ? c.repeat(3) : c === 'q' ? 'qu' : c === 'x' ? 'ks' : c);
