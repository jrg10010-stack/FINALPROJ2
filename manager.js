import { addCube } from './shapes.js';
import { addText } from './text.js';
import { addImagePlane } from './images.js';
import { render } from './setup.js';

export function createManager(scene, renderer, camera, controls, onSelect) {
  const items = [];

  function register(mesh) {
    items.push(mesh);
    controls.setMode('translate');
    controls.attach(mesh);
     // Auto-select the new object so you can drag it right away
     if (onSelect) onSelect(mesh); // <-- Opens popup when spawned
    render();
    
  }

  function spawnCube(options) {
    const cube = addCube(scene, options);
    register(cube);
  }

  function spawnText(options) {
    addText(scene, renderer, camera, options, (textMesh) => {
      register(textMesh);
    });
  }

  function spawnImage(options) {
    const img = addImagePlane(scene, renderer, camera, options);
    register(img);
  }

  function deleteSelected() {
    const selected = controls.object;
    if (!selected) return;

    controls.detach();
    if (onSelect) onSelect(null); // <-- Hides popup when deleted
    scene.remove(selected);

    const index = items.indexOf(selected);
    if (index > -1) items.splice(index, 1);

    render();
  
  }

  function duplicateSelected() {
    const selected = controls.object;
    if (!selected) return;

    if (selected.userData.type === 'shape') {
      const clone = addCube(scene, {
        hue: selected.userData.hue,
        style: selected.userData.style,
        shapeType: selected.userData.shapeType,
      });
      clone.position.copy(selected.position);
      clone.position.x += 0.3;
      clone.position.y -= 0.3;
      clone.rotation.copy(selected.rotation);
      clone.scale.copy(selected.scale);
      register(clone);
    } else if (selected.userData.type === 'text') {
      addText(scene, renderer, camera, {
        message: selected.userData.message,
        fontIndex: selected.userData.fontIndex,
        hue: selected.userData.hue,
        style: selected.userData.style,
      }, (clone) => {
        clone.position.copy(selected.position);
        clone.position.x += 0.3;
        clone.position.y -= 0.3;
        clone.rotation.copy(selected.rotation);
        clone.scale.copy(selected.scale);
        register(clone);
      });
    } else if (selected.userData.type === 'image') {
        const clone = addImagePlane(scene, renderer, camera, {
          src: selected.userData.src,
        });
        clone.position.copy(selected.position);
        clone.position.x += 0.3;
        clone.position.y -= 0.3;
        clone.rotation.copy(selected.rotation);
        clone.userData.baseScale = selected.userData.baseScale ?? 1;
        clone.scale.copy(selected.scale);
        register(clone);
    }
  }

  return {
    items,
    spawnCube,
    spawnText,
    spawnImage,
    deleteSelected,
    duplicateSelected,



  };
}