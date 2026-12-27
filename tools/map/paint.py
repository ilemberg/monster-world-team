# Paints the map (public/map.webp and public/map-small.webp) from the picture of the real land that
# bake.mjs took from above (c_*.bin, twice the map's size) and the heights from heights.ts (h.f32 = the
# ground, w.f32 = the water's surface, -999 where there is none). Use: python3 paint.py <folder>
import glob, os, re, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

D = sys.argv[1]; W, H, F = 1900, 1069, 2
XS = [(-2080, 0), (-1400, 180), (-262, 545), (262, 1135), (520, 1335), (1920, 1900)]; ZS = [(-1000, 0), (-262, 168), (262, 596), (560, 714), (1644, 1069)]
def px(v): return float(np.interp(v, *zip(*XS))) * F
def pz(v): return float(np.interp(v, *zip(*ZS))) * F
def up(a): return np.asarray(Image.fromarray(a.astype(np.float32)).resize((W * F, H * F), Image.BICUBIC))
def blur(im, r): return im.filter(ImageFilter.GaussianBlur(r))
def soft(mask, r): return np.asarray(blur(Image.fromarray((mask * 255).astype(np.uint8)), r), np.float32)[..., None] / 255
def hexa(c): return np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)], np.float32)

pic = np.zeros((H * F, W * F, 3), np.uint8)
for f in glob.glob(f'{D}/c_*.bin'):
    i, j, cw, ch = map(int, re.findall(r'\d+', os.path.basename(f))); pic[ZS[j][1] * F:ZS[j][1] * F + ch, XS[i][1] * F:XS[i][1] * F + cw] = np.fromfile(f, np.uint8).reshape(ch, cw, 4)[::-1, :, :3]
raw = Image.fromarray(pic)
h = np.fromfile(f'{D}/h.f32', np.float32).reshape(H, W); w = np.fromfile(f'{D}/w.f32', np.float32).reshape(H, W)

