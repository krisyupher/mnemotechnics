# Guarda un modelo 3D (.glb) dentro de modelos/<Clave>.js para que la ciudad lo use desde el disco,
# y anota su autor, fuente y licencia en modelos/licencias.md. Si la clave ya existe, la reemplaza.
#
# Uso:
#   .\herramientas\agregar-modelo.ps1 -Modelo "C:\ruta\koala.glb" -Clave "koala" `
#       -Titulo "Koala" -Autor "Poly by Google" -Fuente "https://poly.pizza/m/fzCu8FM0HfB" -Licencia "CC-BY 3.0"
# Luego:
#   1. agrega "modelos/koala.js" a la lista «modelos» de datos/indice.js (el script te avisa si falta);
#   2. en el elemento, usa la pieza { "tipo": "modelo", "nombre": "koala" }.
param(
  [Parameter(Mandatory = $true)][string]$Modelo,
  [Parameter(Mandatory = $true)][string]$Clave,
  [Parameter(Mandatory = $true)][string]$Titulo,
  [Parameter(Mandatory = $true)][string]$Autor,
  [Parameter(Mandatory = $true)][string]$Fuente,
  [Parameter(Mandatory = $true)][ValidateSet('CC0', 'CC-BY 3.0', 'CC-BY 4.0')][string]$Licencia,
  [int]$TopeKB = 1024
)
$ErrorActionPreference = 'Stop'
if ($Clave -notmatch '^[\w\-]+$') { throw "La clave solo puede tener letras, números, guiones y guiones bajos: $Clave" }
$ruta = (Resolve-Path -LiteralPath $Modelo).Path
$bytes = [System.IO.File]::ReadAllBytes($ruta)
if ($bytes.Length -lt 12 -or [System.Text.Encoding]::ASCII.GetString($bytes, 0, 4) -ne 'glTF') { throw "$Modelo no es un archivo .glb (glTF binario)." }
$kb = [Math]::Round($bytes.Length / 1024)
if ($kb -gt $TopeKB) { throw "El modelo pesa $kb KB y el tope es $TopeKB KB. Busca una versión más liviana o sube -TopeKB si de verdad lo necesitas." }

$carpetaCiudad = Split-Path -Parent $PSScriptRoot
$carpetaModelos = Join-Path $carpetaCiudad 'modelos'
New-Item -ItemType Directory -Force $carpetaModelos | Out-Null
$utf8 = New-Object System.Text.UTF8Encoding $false
$enJson = { param($t) ($t | ConvertTo-Json -Compress) }

$destino = Join-Path $carpetaModelos "$Clave.js"
$lineas = @(
  "// Modelo 3D «$Clave» de la Ciudad de la Memoria. No se edita a mano: se genera con herramientas/agregar-modelo.ps1.",
  "// $Titulo, de $Autor ($Licencia). Fuente: $Fuente. Registro completo: modelos/licencias.md",
  'window.MODELOS_CIUDAD = window.MODELOS_CIUDAD || {};',
  ("window.MODELOS_CIUDAD[""$Clave""] = {{ ""titulo"": {0}, ""autor"": {1}, ""fuente"": {2}, ""licencia"": {3}, ""glb"": ""{4}"" }};" -f (& $enJson $Titulo), (& $enJson $Autor), (& $enJson $Fuente), (& $enJson $Licencia), [Convert]::ToBase64String($bytes))
)
[System.IO.File]::WriteAllLines($destino, $lineas, $utf8)

# Registro de licencias: una fila por clave (se reemplaza si ya estaba)
$registro = Join-Path $carpetaModelos 'licencias.md'
if (-not (Test-Path -LiteralPath $registro)) {
  [System.IO.File]::WriteAllLines($registro, @(
    '# Licencias de los modelos 3D',
    '',
    'Cada modelo externo de la ciudad, con su autor, fuente y licencia. Lo escribe `herramientas/agregar-modelo.ps1`.',
    'Los modelos CC-BY exigen citar al autor: la portada de la ciudad muestra estos créditos.',
    '',
    '| Clave | Modelo | Autor | Licencia | Fuente | Peso | Agregado |',
    '|---|---|---|---|---|---|---|'
  ), $utf8)
}
$filas = @([System.IO.File]::ReadAllLines($registro, $utf8) | Where-Object { -not $_.StartsWith("| $Clave |") })
$licenciaEnlace = switch ($Licencia) {
  'CC0' { '[CC0](https://creativecommons.org/publicdomain/zero/1.0/)' }
  'CC-BY 3.0' { '[CC-BY 3.0](https://creativecommons.org/licenses/by/3.0/)' }
  'CC-BY 4.0' { '[CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/)' }
}
$filas += "| $Clave | $Titulo | $Autor | $licenciaEnlace | $Fuente | $kb KB | $(Get-Date -Format 'yyyy-MM-dd') |"
[System.IO.File]::WriteAllLines($registro, $filas, $utf8)

Write-Output "$Clave`: $kb KB -> modelos\$Clave.js ($Licencia, $Autor)"
$indice = [System.IO.File]::ReadAllText((Join-Path $carpetaCiudad 'datos\indice.js'), $utf8)
if (-not $indice.Contains("modelos/$Clave.js")) {
  Write-Warning "modelos/$Clave.js no está en datos/indice.js: agrégalo a la lista «modelos» para que la ciudad lo cargue."
}
