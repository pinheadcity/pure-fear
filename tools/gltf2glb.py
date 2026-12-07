"""Pack a .gltf (with separate .bin and texture files, as Poly Haven ships them) into one small .glb.
PNG textures become JPEG (max 1024 px) unless they have transparency; geometry is kept.
Usage: python -I tools/gltf2glb.py in.gltf out.glb"""
import json, struct, sys, os, subprocess, tempfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shrink_glb import PS


def main(src, dst, maxpx=1024, q=88):
    base = os.path.dirname(os.path.abspath(src))
    j = json.load(open(src, encoding='utf-8'))
    tmp = tempfile.mkdtemp(); ps1 = os.path.join(tmp, 'jpg.ps1'); open(ps1, 'w').write(PS)
    bufs = [open(os.path.join(base, b['uri']), 'rb').read() for b in j['buffers']]
    out = bytearray(); views = []
    def push(chunk):
        while len(out) % 4: out.append(0)
        off = len(out); out.extend(chunk); return off
    for v in j.get('bufferViews', []):
        b = bufs[v['buffer']]; o = v.get('byteOffset', 0)
        v['byteOffset'] = push(b[o:o + v['byteLength']]); v['buffer'] = 0
    alpha = set()  # images used as base colour of a blended / masked material keep PNG
    for m in j.get('materials', []):
        if m.get('alphaMode') in ('BLEND', 'MASK'):
            t = m.get('pbrMetallicRoughness', {}).get('baseColorTexture')
            if t: alpha.add(j['textures'][t['index']]['source'])
    for i, im in enumerate(j.get('images', [])):
        p = os.path.join(base, im.pop('uri')); mime = 'image/png' if p.lower().endswith('.png') else 'image/jpeg'
        if i not in alpha:
            jp = os.path.join(tmp, f'{i}.jpg')
            subprocess.run(['powershell', '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', ps1, p, jp, str(maxpx), str(q)], check=True)
            p, mime = jp, 'image/jpeg'
        data = open(p, 'rb').read()
        j['bufferViews'].append({'buffer': 0, 'byteOffset': push(data), 'byteLength': len(data)})
        im['bufferView'] = len(j['bufferViews']) - 1; im['mimeType'] = mime
    while len(out) % 4: out.append(0)
    j['buffers'] = [{'byteLength': len(out)}]
    js = json.dumps(j, separators=(',', ':')).encode(); js += b' ' * ((4 - len(js) % 4) % 4)
    total = 12 + 8 + len(js) + 8 + len(out)
    with open(dst, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, total))
        f.write(struct.pack('<II', len(js), 0x4E4F534A)); f.write(js)
        f.write(struct.pack('<II', len(out), 0x004E4942)); f.write(out)
    print(dst, round(total / 1e6, 2), 'MB')


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
