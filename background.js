import * as THREE from 'three';
import { render } from './setup.js';

const textureLoader = new THREE.TextureLoader();

let bgMaterial;
let bgPlane;

const BG_HEIGHT = 15.35;
const BG_WIDTH = BG_HEIGHT * (11 / 8.5); // ~19.86, exact 11:8.5 aspect ratio

function loadBgTexture(filename) {
  const tex = textureLoader.load(filename, () => {
    render();
  });
  tex.magFilter = THREE.NearestFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

export function addBackground(scene) {
  const initialTexture = loadBgTexture('Backgrounds/BG_SKY_LS.jpg');

  bgMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uTexture: { value: initialTexture },
      uSaturation: { value: 1.0 }, // 0 = B&W, 1 = normal, 2 = oversaturated
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D uTexture;
      uniform float uSaturation;
      varying vec2 vUv;

      void main() {
        vec4 texColor = texture2D(uTexture, vUv);
        float gray = dot(texColor.rgb, vec3(0.299, 0.587, 0.114));
        vec3 finalColor = mix(vec3(gray), texColor.rgb, uSaturation);
        gl_FragColor = vec4(finalColor, texColor.a);
        #include <colorspace_fragment>
      }
    `,
  });

  const bgGeometry = new THREE.PlaneGeometry(BG_WIDTH, BG_HEIGHT);
  bgPlane = new THREE.Mesh(bgGeometry, bgMaterial);
  bgPlane.position.z = -5;
  scene.add(bgPlane);
}

export function setBackgroundImage(filename) {
  if (!bgMaterial) return;
  const oldTex = bgMaterial.uniforms.uTexture.value;
  bgMaterial.uniforms.uTexture.value = loadBgTexture(filename);
  if (oldTex) oldTex.dispose();
  render();
}

export function setBackgroundSaturation(value) {
  if (!bgMaterial) return;
  bgMaterial.uniforms.uSaturation.value = value;
  render();
}

export function setBackgroundOrientation() {
  // Plane and texture stay at 11:8.5 aspect ratio in both modes
  render();
}