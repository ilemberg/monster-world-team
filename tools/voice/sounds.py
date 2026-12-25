# Makes public/voice/sounds.bin: every letter's own sound ("sss", never "suh"), cut out of words that the
# narrator says. Long sounds (s, m, f ...) are the steady middle of the sound in a real word, made longer;
# short ones (t, p, k ...) end before the vowel begins; b, d, g, j, w, y keep the tiny bit of voice they need.
# Needs numpy, onnxruntime and model-full.onnx (README.md). Usage: python sounds.py model-full.onnx voices-v1.0.bin ../../public/voice/sounds.bin
import json, re, struct, sys
import numpy as np, onnxruntime as ort

model, voices, out = sys.argv[1:4]
RATE = 24000
text = open(__file__.rsplit('/', 1)[0] + '/../../src/audio/speech/text.ts' if '/' in __file__ else '../../src/audio/speech/text.ts').read()
NUM = {a or b: int(n) for a, b, n in re.findall(r"(?:'(.)'|(\w)): (\d+)", re.search(r'const NUM[^=]*= \{(.*?)\};', text).group(1))}
voice = np.load(voices)['af_heart'].reshape(510, 256)
run = ort.InferenceSession(model)
rng = np.random.default_rng(3)
LEAD = 'jˈɛs. '  # alone, a short word comes out unclear

def word(ph, speed):
    """the sound of a word, and where each of its signs starts"""
    ids = [0] + [NUM[c] for c in LEAD + ph] + [0]
    names = [o.name for o in run.get_outputs()]
    r = dict(zip(names, run.run(None, {'tokens': np.array([ids], np.int64), 'style': voice[[len(LEAD + ph)]].astype(np.float32), 'speed': np.array([speed], np.float32)})))
    d = np.ravel(r.pop('durations')); at = (np.concatenate([[0], np.cumsum(d)]) * 600).astype(int)
    return np.ravel(next(iter(r.values()))).astype(float), at[len(LEAD) + 1:]

def cut(ph, k, a, b):
    """seconds a..b, counted from the start of sign k (what is heard runs about 0.1 s ahead of it)"""
    y, at = word(ph, 0.7); return y[at[k] + int(a * RATE):at[k] + int(b * RATE)]

def grow(x, secs, W=960):
    """longer without a beat in it: pieces from random places, each laid where it fits best"""
    H = W // 2; n = int(secs * RATE); w = np.hanning(W + 1)[:W]; y = np.zeros(n + W); sum_ = np.zeros(n + W); hi = len(x) - W; p = 0
    for i in range(0, n, H):
        if i:
            want = x[p + H:p + 2 * H]; c = rng.integers(0, hi + 1)
            p = max(range(max(0, c - 400), min(hi, c + 400) + 1, 2), key=lambda q: float(x[q:q + len(want)] @ want / np.sqrt((x[q:q + len(want)] @ x[q:q + len(want)]) * (want @ want) + 1e-9)))
        y[i:i + W] += x[p:p + W] * w; sum_[i:i + W] += w
    return (y / np.maximum(sum_, 1e-3))[:n]

def soft(y, up, down):
    y = y.copy(); u, d = int(up * RATE), int(down * RATE)
    if u: y[:u] *= np.sin(np.linspace(0, np.pi / 2, u)) ** 2
    if d: y[-d:] *= np.cos(np.linspace(0, np.pi / 2, d)) ** 2
    return y

def sink(y, by=0.06):
    """the pitch sinks a little, as a voice does"""
    n = len(y); p = np.cumsum(1 + by / 2 - by * np.linspace(0, 1, n)); return np.interp(p / p[-1] * (n - 1), np.arange(n), y)

level = lambda y, n: np.sqrt(np.convolve(y * y, np.ones(n) / n, 'same'))
def loud(y, to):
    e = level(y, 480) ** 2; return y * min(to / np.sqrt(e[e > e.max() * 0.1].mean()), 0.9 / np.abs(y).max())

S = {}
# sound, word, which sign, from, to, how long, how loud
for c, ph, k, a, b, secs, lv in [('s', 'sˈi.', 0, -.13, -.02, .62, .07), ('f', 'fˈʌn.', 0, -.085, -.015, .55, .055), ('sh', 'ʃˈi.', 0, -.12, -.02, .6, .08), ('th', 'θˈɪn.', 0, -.115, -.015, .55, .05),
                                 ('z', 'ðə zˈu.', 3, -.12, -.02, .6, .08), ('v', 'ɹˈɪvəɹ.', 3, -.075, -.01, .55, .09), ('m', 'hˈʌm.', 3, -.11, 0, .6, .12), ('n', 'fˈʌn.', 3, -.105, -.005, .6, .12), ('l', 'lˈi.', 0, -.085, -.015, .55, .12)]:
    y = grow(cut(ph, k, a, b), secs); S[c] = loud(soft(sink(y) if c in 'zvmnl' else y, .04, .13), lv)
for c, ph, a, b, end, lv in [('t', 'tˈʌ.', -.03, .075, .03, .09), ('p', 'pˈʌ.', -.03, .06, .03, .08), ('k', 'kˈʌ.', -.12, .02, .03, .09), ('ch', 'ʧˈʌ.', -.12, .01, .03, .09), ('h', 'hˈʌ.', -.14, 0, .05, .06), ('b', 'bˈʌ.', -.1, .07, .05, .11),
                             ('d', 'dˈʌ.', -.12, .05, .05, .11), ('g', 'ɡˈʌ.', -.12, .05, .05, .11), ('j', 'ʤˈʌ.', -.14, .04, .05, .11), ('w', 'wˈʌ.', -.13, .03, .05, .11), ('y', 'jˈʌ.', -.14, .03, .05, .11), ('qu', 'kwˈʌ.', -.11, .10, .05, .11)]:
    S[c] = loud(soft(cut(ph, 0, a, b), .004, end), lv)
S['x'] = loud(soft(cut('fˈɑks.', 3, -.03, .32), .004, .06), .09)
for c, ph in [('r', 'ɹˈɜɹ.'), ('a', 'ˈæ.'), ('e', 'ˈɛ.'), ('i', 'ˈɪ.'), ('o', 'ˈɑ.'), ('u', 'ˈʌ.'), ('ar', 'ˈɑɹ.'), ('ee', 'ˈi.'), ('oo', 'ˈu.'), ('ai', 'ˈA.'), ('oa', 'ˈO.')]:
    y, at = word(ph, 0.85); y = y[at[0] - 2400:at[len(ph) - 1] + 4000]; on = np.where(level(y, 480) > level(y, 480).max() * .04)[0]; S[c] = loud(soft(y[max(0, on[0] - 200):on[-1] + 200], .004, .04), .12)
for c, y in S.items():  # nothing in front, so that it comes at once
    e = level(y, 240); S[c] = soft(y[max(0, np.where(e > e.max() * .05)[0][0] - 120):], .004, 0)

# a list of [name, samples], then the sound in whole numbers
head = json.dumps([[c, len(y)] for c, y in S.items()], separators=(',', ':')).encode(); head += b' ' * (len(head) % 2)
open(out, 'wb').write(struct.pack('<I', len(head)) + head + b''.join((y * 32767).astype('<i2').tobytes() for y in S.values()))
print(', '.join(f'{c} {len(y) / RATE:.2f}' for c, y in S.items()))
