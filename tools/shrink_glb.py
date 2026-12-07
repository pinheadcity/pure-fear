"""Shrink an AI-generated GLB for the web: PNG textures -> JPEG (max 2048 px). Geometry is kept.
Usage: python -I tools/shrink_glb.py in.glb out.glb
Uses Windows PowerShell's System.Drawing for the image work, so it needs no extra packages."""
import json, struct, sys, os, subprocess, tempfile

PS = r'''
Add-Type -AssemblyName System.Drawing
$src = $args[0]; $dst = $args[1]; $max = [int]$args[2]
$img = [System.Drawing.Image]::FromFile($src)
$s = [Math]::Min(1.0, $max / [Math]::Max($img.Width, $img.Height))
$w = [int]($img.Width * $s); $h = [int]($img.Height * $s)
$bmp = New-Object System.Drawing.Bitmap $w, $h
$g = [System.Drawing.Graphics]::FromImage($bmp); $g.InterpolationMode = 'HighQualityBicubic'; $g.DrawImage($img, 0, 0, $w, $h); $g.Dispose()
$enc = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
$p = New-Object System.Drawing.Imaging.EncoderParameters 1
$p.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter ([System.Drawing.Imaging.Encoder]::Quality), ([long]$args[3])
$bmp.Save($dst, $enc, $p); $bmp.Dispose(); $img.Dispose()
'''


def main(src, dst, maxpx=2048, q=85):
    data = open(src, 'rb').read()
    jl = struct.unpack('<I', data[12:16])[0]
    j = json.loads(data[20:20 + jl])
    bin_off = 20 + jl + 8
    blob = data[bin_off:bin_off + struct.unpack('<I', data[20 + jl:24 + jl])[0]]
    views = j['bufferViews']
    img_views = {im['bufferView']: i for i, im in enumerate(j.get('images', []))}
    tmp = tempfile.mkdtemp()
    ps1 = os.path.join(tmp, 'jpg.ps1'); open(ps1, 'w').write(PS)
    out = bytearray()
    for vi, v in enumerate(views):
        chunk = blob[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']]
        if vi in img_views:
            a, b = os.path.join(tmp, f'{vi}.png'), os.path.join(tmp, f'{vi}.jpg')
            open(a, 'wb').write(chunk)
            subprocess.run(['powershell', '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', ps1, a, b, str(maxpx), str(q)], check=True)
            chunk = open(b, 'rb').read()
            j['images'][img_views[vi]]['mimeType'] = 'image/jpeg'
        while len(out) % 4: out.append(0)
        v['byteOffset'] = len(out); v['byteLength'] = len(chunk); out += chunk
    while len(out) % 4: out.append(0)
    j['buffers'] = [{'byteLength': len(out)}]
    js = json.dumps(j, separators=(',', ':')).encode()
    js += b' ' * ((4 - len(js) % 4) % 4)
    total = 12 + 8 + len(js) + 8 + len(out)
    with open(dst, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, total))
        f.write(struct.pack('<II', len(js), 0x4E4F534A)); f.write(js)
        f.write(struct.pack('<II', len(out), 0x004E4942)); f.write(out)
    print(dst, round(total / 1e6, 1), 'MB')


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
