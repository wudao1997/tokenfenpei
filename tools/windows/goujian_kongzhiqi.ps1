$ErrorActionPreference = 'Stop'
$projectRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\..'))
$source = Join-Path $projectRoot 'tools\windows\TokenManagerController.cs'
$release = Join-Path $projectRoot 'release'
$compiler = 'C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe'
if (-not (Test-Path -LiteralPath $compiler)) { $compiler = 'C:\Windows\Microsoft.NET\Framework\v4.0.30319\csc.exe' }
$managerName = -join @([char]0x6A21,[char]0x578B,[char]0x989D,[char]0x5EA6,[char]0x7BA1,[char]0x5BB6)
$controllerName = $managerName + (-join @([char]0x63A7,[char]0x5236,[char]0x5668)) + '.exe'
$startName = (-join @([char]0x542F,[char]0x52A8)) + $managerName + '.exe'
$stopName = (-join @([char]0x5173,[char]0x95ED)) + $managerName + '.exe'
New-Item -ItemType Directory -Force -Path $release | Out-Null
$controller = Join-Path $release $controllerName
& $compiler /nologo /target:winexe /optimize+ /codepage:65001 /out:$controller /reference:System.dll /reference:System.Drawing.dll /reference:System.Windows.Forms.dll /reference:System.Web.Extensions.dll $source
if ($LASTEXITCODE -ne 0) { throw 'Controller compilation failed.' }
Copy-Item -LiteralPath $controller -Destination (Join-Path $release $startName) -Force
Copy-Item -LiteralPath $controller -Destination (Join-Path $release $stopName) -Force
Get-ChildItem -LiteralPath $release -Filter '*.exe' | Select-Object Name,Length,LastWriteTime