# quiet ground (grass, sand) is smoothed, so that only real things stand out
a = np.asarray(raw, np.float32); far = np.asarray(blur(raw, 14), np.float32); diff = np.asarray(blur(Image.fromarray(np.abs(a - far).max(2).clip(0, 255).astype(np.uint8)), 1.5), np.float32)
k = np.clip((diff - 16) / 22, 0, 1)[..., None]; a = far * (1 - k) + a * k
# the empty meadows all round: one soft green with lighter and darker patches
gx_, gz_ = np.meshgrid(np.arange(W * F), np.arange(H * F)); wild = (gx_ > px(-1400)) & (gx_ < px(-228)) & (gz_ < pz(900)); land = (h > -1) & (np.abs(h) < 1.5); green = (far[..., 1] > far[..., 0] + 14) & (far[..., 1] > far[..., 2] + 40)
flat = np.asarray(blur(Image.fromarray(((up(land) > 0.5) & green & ~wild).astype(np.uint8) * 255), 5), np.float32)[..., None] / 255 * (1 - k)
patch = np.asarray(Image.fromarray(np.random.default_rng(7).normal(128, 40, (24, 42)).clip(0, 255).astype(np.uint8)).resize((W * F, H * F), Image.BICUBIC), np.float32)[..., None] / 255 - 0.5
a = a * (1 - flat) + (np.array([118, 200, 88], np.float32) + patch * np.array([26, 22, 20], np.float32)) * flat
# the edges where one kind of ground stops in a straight line get soft
wide = np.asarray(blur(raw.filter(ImageFilter.MedianFilter(9)).resize((W // 2, H // 2)), 9).resize((W * F, H * F), Image.BICUBIC), np.float32)
seam = np.zeros((H * F, W * F), np.float32); y9 = int(pz(900)); x4 = int(px(-1400)); xb = int(px(-228))
seam[:y9 + 30, x4 - 26:x4 + 26] = 1; seam[y9 - 26:y9 + 26, x4 - 26:xb] = 1; seam[:int(pz(-240)), xb - 20:xb + 20] = 1; seam[int(pz(240)):, xb - 20:xb + 20] = 1; s = soft(seam, 16); a = a * (1 - s) + wide * s
# brighter and more colourful, dark rock too
a = 255 * (np.clip(a, 0, 255) / 255) ** 0.86; g = a.mean(2, keepdims=True); a = g + (a - g) * 1.16

# light from the north-west on every slope
top = np.asarray(Image.fromarray(np.where(w > -900, np.maximum(h, w - 6), h).astype(np.float32)).resize((W * F, H * F), Image.BICUBIC))
gy, gx = np.gradient(top); lit = np.clip(-(gx * 0.7 + gy * 0.7) * 0.22, -0.28, 0.24)[..., None]
a = np.where(lit < 0, a * (1 + lit), a + (255 - a) * lit)

# the water by how deep it is, with a bright line along the shore
dep = np.where(w > -900, w - h, -1); d = up(dep)
sea = up((h < -0.5) & (w < -0.5) & (w > -900)) > 0.5; still = (up(w > -900) > 0.5) & ~sea
stops = [(0, '#c9f4e4'), (1.2, '#8fe6e4'), (4, '#56cdea'), (9, '#38aee2'), (15, '#2590d2'), (20, '#1f7cc4')]
col = np.stack([np.interp(np.clip(d, 0, 20), [q for q, _ in stops], [hexa(c)[i] for _, c in stops]) for i in range(3)], 2)
alpha = np.clip(0.45 + d * 0.22, 0, 0.94)[..., None] * soft(d > 0.05, 1.5) * (up(w > -900) > 0.4)[..., None]
swell = up(np.random.default_rng(4).normal(0, 1, (H, W)).astype(np.float32)); swell = np.asarray(blur(Image.fromarray(((swell * 40) + 128).clip(0, 255).astype(np.uint8)), 7), np.float32) - 128
col += swell[..., None] * 1.1
near = (np.abs(gz_ - pz(480)) < pz(566) - pz(480) + 24) & (gx_ > px(-130)) & (gx_ < px(300)); keep = np.where(near, np.clip((diff - 26) / 14, 0, 1), 0)[..., None]; keep[(gx_ > px(317)) & (gx_ < px(323)) & (gz_ > pz(402)) & (gz_ < pz(475))] = 1; alpha = alpha * (1 - keep)  # piers and boats stay on top (the sea creature pier is as light as the sand, so its place is given)
a = a * (1 - alpha) + col * alpha
m = (still & (d > 0.04))[..., None]; a = np.where(m, a * 0.12 + hexa('#58c4f4') * 0.88, a)
foam = soft((d > 0.05) & (d < 0.7) & sea, 1.6); a = a + (255 - a) * foam * 0.6 * (1 - keep)
# the river through the town and down to the sea (its bed is black in the picture)
r = np.asarray(raw).max(2) < 26; path = Image.new('L', (W * F, H * F), 0); pd = ImageDraw.Draw(path); RIVER = [(130, -262), (100, -190), (74, -120), (64, -60), (62, 0), (66, 60), (84, 120), (120, 180), (180, 240), (250, 300), (380, 392)]
pd.line([(px(x), pz(z)) for x, z in RIVER], fill=255, width=130, joint='curve'); r &= np.asarray(path) > 0; r = soft(r, 1.2); a = a * (1 - r) + hexa('#58c4f4') * r

im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)); dr = ImageDraw.Draw(im, 'RGBA')
# the town stays simple: streets, bright blocks, the plaza and the park, so a child can read it
x0, x1, z0, z1 = px(-230), px(230), pz(-230), pz(230); sh = Image.new('L', im.size, 0); ImageDraw.Draw(sh).rounded_rectangle([x0 + 10, z0 + 14, x1 + 10, z1 + 14], 52, fill=120)
im.paste((20, 40, 40), mask=blur(sh, 10)); dr = ImageDraw.Draw(im, 'RGBA'); dr.rounded_rectangle([x0, z0, x1, z1], 52, fill='#6d7390')
cols = ['#ffb3c7', '#ffd98a', '#a5d8ff', '#c9b6ff', '#a8e6cf', '#ffc09f']; B, N = 44, 5
for i in range(-N, N + 1):  # the middle line of each street
    for v in range(-220, 220, 11):
        dr.line([px(i * B), pz(v), px(i * B), pz(v + 5)], fill=(255, 255, 255, 90), width=3); dr.line([px(v), pz(i * B), px(v + 5), pz(i * B)], fill=(255, 255, 255, 90), width=3)
def block(b, c, r=16):
    dr.rounded_rectangle([b[0] + 3, b[1] + 6, b[2] + 3, b[3] + 6], r, fill=(30, 36, 70, 90)); dr.rounded_rectangle(b, r, fill=c)
    dr.rounded_rectangle([b[0] + 9, b[1] + 8, b[2] - 9, b[3] - 12], r - 5, fill=(255, 255, 255, 60))
for i in range(-N, N):
    for j in range(-N, N):
        b = [px(i * B + 5), pz(j * B + 5), px(i * B + B - 5), pz(j * B + B - 5)]; plaza = i in (0, -1) and j in (0, -1); park = i in (0, -1) and j == 2
        block(b, '#7fd06a' if park else '#efe7d6' if plaza else cols[(i * 7 + j * 3 + 70) % 6])
        if park:
            for q in range(9): x, z = b[0] + 14 + (q * 37) % (b[2] - b[0] - 28), b[1] + 16 + (q % 3) * (b[3] - b[1] - 32) / 2; dr.ellipse([x - 9, z - 7, x + 9, z + 11], fill=(20, 80, 40, 90)); dr.ellipse([x - 9, z - 11, x + 9, z + 7], fill='#3fae4a')
dr.ellipse([px(-22), pz(-24), px(22), pz(24)], fill='#efe7d6')
line = [(px(x), pz(z)) for x, z in RIVER if abs(z) <= 262]; clip = Image.new('L', im.size, 0); cd = ImageDraw.Draw(clip); cd.line(line, fill=255, width=52, joint='curve'); box = Image.new('L', im.size, 0); ImageDraw.Draw(box).rounded_rectangle([x0, z0, x1, z1], 52, fill=255)
bank = Image.fromarray(np.minimum(np.asarray(clip), np.asarray(box))); im.paste('#e9f7ff', mask=bank); clip = Image.new('L', im.size, 0); ImageDraw.Draw(clip).line(line, fill=255, width=42, joint='curve'); im.paste('#58c4f4', mask=Image.fromarray(np.minimum(np.asarray(clip), np.asarray(box))))
dr = ImageDraw.Draw(im, 'RGBA'); rz, rx = [z for _, z in RIVER], [x for x, _ in RIVER]
for j in range(-N, N + 1):  # bridges
    x = float(np.interp(j * B, rz, rx)); dr.rectangle([px(x) - 34, pz(j * B - 4.4), px(x) + 34, pz(j * B + 4.4)], fill='#6d7390'); [dr.line([px(x) - 34, pz(j * B + s * 4.6), px(x) + 34, pz(j * B + s * 4.6)], fill='#efe7d6', width=4) for s in (-1, 1)]
im.save(f'{D}/map.png'); im.save(sys.argv[2] + '/map.webp', quality=80, method=6); im.resize((W, H), Image.LANCZOS).save(sys.argv[2] + '/map-small.webp', quality=78, method=6)
