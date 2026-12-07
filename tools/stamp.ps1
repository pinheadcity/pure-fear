# Run before each push: gives every game script a new version in index.html, so browsers
# (including the headset's) load the new build instead of an old saved copy.
$root = Split-Path $PSScriptRoot -Parent
$v = Get-Date -Format 'yyyyMMddHHmmss'
$lines = Get-ChildItem "$root\src\*.js" | Sort-Object Name | ForEach-Object { "  `"./src/$($_.Name)`": `"./src/$($_.Name)?v=$v`"," }
$map = "<script type=`"importmap`">`n{ `"imports`": {`n  `"three`": `"https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js`",`n  `"three/addons/`": `"https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/`",`n" + ($lines -join "`n").TrimEnd(',') + "`n} }`n</script>"
$p = "$root\index.html"; $s = [IO.File]::ReadAllText($p)
$s = [regex]::Replace($s, '<script type="importmap">[\s\S]*?</script>', $map)
$s = [regex]::Replace($s, '<script type="module" src="\./src/main\.js[^"]*"></script>', "<script type=`"module`" src=`"./src/main.js?v=$v`"></script>")
[IO.File]::WriteAllText($p, $s)
"stamped $v"
