(() => {
  const cases = [...document.querySelectorAll('[data-reader-case]')];
  const index = document.querySelector('#case-studies');

  const overview = document.querySelector('[data-hub-overview]');
  const gallery = overview?.querySelector('.work-films');
  gallery?.addEventListener('play', event => {
    // the silent loops have no controls and may run together
    if (!(event.target instanceof HTMLVideoElement) || !event.target.controls) return;
    gallery.querySelectorAll('video[controls]').forEach(video => {
      if (video !== event.target) video.pause();
    });
  }, true);

  const picker = overview?.querySelector('.campaign-picker');
  if (picker) {
    const buttons = [...picker.querySelectorAll('button')];
    function pick(active) {
      for (const button of buttons) {
        const panel = document.getElementById(button.getAttribute('aria-controls'));
        panel.hidden = button !== active;
        button.setAttribute('aria-pressed', String(!panel.hidden));
        if (panel.hidden) panel.querySelector('video')?.pause();
      }
    }
    for (const button of buttons) button.addEventListener('click', () => pick(button));
    pick(buttons[0]);
    picker.hidden = false;
  }

  function showDestination(moveFocus) {
    const target = document.getElementById(location.hash.slice(1));
    const selected = target?.closest('[data-reader-case]');
    if (overview) {
      if (selected && !overview.hidden) gallery?.querySelectorAll('video').forEach(video => video.pause());
      overview.hidden = Boolean(selected);
    }
    for (const section of cases) {
      if (section !== selected && !section.hidden) {
        section.querySelectorAll('video').forEach(video => video.pause());
      }
      section.hidden = section !== selected;
    }
    if (!target || (!selected && target !== index && !overview?.contains(target))) return;
    const disclosure = target.closest('details');
    if (disclosure) disclosure.open = true;
    requestAnimationFrame(() => {
      if (moveFocus) {
        const focusTarget = target.querySelector(':scope > h3, :scope > summary') || selected || target;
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
