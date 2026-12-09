(() => {
  const cases = [...document.querySelectorAll('[data-reader-case]')];
  const index = document.querySelector('#case-studies');
  const map = document.querySelector('#site-map details');

  function showDestination(moveFocus) {
    const target = document.getElementById(location.hash.slice(1));
    if (map && target?.id === 'site-map') map.open = true;
    const selected = target?.closest('[data-reader-case]');
    for (const section of cases) {
      if (section !== selected && !section.hidden) {
        section.querySelectorAll('video').forEach(video => video.pause());
      }
      section.hidden = section !== selected;
    }
    if (!selected && target !== index && target?.id !== 'site-map') return;
    if (!target) return;
    requestAnimationFrame(() => {
      if (moveFocus) {
        const focusTarget = selected || target.querySelector('summary, h2') || target;
        if (!focusTarget.hasAttribute('tabindex')) focusTarget.tabIndex = -1;
        focusTarget.focus({preventScroll: true});
      }
      target.scrollIntoView({block: 'start'});
    });
  }

  for (const section of cases) {
    const select = section.querySelector('.reader-tools select');
    select.parentElement.hidden = false;
    select.addEventListener('change', () => {
      const key = select.value;
      select.value = section.dataset.readerCase;
      location.hash = 'case-' + key;
    });
  }

  showDestination(false);
  window.addEventListener('hashchange', () => showDestination(true));

  // Links still open their original assets when native dialogs are unavailable.
  if (!window.HTMLDialogElement) return;
  const dialog = document.createElement('dialog');
  dialog.className = 'media-preview';
  dialog.innerHTML = '<header><h2></h2><button type="button" aria-label="Close preview">Close ×</button></header><div class="preview-content"></div>';
  dialog.setAttribute('aria-label', 'Media preview');
  const heading = dialog.querySelector('h2');
  const content = dialog.querySelector('.preview-content');
  const close = dialog.querySelector('button');
  let trigger;
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => {
    content.replaceChildren();
    trigger?.focus({preventScroll: true});
  });

  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a[href]');
    if (!link || dialog.contains(link)) return;
    const url = new URL(link.href);
    const imageLink = url.origin === location.origin && /\.(jpg|jpeg|png|webp)$/i.test(url.pathname);
    const videoID = url.hostname === 'www.youtube.com' && url.pathname === '/watch' && url.searchParams.get('v');
    if (!imageLink && !(videoID && /^[\w-]{11}$/.test(videoID))) return;
    event.preventDefault();
    trigger = link;
    heading.textContent = link.querySelector('img')?.alt || (imageLink ? 'Image' : 'Film');
    if (imageLink) {
      const image = document.createElement('img');
      image.src = url.href;
      image.alt = heading.textContent;
      content.replaceChildren(image);
    } else {
      const frame = document.createElement('iframe');
      frame.title = heading.textContent;
      frame.src = 'https://www.youtube-nocookie.com/embed/' + videoID;
      frame.allow = 'fullscreen; picture-in-picture; encrypted-media';
      frame.allowFullscreen = true;
      const original = document.createElement('a');
      original.href = url.href;
      original.textContent = 'Watch on YouTube ↗';
      content.replaceChildren(frame, original);
    }
    if (!dialog.isConnected) document.body.append(dialog);
    dialog.showModal();
    close.focus();
  });
})();
