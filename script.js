import { preloadImages, hideLoadingScreen } from './preloader.js';
import { scene, camera, renderer, render, setCanvasOrientation } from './setup.js';
import { addLights } from './lights.js';
import { addBackground, setBackgroundImage, setBackgroundSaturation } from './background.js';
import { setupControls } from './controls.js';
import { createManager } from './manager.js';
import { updateShape } from './shapes.js';
import { updateText, FONTS } from './text.js';

const ALL_IMAGES = [
  './Images/IMG_SKELE.png',
  './Images/IMG_GLORB.png',
  './Images/IMG.EIN.png',
  './Images/IMG_GRASS.png',
  './Images/IMG_SHARK.png',
  './Images/IMG_CASTLE.png',
  './Images/IMG_PALM.png',
  './Images/IMG_NEBULA.png',
  './Backgrounds/BG_SKY.png',
  './Backgrounds/BG_SPACE.png',
  './Backgrounds/BG_ROOM.png',
  './Backgrounds/BG_GRID.png',
  './Backgrounds/BG_PLAINS2.jpg',
];

// 1. GRAB HTML ELEMENTS
const barEl = document.getElementById('loading-bar');
const statusEl = document.getElementById('loading-status');

const panel = document.getElementById('selection-panel');
const panelTitle = document.getElementById('panel-title');
const shapeControls = document.getElementById('shape-controls');
const colorSlider = document.getElementById('shape-color-slider');
const sizeSlider = document.getElementById('shape-size-slider');
const menuButtons = document.querySelectorAll('.menu-btn');
const subMenus = document.querySelectorAll('.sub-menu');

const textInput = document.getElementById('text-input');
const btnTextFont = document.getElementById('btn-text-font');

const colorRow = colorSlider.closest('label');
const styleButtons = document.getElementById('shape-style-buttons');

let isLandscape = false;
const orientationBtn = document.getElementById('btn-orientation');

let currentFontIndex = 0;

// 2. SELECTION CALLBACK
function handleSelectionChange(selectedObject) {
  subMenus.forEach((menu) => (menu.style.display = 'none'));

  if (!selectedObject) {
    panel.style.display = 'none';
    return;
  }

  panel.style.display = 'block';
  const type = selectedObject.userData.type || 'item';
  panelTitle.textContent = `Edit ${type.toUpperCase()}`;

  const menuMap = {
    shape: 'sub-shapes',
    image: 'sub-images',
    text: 'sub-text',
  };

  const matchingMenuId = menuMap[type];
  if (matchingMenuId) {
    document.getElementById(matchingMenuId).style.display = 'block';
  }

  if (type === 'shape' || type === 'text') {
    shapeControls.style.display = 'block';
    if (colorRow) colorRow.style.display = '';
    if (styleButtons) styleButtons.style.display = '';
    colorSlider.value = selectedObject.userData.hue ?? 240;
    sizeSlider.value = selectedObject.scale.x;
  } else if (type === 'image') {
    shapeControls.style.display = 'block';
    if (colorRow) colorRow.style.display = 'none';
    if (styleButtons) styleButtons.style.display = 'none';
    sizeSlider.value = selectedObject.userData.baseScale ?? selectedObject.scale.x;
  } else {
    shapeControls.style.display = 'none';
  }

  if (type === 'text') {
    textInput.value = selectedObject.userData.message;
    currentFontIndex = selectedObject.userData.fontIndex;
    btnTextFont.textContent = `Font: ${FONTS[currentFontIndex].name}`;
  }
}

