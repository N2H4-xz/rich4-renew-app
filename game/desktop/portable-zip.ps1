param([Parameter(Mandatory)][string]$Unpacked, [Parameter(Mandatory)][string]$Zip)
$ErrorActionPreference = 'Stop'
$src = (Resolve-Path -LiteralPath $Unpacked).Path
$out = [IO.Path]::GetFullPath($Zip)
if (Test-Path -LiteralPath $out) { throw 'Choose an unused archive name' }
if (!(Test-Path -LiteralPath "$src/Rich4.exe") -or !(Test-Path -LiteralPath "$src/resources/dist/index.html")) { throw 'Missing build' }
if ((Get-ChildItem "$src/resources/dist/assets" -Directory -Force) -or (Test-Path "$src/save")) { throw 'Unexpected asset directories or saves' }
$stage = Join-Path (Split-Path $src) 'Rich4-Coast'
if (Test-Path -LiteralPath $stage) { throw 'Choose a clean build directory' }
Copy-Item -LiteralPath $src -Destination $stage -Recurse
$docs = New-Item -ItemType Directory "$stage/licenses"
Copy-Item "$PSScriptRoot/../../LICENSE","$PSScriptRoot/../../THIRD_PARTY.md" -Destination $docs
Copy-Item "$PSScriptRoot/PORTABLE.txt" -Destination "$stage/README.txt"
foreach ($name in '@fontsource/huninn','@fontsource/chiron-goround-tc','@fontsource/lxgw-wenkai-tc','@capacitor/core','@capacitor/filesystem','@capacitor/share','@capacitor/screen-orientation','fflate','peerjs','peerjs-js-binarypack','opencc-js','eventemitter3','webrtc-adapter','sdp','@msgpack/msgpack') {
  $pkg = "$PSScriptRoot/../node_modules/$name"
  if (Test-Path $pkg) {
    $dest = New-Item -ItemType Directory (Join-Path $docs ($name -replace '/', '-'))
    Get-ChildItem $pkg -Filter 'LICEN*' | Copy-Item -Destination $dest -Recurse
  }
}
Copy-Item "$PSScriptRoot/node_modules/ws/LICENSE" "$docs/ws.txt"
foreach ($name in 'tar','yauzl','pend','@isaacs/fs-minipass','minipass','chownr','minizlib','yallist') {
  $dest = New-Item -ItemType Directory (Join-Path $docs ($name -replace '/', '-'))
  Get-ChildItem "$PSScriptRoot/node_modules/$name" -Filter 'LICEN*' | Copy-Item -Destination $dest -Recurse
}
Push-Location (Split-Path $stage)
try {
  & "$PSScriptRoot/node_modules/7zip-bin/win/x64/7za.exe" a -tzip -mx=5 -mmt=4 $out Rich4-Coast
  if ($LASTEXITCODE) { throw 'Archive failed' }
} finally { Pop-Location }
$hash = (Get-FileHash -LiteralPath $out -Algorithm SHA256).Hash.ToLowerInvariant()
"$hash  $([IO.Path]::GetFileName($out))" | Set-Content -Encoding ascii -LiteralPath "$out.sha256"
