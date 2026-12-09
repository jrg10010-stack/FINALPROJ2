import * as THREE from 'three';
import { chromeEnvMap } from './setup.js';

//sets up out textures! THREE is really powerful oh man
export function createShapeMaterial(hue, style) {
  const color = new THREE.Color().setHSL(hue / 360, 1.0, 0.5);

  switch (style) {
    case 'flat':
      return new THREE.MeshBasicMaterial({ color });
    case 'shiny':
      return new THREE.MeshPhongMaterial({ color, shininess: 100, specular: 0xffffff });
    case 'glow': {
      const glowColor = color.clone().multiplyScalar(3.5);
      return new THREE.MeshBasicMaterial({ color: glowColor, toneMapped: false });
    }
    case 'wireframe': {
      const glowColor = color.clone().multiplyScalar(4.0);
      return new THREE.MeshBasicMaterial({ color: glowColor, wireframe: true, toneMapped: false });
    }
    default:
      return new THREE.MeshStandardMaterial({ color });

    case 'chrome': {
      // Blend the hue slightly toward white so it stays bright like tinted chrome
      const tint = color.clone().lerp(new THREE.Color(0xffffff), 0.4);
      return new THREE.MeshStandardMaterial({
        color: tint,
        metalness: 1.0,
        roughness: 0.08,
        envMap: chromeEnvMap,
        envMapIntensity: 1.5,
      });
    }
  }
  
}

function createSparkleGeometry() {
  const shape = new THREE.Shape();
  const rx = 0.55;  // horizontal reach (shorter)
  const ry = 0.95;  // vertical reach (longer)
  const tip = 0.02;
  const c = 0.02;

  shape.moveTo(tip, ry - tip);
  shape.quadraticCurveTo(c, c, rx - tip, tip);
  shape.quadraticCurveTo(rx, 0, rx - tip, -tip);
  shape.quadraticCurveTo(c, -c, tip, -ry + tip);
  shape.quadraticCurveTo(0, -ry, -tip, -ry + tip);
  shape.quadraticCurveTo(-c, -c, -rx + tip, -tip);
  shape.quadraticCurveTo(-rx, 0, -rx + tip, tip);
  shape.quadraticCurveTo(-c, c, -tip, ry - tip);
  shape.quadraticCurveTo(0, ry, tip, ry - tip);

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.08,
    bevelEnabled: true,
    bevelThickness: 0.22,
    bevelSize: 0.04,
    bevelSegments: 10,
  });

  geometry.center();
  return geometry;
}

function createShapeGeometry(shapeType) {
  switch (shapeType) {
    case 'sphere':
      return new THREE.SphereGeometry(0.6, 32, 32);
    case 'cone':
      return new THREE.ConeGeometry(0.6, 1.2, 32);
    case 'pill':
      return new THREE.CapsuleGeometry(0.35, 0.7, 16, 32);
    case 'torus':
      return new THREE.TorusGeometry(0.5, 0.2, 16, 48);
    case 'sparkle':
      return createSparkleGeometry();
    case 'cube':
    default:
      return new THREE.BoxGeometry(1, 1, 1);
  }
}

export function addCube(scene, options ={}) {
  //new stuff now that we have textures
  const hue = options.hue ?? 240;
  const style = options.style ?? 'shiny';
  const shapeType = options.shapeType ?? 'cube';
 
  
  // 1. Geometry (width, height, depth)
  const geometry = createShapeGeometry(shapeType);

  // 2. Material (MeshBasicMaterial doesn't need lights to be visible)
  //const material = new THREE.MeshBasicMaterial({ color: 0x0000ff });
  //NEW MATERIAL cause were adding lights standard material vs basic material
  const material = createShapeMaterial(hue, style);

  // 3. Mesh (combines shape + skin)
  const mesh  = new THREE.Mesh(geometry, material);

  mesh.rotation.x = 0.5;
  mesh.rotation.y = 0.5;
  mesh.position.x = (Math.random() - 0.5) * 1.5;
  mesh.position.y = (Math.random() - 0.5) * 1.5;

  // Put it in the scene (defaults to position 0, 0, 0)
  mesh.userData.movable = true;
  mesh.userData.type = 'shape'; //for the master array
  mesh.userData.hue = hue;
  mesh.userData.style = style;
  mesh.userData.shapeType = shapeType;  

  scene.add(mesh);
  return mesh;
}

//SPHERE 
//new thing to update it when changes are made
export function updateShape(mesh, {hue, style, shapeType }) {

  if (hue !== undefined || style !== undefined) {
    if (hue !== undefined) mesh.userData.hue = hue;
      if (style !== undefined) mesh.userData.style = style;

      mesh.material.dispose(); //cleans old material from GPU memor - thanks Geminin i wouldnt have thought of that
      mesh.material = createShapeMaterial(mesh.userData.hue, mesh.userData.style);
  }
  if (shapeType !== undefined) {
    mesh.userData.shapeType = shapeType;
    mesh.geometry.dispose();
    mesh.geometry = createShapeGeometry(shapeType);
  }
}