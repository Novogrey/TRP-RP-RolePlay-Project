(() => {
  const launch = document.getElementById('livery-paint-open');
  const status = document.getElementById('livery-paint-launch-status');
  const scriptUrl = document.currentScript.src;
  const paint = window.TrpLiveryPaint ??= {};
  const resources = new Map();
  let loading = false;

  function load(file) {
    if (resources.has(file)) return resources.get(file);
    const task = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = new URL(`${file}?v=20261204h`, scriptUrl);
      script.onload = resolve;
      script.onerror = () => {
        script.remove();
        reject(new Error(`Could not load ${file}`));
      };
      document.head.append(script);
    }).catch(error => {
      resources.delete(file);
      throw error;
    });
    resources.set(file, task);
    return task;
  }

  function english() {
    return (window.TrpSiteSettings?.getPreferences().language || document.documentElement.lang) === 'en';
  }

  function localize() {
    launch.textContent = english() ? 'Edit image' : 'Редактировать изображение';
  }

  launch.addEventListener('click', async () => {
    if (loading) return;
    if (!paint.open) {
      loading = true;
      launch.setAttribute('aria-busy', 'true');
      status.textContent = english() ? 'Opening the editor…' : 'Открываем редактор…';
    }
    try {
      if (!paint.open) {
        await Promise.all([
          load('livery-paint-engine.js'), load('livery-paint-interface.js'),
          load('livery-paint-fonts.js'), load('livery-paint-slots.js')
        ]);
        await load('livery-paint.js');
      }
      paint.open();
      status.textContent = '';
    } catch (error) {
      status.textContent = english()
        ? 'Could not open the image editor. Select Edit image to try again.'
        : 'Редактор не загрузился. Нажмите «Редактировать изображение», чтобы повторить.';
      console.error(error);
    } finally {
      loading = false;
      launch.removeAttribute('aria-busy');
    }
  });
  window.addEventListener('trp-site-settings-change', localize);
  localize();
})();