function wireUI(controls, manager) {
  const publishBtn = document.getElementById('btn-publish-library');
  const nameInput = document.getElementById('publisher-name-input');
  const publishStatusEl = document.getElementById('publish-status');

  if (publishBtn && nameInput) {
    publishBtn.addEventListener('click', async () => {
      const name = nameInput.value.trim();
      if (!name) {
        if (publishStatusEl) publishStatusEl.textContent = 'Enter your name first.';
        return;
      }

      const selectedObject = controls.object;
      if (selectedObject) controls.detach();
      render();

      const image = captureSmallJpeg(renderer, 640, 0.72);

      if (selectedObject) {
        controls.attach(selectedObject);
        render();
      }

      publishBtn.disabled = true;
      if (publishStatusEl) publishStatusEl.textContent = 'Publishing...';

      try {
        const res = await fetch('/posts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, image }),
        });
        const data = await res.json();

        if (!res.ok) {
          if (publishStatusEl) publishStatusEl.textContent = data.error || 'Could not publish.';
        } else {
          nameInput.value = '';
          if (publishStatusEl) {
            publishStatusEl.innerHTML = 'Published! <a href="./library.html">View Library</a>';
          }
        }
      } catch (err) {
        console.error('Publish failed:', err);
        if (publishStatusEl) publishStatusEl.textContent = 'Error publishing.';
      } finally {
        publishBtn.disabled = false;
      }
    });
  }

  // 4. TOP ACTION BUTTONS
  document.getElementById('btn-add-text').addEventListener('click', () => {
    manager.spawnText({
      message: textInput.value || 'GLORB',
      fontIndex: currentFontIndex,
      hue: Number(colorSlider.value),
    });
  });

  document.getElementById('btn-delete').addEventListener('click', () => {
    manager.deleteSelected();
  });

  document.getElementById('btn-duplicate').addEventListener('click', () => {
    manager.duplicateSelected();
  });

  document.getElementById('btn-export').addEventListener('click', () => {
    const selectedObject = controls.object;
    if (selectedObject) controls.detach();

    render();

    const dataURL = renderer.domElement.toDataURL('image/png');
    const link = document.createElement('a');
    link.download = 'GLORBCREATION.png';
    link.href = dataURL;
    link.click();

    if (selectedObject) {
      controls.attach(selectedObject);
      render();
    }
  });

  // INSTRUCTIONS MODAL
  const instructionsModal = document.getElementById('instructions-modal');
  const btnInstructions = document.getElementById('btn-instructions');
  const btnCloseInstructions = document.getElementById('btn-close-instructions');

  function openInstructions() {
    if (instructionsModal) instructionsModal.style.display = 'flex';
  }

  function closeInstructions() {
    if (instructionsModal) instructionsModal.style.display = 'none';
  }

  btnInstructions?.addEventListener('click', openInstructions);
  btnCloseInstructions?.addEventListener('click', closeInstructions);

  instructionsModal?.addEventListener('click', (e) => {
    if (e.target === instructionsModal) closeInstructions();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && instructionsModal?.style.display !== 'none') {
      closeInstructions();
    }
  });

  // 5. SHARED INSPECTOR CONTROLS (Shapes & Text)
  colorSlider.addEventListener('input', (e) => {
    const selected = controls.object;
    if (!selected) return;
    const hue = Number(e.target.value);

    if (selected.userData.type === 'shape') {
      updateShape(selected, { hue });
      render();
    } else if (selected.userData.type === 'text') {
      updateText(selected, { hue });
    }
  });

  document.querySelectorAll('#shape-style-buttons button').forEach((btn) => {
    btn.addEventListener('click', () => {
      const selected = controls.object;
      if (!selected) return;
      const style = btn.dataset.style;

      if (selected.userData.type === 'shape') {
        updateShape(selected, { style });
        render();
      } else if (selected.userData.type === 'text') {
        updateText(selected, { style });
      }
    });
  });

  sizeSlider.addEventListener('input', (e) => {
    const selected = controls.object;
    if (!selected) return;
    const s = Number(e.target.value);

    if (selected.userData.type === 'shape' || selected.userData.type === 'text') {
      selected.scale.set(s, s, s);
      render();
    } else if (selected.userData.type === 'image') {
      const aspect = selected.userData.aspect ?? 1;
      selected.userData.baseScale = s;
      selected.scale.set(aspect * s, s, 1);
      render();
    }
  });

  // 6. SHAPE & IMAGE SUB-MENUS
  document.querySelectorAll('#sub-shapes button[data-shape]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const shapeType = btn.dataset.shape;
      const selected = controls.object;

      if (selected && selected.userData.type === 'shape') {
        updateShape(selected, { shapeType });
        render();
      } else {
        manager.spawnCube({ shapeType });
      }
    });
  });

  document.querySelectorAll('.image-preset-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      manager.spawnImage({ src: btn.dataset.src });
    });
  });

  // 7. TEXT SUB-MENU
  textInput.addEventListener('input', (e) => {
    const selected = controls.object;
    if (selected && selected.userData.type === 'text') {
      updateText(selected, { message: e.target.value });
    }
  });

  btnTextFont.addEventListener('click', () => {
    currentFontIndex = (currentFontIndex + 1) % FONTS.length;
    btnTextFont.textContent = `Font: ${FONTS[currentFontIndex].name}`;

    const selected = controls.object;
    if (selected && selected.userData.type === 'text') {
      updateText(selected, { fontIndex: currentFontIndex });
    }
  });

  // 8. BACKGROUND SUB-MENU
  document.querySelectorAll('#sub-backgrounds button[data-bg]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setBackgroundImage(btn.dataset.bg);
    });
  });

  document.getElementById('bg-saturation-slider').addEventListener('input', (e) => {
    setBackgroundSaturation(Number(e.target.value));
  });

  // 9. TOP MENU TOGGLING
  menuButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetMenu = document.getElementById(btn.dataset.target);
      const isOpen = targetMenu.style.display === 'block';

      subMenus.forEach((menu) => (menu.style.display = 'none'));

      if (!isOpen) {
        targetMenu.style.display = 'block';
      }
    });
  });

  // 10. CLICK OUTSIDE CANVAS / MENUS TO DESELECT
  window.addEventListener('pointerdown', (event) => {
    if (!controls.object) return;

    if (
      event.target === renderer.domElement ||
      event.target.closest('#menu-wrapper') ||
      event.target.closest('#selection-panel') ||
      event.target.closest('#temp-buttons') ||
      event.target.closest('#canvas-actions') ||
      event.target.closest('#instructions-modal')
    ) {
      return;
    }

    controls.detach();
    handleSelectionChange(null);
    render();
  });

  orientationBtn?.addEventListener('click', () => {
    isLandscape = !isLandscape;
    orientationBtn.textContent = isLandscape
      ? 'Orientation: Landscape'
      : 'Orientation: Portrait';
    setCanvasOrientation(isLandscape);
  });
}

