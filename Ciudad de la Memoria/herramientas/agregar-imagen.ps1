# Guarda una imagen dentro de imagenes/<Archivo>.js para que la ciudad la pinte en las paredes 3D.
# La reduce (lado mayor de 640 px), la convierte a JPEG y la añade con una clave.
# Si la clave ya existe en ese archivo, la reemplaza.
#
# Uso:  .\herramientas\agregar-imagen.ps1 -Imagen "C:\ruta\foto.png" -Clave "29-cobre" -Archivo "tabla-periodica-piso-2"
# Luego, en el archivo del piso (datos/...), pon en el elemento:  "imagen": "29-cobre"
# Si el archivo de imágenes es nuevo, agrégalo a «imagenes» en datos/indice.js (el script te avisa).
param(
  [Parameter(Mandatory = $true)][string]$Imagen,
  [Parameter(Mandatory = $true)][string]$Clave,
  [string]$Archivo = 'tabla-periodica-piso-1',
  [int]$LadoMayor = 640,
  [int]$Calidad = 82
)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

if ($Clave -notmatch '^[\w\-]+$') { throw "La clave solo puede tener letras, números, guiones y guiones bajos: $Clave" }
if ($Archivo -notmatch '^[\w\-]+$') { throw "El nombre del archivo solo puede tener letras, números, guiones y guiones bajos: $Archivo" }
$ruta = (Resolve-Path -LiteralPath $Imagen).Path
$carpetaCiudad = Split-Path -Parent $PSScriptRoot
$destino = Join-Path $carpetaCiudad "imagenes\$Archivo.js"

$original = [System.Drawing.Image]::FromFile($ruta)
try {
  $escala = [Math]::Min(1.0, $LadoMayor / [Math]::Max($original.Width, $original.Height))
  $ancho = [int][Math]::Round($original.Width * $escala)
  $alto = [int][Math]::Round($original.Height * $escala)
  $lienzo = New-Object System.Drawing.Bitmap $ancho, $alto
  $g = [System.Drawing.Graphics]::FromImage($lienzo)
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.DrawImage($original, 0, 0, $ancho, $alto)
  $g.Dispose()
} finally { $original.Dispose() }

$codec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
$parametros = New-Object System.Drawing.Imaging.EncoderParameters 1
$parametros.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter ([System.Drawing.Imaging.Encoder]::Quality), ([long]$Calidad)
$memoria = New-Object System.IO.MemoryStream
$lienzo.Save($memoria, $codec, $parametros)
$lienzo.Dispose()
$base64 = [Convert]::ToBase64String($memoria.ToArray())
$memoria.Dispose()

$encabezado = @(
  '// Imágenes de la Ciudad de la Memoria, guardadas dentro del archivo para que se puedan pintar en 3D.',
  '// No se edita a mano: se agrega con herramientas/agregar-imagen.ps1. En los datos, "imagen" usa la clave.',
  'window.IMAGENES_CIUDAD = window.IMAGENES_CIUDAD || {};'
)
$utf8 = New-Object System.Text.UTF8Encoding $false
$lineas = if (Test-Path -LiteralPath $destino) { [System.IO.File]::ReadAllLines($destino, $utf8) } else { $encabezado }
$prefijo = "window.IMAGENES_CIUDAD[""$Clave""] ="
$lineas = @($lineas | Where-Object { -not $_.StartsWith($prefijo) })
$lineas += "$prefijo ""data:image/jpeg;base64,$base64"";"
[System.IO.File]::WriteAllLines($destino, $lineas, $utf8)

Write-Output ("{0}: {1}x{2}, {3:N0} KB -> imagenes\{4}.js" -f $Clave, $ancho, $alto, ($base64.Length / 1024), $Archivo)
$indice = [System.IO.File]::ReadAllText((Join-Path $carpetaCiudad 'datos\indice.js'), $utf8)
if (-not $indice.Contains("imagenes/$Archivo.js")) {
  Write-Warning "imagenes/$Archivo.js no está en datos/indice.js: agrégalo a la lista «imagenes» para que la ciudad lo cargue."
}
