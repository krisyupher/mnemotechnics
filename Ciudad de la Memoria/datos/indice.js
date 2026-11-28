// Índice de la Ciudad de la Memoria: qué se carga y en qué orden.
// Para agregar un piso: crea datos/<carpeta>/piso-N.js y escribe su nombre en «pisos».
// Para agregar un edificio: crea su carpeta con edificio.js y sus pisos, y agrégalo a «edificios».
// «imagenes» y «modelos»: archivos que escriben herramientas/agregar-imagen.ps1 y agregar-modelo.ps1.
// Todo lo que sigue a «INDICE_CIUDAD =» es JSON puro.
INDICE_CIUDAD =
{
  "nombre": "Ciudad de la Memoria",
  "edificios": [
    {
      "carpeta": "tabla-periodica",
      "pisos": [
        "piso-1",
        "piso-2",
        "piso-3"
      ]
    }
  ],
  "imagenes": [
    "imagenes/tabla-periodica-piso-1.js"
  ],
  "modelos": [
    "modelos/fuente.js",
    "modelos/hombre.js",
    "modelos/koala.js"
  ]
}
