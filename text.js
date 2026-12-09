import * as THREE from 'three';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { TTFLoader } from 'three/addons/loaders/TTFLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import { render } from './setup.js';
import { createShapeMaterial } from './shapes.js';

const ttfLoader = new TTFLoader();
const fontLoader = new FontLoader();
const fontCache = {};

// Keep your .ttf font paths here
export const FONTS = [
  { name: 'Font 1', url: 'fonts/PIXEL.ttf' },
  { name: 'Font 2', url: 'fonts/COMIC2.ttf' },
  { name: 'Font 3', url: 'fonts/JAC.ttf' },
  { name: 'Font 4', url: 'fonts/ORBI.ttf' },
  { name: 'Font 5', url: 'fonts/BEBAS.ttf' },
];

function loadFont(fontIndex, callback) {
  const url = FONTS[fontIndex].url;
  if (fontCache[url]) {
    callback(fontCache[url]);
    return;
  }
  ttfLoader.load(url, (json) => {
    const font = fontLoader.parse(json);
    fontCache[url] = font;
    callback(font);
  });
}

function buildTextGeometry(message, font) {
  const geo = new TextGeometry(message || ' ', {
    font,
    size: 0.8,
    depth: 0.3, // Always 3D
    curveSegments: 4,
  });
  geo.center();
  return geo;
}

export function addText(scene, renderer, camera, options = {}, onCreated) {
  const message = options.message ?? 'Y2K 3D';
  const fontIndex = options.fontIndex ?? 0;
  const hue = options.hue ?? 300;
  const style = options.style ?? 'shiny';

  loadFont(fontIndex, (font) => {
    const geometry = buildTextGeometry(message, font);
    const material = createShapeMaterial(hue, style);

    const textMesh = new THREE.Mesh(geometry, material);
    textMesh.position.x = (Math.random() - 0.5) * 1.5;
    textMesh.position.y = (Math.random() - 0.5) * 1.5;

    textMesh.userData = {
      movable: true,
      type: 'text',
      message,
      fontIndex,
      hue,
      style,
    };

    scene.add(textMesh);
    if (onCreated) onCreated(textMesh);
    render();
  });
}

export function updateText(mesh, { message, fontIndex, hue, style }) {
  if (hue !== undefined || style !== undefined) {
    if (hue !== undefined) mesh.userData.hue = hue;
    if (style !== undefined) mesh.userData.style = style;

    mesh.material.dispose();
    mesh.material = createShapeMaterial(mesh.userData.hue, mesh.userData.style);
    render();
  }

  if (message !== undefined || fontIndex !== undefined) {
    if (message !== undefined) mesh.userData.message = message;
    if (fontIndex !== undefined) mesh.userData.fontIndex = fontIndex;

    loadFont(mesh.userData.fontIndex, (font) => {
      mesh.geometry.dispose();
      mesh.geometry = buildTextGeometry(mesh.userData.message, font);
      render();
    });
  }
}