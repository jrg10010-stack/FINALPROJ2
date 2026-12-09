import * as THREE from 'three';

export function addLights(scene) {
  //ADDING LIGHT soft key light
  //------------------------------------------------------//
  const keyLight = new THREE.DirectionalLight(0xffffff, 1.5); //that is color and intensity
  keyLight.position.set(3, 5, 4); //position the light above and to the right of the scene
  scene.add(keyLight); //add the light to the scene
}