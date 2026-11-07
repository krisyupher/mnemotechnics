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

### Págs. 56–59 · Creación de Sombras por Alineación Astral
Para formar la imagen de una idea: la idea va al centro (el Sol), se eligen los círculos útiles y de cada
uno la sombra más cercana a la idea; alineadas, se entra en cada una, se toma lo que tenga más parecido
y en el Ágora del Templo se compone con todo ello una imagen extraña, difícil de olvidar.
La **reflexión astral** lee las sombras que quedan alineadas en otros rumbos. Ilustración 6: la [[Fe]],
con la [[Valor de Verdad|Díada]], la [[Tria Prima|Tríada]], la [[Elementos|Tétrada]], la [[Emociones|Héxada]] y la [[Astros|Hebdómada]] alineadas al sur.
En Atanor se hace con «☉ Alineación Astral».

## Archivos fuera de Obsidian
Cada categoría tiene un `.json` en `Gran Atanor/Círculos/` y cada idea uno en `Gran Atanor/Alineaciones/`.
Los círculos con varias categorías en anillos concéntricos están en la subcarpeta `Combinados/` y solo se
usan en Atanor, que se abre con `npm run dev` o `docker compose up` en http://localhost:8090. Después de
cambiar un `.json`, ejecuta `npm run sync` para actualizar las imágenes y las notas.