function captureSmallJpeg(renderer, maxWidth = 640, quality = 0.72) {
  const sourceCanvas = renderer.domElement;
  const scale = Math.min(1, maxWidth / sourceCanvas.width);
  const targetWidth = Math.max(1, Math.round(sourceCanvas.width * scale));
  const targetHeight = Math.max(1, Math.round(sourceCanvas.height * scale));

  const tempCanvas = document.createElement('canvas');
  tempCanvas.width = targetWidth;
  tempCanvas.height = targetHeight;

  const ctx = tempCanvas.getContext('2d');
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, targetWidth, targetHeight);
  ctx.drawImage(sourceCanvas, 0, 0, targetWidth, targetHeight);

  return tempCanvas.toDataURL('image/jpeg', quality);
}

async function startApp() {
  try {
    await preloadImages(ALL_IMAGES, (ratio, loaded, total) => {
      if (barEl) barEl.style.width = `${Math.round(ratio * 100)}%`;
      if (statusEl) statusEl.textContent = `${loaded} / ${total}`;
    });

    addLights(scene);
    addBackground(scene, renderer, camera);

    const controls = setupControls(scene, camera, renderer, handleSelectionChange);
    const manager = createManager(scene, renderer, camera, controls, handleSelectionChange);

    wireUI(controls, manager);
    render();
  } catch (err) {
    console.error('Startup error:', err);
  } finally {
    hideLoadingScreen();
  }
}

startApp();