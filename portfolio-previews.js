// Silent preview loops. They load near the screen, play while visible and stop when
// scrolled away. Reduced motion and data saver keep the still image.
(() => {
  const loops = [...document.querySelectorAll('video[data-loop]')];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData;
  if (!still && 'IntersectionObserver' in window) {
    // Safari can refuse every silent video (iPhone Low Power Mode, or its own setting).
    // It still moves the same file as a picture, so then a picture goes over the video.
    let blocked = false;
    const visible = new Set(), pictures = new Map();
    function picture(video) {
      let image = pictures.get(video);
      if (!image) {
        image = new Image();
        image.alt = '';
        image.setAttribute('aria-hidden', 'true');
        image.className = 'loop-picture';
        image.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;max-height:none;margin:0;border-radius:0;object-fit:cover;object-position:' + getComputedStyle(video).objectPosition + ';opacity:1;transform:none;pointer-events:none';
        image.onload = () => { if (visible.has(video)) video.after(image); };
        image.src = video.dataset.loop;
        pictures.set(video, image);
      } else if (image.complete && image.naturalWidth) video.after(image);
    }
    function start(video) {
      if (blocked) return picture(video);
      if (!video.src) video.src = video.dataset.loop;
      video.play().catch(error => {
        if (error.name !== 'NotAllowedError') return;
        blocked = true;
        visible.forEach(picture);
      });
    }
    const observer = new IntersectionObserver(entries => entries.forEach(({isIntersecting, target}) => {
      if (isIntersecting) { visible.add(target); return start(target); }
      visible.delete(target);
      target.pause();
      pictures.get(target)?.remove();
    }), {threshold: 0.35});
    loops.forEach(video => observer.observe(video));
  }

  document.querySelectorAll('.clip-play').forEach(button => button.addEventListener('click', () => {
    const player = button.parentElement.querySelector('video[controls]');
    button.remove();
    player.focus({preventScroll: true});
    player.play().catch(() => {});
  }));

  // one player at a time
  document.addEventListener('play', event => {
    if (!event.target.controls) return;
    document.querySelectorAll('video[controls]').forEach(video => { if (video !== event.target) video.pause(); });
  }, true);
})();
