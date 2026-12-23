// Who the giants are and how they look.
import type { GiantLook } from './folk';
export const LOOKS: Record<'gramma' | 'bob' | 'moe' | 'skyla' | 'tiny' | 'bean', GiantLook> = {
  gramma: { skin: 0xf2b48c, shirt: 0xa77ad8, shirt2: 0xf6e6ff, pattern: 'dots', pants: 0x8a5cc0, shoe: 0x7a4632, hair: 0xd9d4e2, eye: 0x4f8fd0, size: 0.98, fat: 1.12, do: 'bun', dress: true, apron: 0xfff4e2, glasses: true, tool: 'pin' },
  bob: { skin: 0xe9a06f, shirt: 0xe2483f, shirt2: 0xffd9c2, pattern: 'check', pants: 0x3f6fc4, shoe: 0x6a4028, hair: 0xe87a2c, eye: 0x3f8f4a, size: 1.1, fat: 1.2, do: 'cap', bib: true, beard: 0xe87a2c },
  moe: { skin: 0xd9b48f, shirt: 0x5f9a4a, shirt2: 0xa8cf6a, pattern: 'zig', pants: 0x8a6a48, shoe: 0x5a4030, hair: 0x6fae4a, eye: 0x7a5a2f, size: 1.55, fat: 1.28, do: 'moss', beard: 0xe9efd9 },
  skyla: { skin: 0xc98a62, shirt: 0x5fb4f2, shirt2: 0xf4fbff, pattern: 'zig', pants: 0x3f8fd8, shoe: 0xf2f6ff, hair: 0xb8cde2, eye: 0x7a4fc0, size: 1.16, fat: 0.94, do: 'star', dress: true },
  tiny: { skin: 0xf7c29c, shirt: 0xffd23f, shirt2: 0xffffff, pattern: 'stripe', pants: 0xff6fa8, shoe: 0x4fc0e8, hair: 0x8a4a26, eye: 0x3f9a5a, size: 0.96, fat: 0.95, do: 'tails', bib: true, shorts: true, freckles: true, kid: true },
  bean: { skin: 0x9a6242, shirt: 0x2fbfa8, shirt2: 0xf4fff8, pattern: 'stripe', pants: 0xff8f3a, shoe: 0xe0483f, hair: 0x2a1c22, eye: 0x6a4a2a, size: 0.86, fat: 1.04, do: 'tuft', shorts: true, kid: true },
};
