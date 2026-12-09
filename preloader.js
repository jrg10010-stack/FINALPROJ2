export function preloadImages(urls, onProgress) {
  const uniqueUrls = [...new Set(urls.filter(Boolean))];
  const total = uniqueUrls.length;
  let loaded = 0;

  if (total === 0) {
    onProgress?.(1, 0, 0);
    return Promise.resolve([]);
  }

  onProgress?.(0, 0, total);

  const tasks = uniqueUrls.map((url) => {
    return new Promise((resolve) => {
      const img = new Image();
      // Helps if you later load any CORS-enabled external URLs
      if (/^https?:\/\//i.test(url)) {
        img.crossOrigin = 'anonymous';
      }

      const finish = (ok) => {
        loaded += 1;
        onProgress?.(loaded / total, loaded, total, url, ok);
        resolve({ url, ok, img });
      };

      img.onload = () => {
        if (typeof img.decode === 'function') {
          img.decode().then(() => finish(true)).catch(() => finish(true));
        } else {
          finish(true);
        }
      };

      img.onerror = () => {
        console.warn(`Preloader failed to load image: ${url}`);
        finish(false);
      };

      img.src = url;
    });
  });

  return Promise.all(tasks);
}

export function hideLoadingScreen() {
  const screen = document.getElementById('loading-screen');
  if (screen) {
    screen.classList.add('is-done');
  }
}