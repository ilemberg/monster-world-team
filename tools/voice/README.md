# The voices

The game speaks with [Kokoro](https://github.com/hexgrad/kokoro), an open voice model (82M, Apache 2.0), through `onnxruntime-web`. Words become sounds with `phonemizer` (eSpeak NG).

- `model.py` makes `public/voice/model-0..3.bin` (the 8-bit model, one output added: how long every sound lasts) and `voices.bin` (the voices listed in `src/audio/speech/core.ts`, half size). Needs `pip install onnx numpy` and `kokoro-v1.0.int8.onnx` and `voices-v1.0.bin` from https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0:
  `python tools/voice/model.py kokoro-v1.0.int8.onnx voices-v1.0.bin public/voice`
  After a change of these files, count up `STORE` in `src/audio/speech/worker.ts`, or browsers keep the old ones.
- `sounds.py` makes `sounds.bin`: the sound of every letter ("sss", never "suh"), cut out of words the narrator says. In any line `/s/` plays it (`SOUND` in `src/audio/speech/text.ts`). Needs `model-full.onnx` (below), numpy and onnxruntime:
  `python tools/voice/sounds.py model-full.onnx voices-v1.0.bin public/voice/sounds.bin`
  After a change, count up `STORE` and `LINES` in `worker.ts` and run `pack.mjs` again.
- `pack.mjs` says all reading words, questions and book pages in advance with the full-size model (lines the packs hold already are kept, `--all` makes every line again: about an hour on 4 cores):
  `python tools/voice/model.py kokoro-v1.0.onnx voices-v1.0.bin model-full.onnx`, `npm i --no-save onnxruntime-node`, `node tools/voice/pack.mjs model-full.onnx /tmp/voice-pack` (needs ffmpeg).
