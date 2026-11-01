# Libro: El Método Ícaro

Método para memorizar libros completos con **círculos de memoria**: los círculos giran y se
combinan en distintos patrones. Las fotos llegan desordenadas; aquí se ordenan por página.

## Cómo navegar en Obsidian
- **[[Índice]]**: todas las categorías, agrupadas por número de sombras.
- **Categorías/**: una nota por categoría, con sus sombras en orden.
- **Sombras/**: una nota por sombra (Agua, Tauro, Kéter, Seiya…) con su descripción. La descripción es tuya:
  edítala cuando quieras. La sección «En el Método Ícaro» se genera sola.

## Páginas

En todas las ilustraciones el **norte está arriba**, el oeste a la izquierda y el este a la derecha.

### Págs. 43–44 · «Dos, Cuatro, Seis y Ocho»
Ilustración 1: la [[Valor de Verdad|Díada]], la [[Elementos|Tétrada]], la [[Emociones|Héxada]] y la [[Eones de Valentín|Ogdóada]] en anillos concéntricos.
El texto de la pág. 44 completa la Héxada: el miedo y el asco van del lado de lo práctico (oeste), y la
curiosidad y la tristeza del lado de la alegría (este).

### Págs. 45–46 · «Tres, Cinco, Siete y Nueve»
Ilustración 2: la [[Tria Prima|Tríada]], la [[Elementos Chinos|Péntada]], la [[Astros|Hebdómada]] y la [[Musas|Enéada]] en anillos concéntricos.
Tus notas a lápiz sobre la Tríada: pasional = Ello, racional = Yo, sensitiva = Superyó.

### Págs. 47–48 · «Cuatro, Diez, Doce y Veintiocho»
Ilustración 3: la [[Elementos|Tétrada]], la [[Sefirot|Década]], la [[Zodiaco|Dodécada]] y la [[Alfabeto|Icosióctada]] en anillos concéntricos
(en el centro dice «28»).
En el texto de la pág. 47 dice «Netsaj, **Sod** y Yesod al este»: es una errata de **Hod**, como muestra la ilustración.

### Pág. 48 · Icosíada
La [[Hebreo|Icosíada]] no tiene ilustración: el texto dice «desde la Aleph hasta Tav, ambas a la mitad en el sur,
en el orden de las manecillas del reloj». Se dibujó con el sur exactamente entre Tav y Álef.

## Archivos fuera de Obsidian
Cada categoría tiene un `.json` (sus datos) y un `.html` (Atanor con el círculo listo para girar) en
`Gran Atanor/Círculos/`. Los círculos con varias categorías en anillos concéntricos están en la subcarpeta
`Combinados/` y solo se usan en Atanor. Después de cambiar un `.json`, ejecuta
`node herramientas/sincronizar-circulos.js` para actualizar Atanor, las imágenes y las notas.
