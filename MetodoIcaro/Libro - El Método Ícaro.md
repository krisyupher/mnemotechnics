# Libro: El Método Ícaro

Método para memorizar libros completos con **círculos de memoria**: los círculos giran y se
combinan en distintos patrones. Las fotos llegan desordenadas; aquí se ordenan por página.

## Cómo navegar en Obsidian
- **Tablas/**: una nota por tabla, con sus sombras en orden.
- **Sombras/**: una nota por sombra (Agua, Tauro, Kéter…) con su descripción. La descripción es tuya: edítala
  cuando quieras. La sección «En el Método Ícaro» se genera sola.

En la vista de grafo, los colores distinguen el libro, las tablas y las sombras.

## Tablas

| | | |
|---|---|---|
| ![[Díada.svg\|200]] [[Díada]] (2) | ![[Tríada.svg\|200]] [[Tríada]] (3) | ![[Tétrada.svg\|200]] [[Tétrada]] (4) |
| ![[Péntada.svg\|200]] [[Péntada]] (5) | ![[Héxada.svg\|200]] [[Héxada]] (6) | ![[Hebdómada.svg\|200]] [[Hebdómada]] (7) |
| ![[Ogdóada.svg\|200]] [[Ogdóada]] (8) | ![[Enéada.svg\|200]] [[Enéada]] (9) | ![[Década.svg\|200]] [[Década]] (10) |
| ![[Dodécada.svg\|200]] [[Dodécada]] (12) | ![[Icosíada.svg\|200]] [[Icosíada]] (22) | ![[Icosióctada.svg\|200]] [[Icosióctada]] (28) |
| ![[Octacontaóctada.svg\|200]] [[Octacontaóctada]] (88) | | |

La [[Octacontaóctada]] (80 + 8, como la Icosióctada es 20 + 8) no viene del libro: son las 88 constelaciones
oficiales, agregadas como tabla propia.

## Páginas

En todas las ilustraciones el **norte está arriba**, el oeste a la izquierda y el este a la derecha.

### Págs. 43–44 · «Dos, Cuatro, Seis y Ocho»
Ilustración 1: la [[Díada]], la [[Tétrada]], la [[Héxada]] y la [[Ogdóada]] en anillos concéntricos.
El texto de la pág. 44 completa la Héxada: el miedo y el asco van del lado de lo práctico (oeste), y la
curiosidad y la tristeza del lado de la alegría (este).

### Págs. 45–46 · «Tres, Cinco, Siete y Nueve»
Ilustración 2: la [[Tríada]], la [[Péntada]], la [[Hebdómada]] y la [[Enéada]] en anillos concéntricos.
Tus notas a lápiz sobre la Tríada: pasional = Ello, racional = Yo, sensitiva = Superyó.

### Págs. 47–48 · «Cuatro, Diez, Doce y Veintiocho»
Ilustración 3: la [[Tétrada]], la [[Década]], la [[Dodécada]] y la [[Icosióctada]] en anillos concéntricos
(en el centro dice «28»).
En el texto de la pág. 47 dice «Netsaj, **Sod** y Yesod al este»: es una errata de **Hod**, como muestra la ilustración.

### Pág. 48 · Icosíada
La [[Icosíada]] no tiene ilustración: el texto dice «desde la Aleph hasta Tav, ambas a la mitad en el sur,
en el orden de las manecillas del reloj». Se dibujó con el sur exactamente entre Tav y Álef.

## Archivos fuera de Obsidian
Cada tabla tiene un `.json` (sus datos) y un `.html` (Atanor con el círculo listo para girar) en
`Gran Atanor/Círculos del Libro/`. Las ilustraciones combinadas siguen en Atanor, en la subcarpeta
`Combinados/`, pero no se muestran en Obsidian. Después de cambiar un `.json`, ejecuta
`node herramientas/sincronizar-circulos.js` para actualizar Atanor, las imágenes y las notas.
