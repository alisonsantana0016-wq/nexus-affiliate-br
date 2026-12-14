$ErrorActionPreference='Stop'
Set-Location (Join-Path $PSScriptRoot '..')
$target='work/windows'
New-Item -Path $target -ItemType Directory -Force | Out-Null
if(!(Test-Path work/wv/LICENSE.txt)){
    $version='1.0.4370.26'
    Invoke-WebRequest "https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/$version/microsoft.web.webview2.$version.nupkg" -OutFile work/webview.zip
    Expand-Archive work/webview.zip -DestinationPath work/wv
}
foreach($file in @('work/wv/lib/net462/Microsoft.Web.WebView2.Core.dll','work/wv/lib/net462/Microsoft.Web.WebView2.WinForms.dll','work/wv/runtimes/win-x64/native/WebView2Loader.dll')){
    $signature=Get-AuthenticodeSignature $file
    if($signature.Status -ne 'Valid' -or $signature.SignerCertificate.Subject -notlike 'CN=Microsoft Corporation,*'){throw 'Assinatura Microsoft inválida'}
    Copy-Item -LiteralPath $file -Destination $target
}
Copy-Item -Path work/wv/LICENSE.txt,work/wv/NOTICE.txt -Destination $target
node desktop/icon.mjs
if($LASTEXITCODE){throw 'Erro no ícone'}
& "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /platform:x64 /target:winexe /codepage:65001 /win32icon:work/windows/nexus.ico '/out:work/windows/NEXUS Commerce.exe' /r:work/windows/Microsoft.Web.WebView2.Core.dll /r:work/windows/Microsoft.Web.WebView2.WinForms.dll desktop\Nexus.cs
if($LASTEXITCODE){throw 'Erro de compilação'}
