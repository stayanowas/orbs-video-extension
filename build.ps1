[CmdletBinding()]
param([switch]$Test)

$ErrorActionPreference = 'Stop'
$framework = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319'
$csc = Join-Path $framework 'csc.exe'
if (!(Test-Path -LiteralPath $csc)) {
    throw 'Windows x64 avec .NET Framework 4.x et WPF requis.'
}

$references = @(
    "/r:$framework\WPF\PresentationFramework.dll"
    "/r:$framework\WPF\PresentationCore.dll"
    "/r:$framework\WPF\WindowsBase.dll"
    "/r:$framework\System.Xaml.dll"
)

$extension = Join-Path $PSScriptRoot 'extension'
$output = Join-Path $PSScriptRoot 'dist'
$exe = Join-Path $output 'OrbsVideo-Setup.exe'
$tempRoot = [IO.Path]::GetFullPath([IO.Path]::GetTempPath())
$session = 'OrbsVideoBuild-' + [Guid]::NewGuid().ToString('N')
$temp = Join-Path $tempRoot $session
$icon = Join-Path $temp 'orbs.ico'
New-Item -ItemType Directory -Path $temp | Out-Null

Push-Location -LiteralPath $PSScriptRoot
try {
    # ICO avec une image 256 x 256. Le PNG est conserve octet pour octet.
    $png = [IO.File]::ReadAllBytes((Join-Path $extension 'icon-256.png'))
    $writer = [IO.BinaryWriter]::new([IO.File]::Create($icon))
    try {
        $writer.Write([byte[]](0,0,1,0,1,0,0,0,0,0,1,0,32,0))
        $writer.Write([int]$png.Length)
        $writer.Write([int]22)
        $writer.Write($png)
    } finally {
        $writer.Dispose()
    }

    [IO.Directory]::CreateDirectory($output) | Out-Null
    $argsSetup = @(
        '/nologo', '/target:winexe', '/platform:anycpu', '/optimize+', '/warnaserror+'
        "/out:$exe", "/win32icon:$icon", '/win32manifest:installer\app.manifest'
        '/resource:extension\manifest.json,manifest.json'
        '/resource:extension\extension.js,extension.js'
        '/resource:extension\icon-256.png,icon-256.png'
        '/resource:installer\view.xaml,view.xaml'
        'installer\Setup.cs'
    )
    & $csc @references @argsSetup
    if ($LASTEXITCODE) { throw 'Echec de la compilation.' }

    if ($Test) {
        $checks = Join-Path $temp 'Checks.exe'
        Copy-Item -LiteralPath $exe -Destination $temp
        & $csc @references /nologo /target:exe "/out:$checks" "/r:$exe" 'installer\Tests.cs'
        if ($LASTEXITCODE) { throw 'Echec de la compilation des tests.' }
        & $checks $temp $extension
        if ($LASTEXITCODE) { throw 'Echec des tests.' }
    }
    Get-Item -LiteralPath $exe | Select-Object Name, Length
} finally {
    Pop-Location
    # Nettoyage limite au dossier temporaire unique de cette compilation.
    $created = Get-Item -LiteralPath $temp
    if ($created.FullName -eq $temp -and $created.Name -eq $session -and
        !($created.Attributes -band [IO.FileAttributes]::ReparsePoint)) {
        Remove-Item -LiteralPath $created.FullName -Recurse -Force
    }
}
