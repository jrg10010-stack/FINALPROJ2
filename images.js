import * as THREE from 'three';

export const IMAGE_PRESETS = [
  { label: 'Skeleton', src:'Images/IMG_SKELE.png' },
  { label: 'Glorp', src: 'Images/IMG_GLORB.png' },
  { label: 'Einstein', src: 'Images/IMG.EIN.png' },
  { label: 'Grass', src: 'Images/IMG_GRASS.png' },
  { label: 'Shark', src: 'Images/IMG_SHARK.png' },
  { label: 'Castle', src: 'Images/IMG_CASTLE.png' },
  { label: 'Palm', src: 'Images/IMG_PALM.png' },
  { label: 'Nebula', src: 'Images/IMG_NEBULA.png' },
];

const textureLoader = new THREE.TextureLoader();

export function addImagePlane(scene, renderer, camera, options = {}) {
  const src = options.src ?? 'images/skeleton.png';

  const geometry = new THREE.PlaneGeometry(2, 2);
  const material = new THREE.MeshBasicMaterial({
    alphaTest: 0.5,
    side: THREE.DoubleSide
  });

  const imagePlane = new THREE.Mesh(geometry, material);
  imagePlane.position.x = (Math.random() - 0.5) * 1.5;
  imagePlane.position.y = (Math.random() - 0.5) * 1.5;
  imagePlane.position.z = 0.5;

  const pngTexture = textureLoader.load(src, (texture) => {
  const aspect = texture.image.width / texture.image.height;
  imagePlane.userData.aspect = aspect;
  const baseScale = imagePlane.userData.baseScale ?? 1;
  imagePlane.scale.set(aspect * baseScale, baseScale, 1);
  if (renderer) renderer.render(scene, camera);
});

  pngTexture.magFilter = THREE.NearestFilter;
  material.map = pngTexture;

  imagePlane.userData.movable = true;
  imagePlane.userData.type = 'image';
  imagePlane.userData.src = src;

  scene.add(imagePlane);
  return imagePlane;
}
