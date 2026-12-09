import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const canvas = document.getElementById('canvas');

export const scene = new THREE.Scene();
scene.background = new THREE.Color(0xffffff);

const initialWidth = canvas.clientWidth || 1;
const initialHeight = canvas.clientHeight || 1;
const aspect = initialWidth / initialHeight || 8.5 / 11;

export const camera = new THREE.PerspectiveCamera(75, aspect, 0.1, 1000);
camera.position.z = 5;

export const renderer = new THREE.WebGLRenderer({
  canvas: canvas,
  preserveDrawingBuffer: true
});
renderer.setSize(initialWidth, initialHeight, false);

const pmremGenerator = new THREE.PMREMGenerator(renderer);
export const chromeEnvMap = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
pmremGenerator.dispose();

// Post-processing Bloom
export const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));

const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(initialWidth, initialHeight),
  0.25, // strength
  0.1,  // radius
  0.2   // threshold
);
composer.addPass(bloomPass);

// Helper so any file can just call render()
export function render() {
  composer.render();
}

export function setCanvasOrientation(isLandscape) {
  canvas.classList.toggle('is-landscape', isLandscape);

  // Wait one frame so CSS layout applies the new aspect-ratio before reading size
  requestAnimationFrame(() => {
    const width = canvas.clientWidth || 1;
    const height = canvas.clientHeight || 1;

    camera.aspect = width / height;
    camera.updateProjectionMatrix();

    renderer.setSize(width, height, false);
    composer.setSize(width, height);
    bloomPass.resolution.set(width, height);
    render();
  });
}