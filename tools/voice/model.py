# Makes public/voice/model-0..3.bin and voices.bin from the open Kokoro voice model (Apache 2.0).
# See README.md. Usage: python model.py kokoro-v1.0.int8.onnx voices-v1.0.bin ../../public/voice
import re, sys
import numpy as np, onnx
from onnx import TensorProto, helper

src, voices, out = sys.argv[1:4]
m = onnx.load(src)
clip = next(n for n in m.graph.node if n.name == '/encoder/Clip')  # how long every sound lasts: lights up the words in books
m.graph.node.append(helper.make_node('Identity', [clip.output[0]], ['durations'], name='durations_out'))
m.graph.output.append(helper.make_tensor_value_info('durations', TensorProto.FLOAT, None))
b = m.SerializeToString()
if out.endswith('.onnx'):
    open(out, 'wb').write(b)
    sys.exit()
part = -(-len(b) // 4)
for i in range(4):
    open(f'{out}/model-{i}.bin', 'wb').write(b[i * part:(i + 1) * part])
names = re.findall(r"'(\w+)'", re.search(r'VOICES = \[(.*?)\]', open(__file__.rsplit('/', 1)[0] + '/../../src/audio/speech/core.ts').read()).group(1))
v = np.load(voices)
np.concatenate([v[n].reshape(510, 256) for n in names]).astype('<f2').tofile(f'{out}/voices.bin')
print(len(b), names)
