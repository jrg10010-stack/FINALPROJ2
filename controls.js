import * as THREE from 'three';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { render } from './setup.js';

export function setupControls(scene, camera, renderer, onSelect) {
    //makes the gizmo
    const controls = new TransformControls(camera, renderer.domElement);

    //fires when its selected or deselected
    controls.addEventListener('objectChange', () => {
        if (onSelect) onSelect(controls.object);
    });

    //redraw whenever its moved
    controls.addEventListener('change', () => {
        render();
    });

    function notifySelection() {
    if (onSelect) onSelect(controls.object || null);
    }
    
    //add the visuals for gizmos
    const gizmo = controls.getHelper();
    scene.add(gizmo);

    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    //track mouse pressed for toggling
    let downX = 0;
    let downY = 0;

    renderer.domElement.addEventListener('pointerdown', (event) => {
        downX = event.clientX;
        downY = event.clientY;
    });

    renderer.domElement.addEventListener('pointerup', (event) =>{
        //check how far mouse moved since pressed and relesaed
        const moveDistance = Math.hypot(event.clientX - downX, event.clientY - downY);

        //if it moved more thatn 4px user was dragging not clicking
        if (moveDistance > 4) return;

        //convert mouse position to normalized device coordinates
        const rect = renderer.domElement.getBoundingClientRect();
        mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

        //cast a ray from the camera through the mouse position
        raycaster.setFromCamera(mouse, camera);
        const intersects = raycaster.intersectObjects(scene.children, true);
        const hit = intersects.find((item) => item.object.userData.movable);

        if (hit) {
            if (controls.object === hit.object) {
                //clicked the ALready selected object toggle between move and rotate
                const nextMode = controls.getMode() === 'translate' ? 'rotate' : 'translate';
                controls.setMode(nextMode);
            } else {
                controls.setMode('translate');
                controls.attach(hit.object);
                notifySelection()
            }
        }
        else {
            controls.detach();//stop selecting
            notifySelection()
        }
        render();
        //end of pointerup event handler
    });
    return controls;
}