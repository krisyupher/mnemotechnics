// Ciudad de la Memoria · Escena, cámara, luces y listas compartidas.
// Script clásico (no módulo): sus declaraciones se comparten con los demás archivos. Ver docs/decisiones.md.
'use strict';

// ───────────────────────── Escena ─────────────────────────
const escena = new THREE.Scene();
escena.background = new THREE.Color('#a9d3f0');
escena.fog = new THREE.Fog('#a9d3f0', 110, 420);
const camara = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.05, 900);
escena.add(camara);
const render = new THREE.WebGLRenderer({ antialias: true });
render.setPixelRatio(Math.min(devicePixelRatio, 2));
render.setSize(innerWidth, innerHeight);
document.body.prepend(render.domElement);
addEventListener('resize', () => { camara.aspect = innerWidth / innerHeight; camara.updateProjectionMatrix(); render.setSize(innerWidth, innerHeight); });

// Desde Three.js 155 las luces usan unidades físicas: se multiplican por π para conservar el brillo de antes.
escena.add(new THREE.HemisphereLight('#ffffff', '#8a7f6a', 0.7 * Math.PI));
const sol = new THREE.DirectionalLight('#fff4e0', 0.6 * Math.PI); sol.position.set(40, 90, 30); escena.add(sol);

const colisiones = [];
const animaciones = [];
const avisos = [];
const objetos = [];   // cosas sueltas que se pueden golpear
const obras = [];     // escenas de los pedestales (se tambalean al golpearlas)
const maxAniso = render.capabilities.getMaxAnisotropy();
