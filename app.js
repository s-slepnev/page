(function () {
  const IDS = ['essays', 'builds', 'contact'];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const main = document.getElementById('main');
  const links = {};
  const panels = {};

  let current = null;
  let touched = false;
  let restoring = false;

  const labels = {};
  const saved = {};

  const grow = (id) => {
    const link = links[id];
    if (saved[id]) return;
    const w = window.Planets.box(id);
    const pad = 12;
    const left = Math.min(link.offsetLeft, w.x - pad);
    const top = Math.min(link.offsetTop, w.y - pad);
    const right = Math.max(link.offsetLeft + link.offsetWidth, w.x + w.w + pad);
    const bottom = Math.max(link.offsetTop + link.offsetHeight, w.y + w.h + pad);
    saved[id] = { left: link.style.left, top: link.style.top, width: link.style.width, height: link.style.height };
    link.style.left = `${left}px`;
    link.style.top = `${top}px`;
    link.style.width = `${right - left}px`;
    link.style.height = `${bottom - top}px`;
    link.style.borderRadius = '0';
    link.style.zIndex = '2';
  };

  const shrink = (id) => {
    const s = saved[id];
    if (!s) return;
    const link = links[id];
    Object.assign(link.style, s, { borderRadius: '', zIndex: '' });
    saved[id] = null;
  };

  const morph = (id, on, instant) => {
    labels[id].classList.toggle('off', on);
    return window.Planets.morph(id, on, instant);
  };

  const resetPlanets = () =>
    IDS.forEach((id) => {
      shrink(id);
      morph(id, false, true);
    });

  const show = (id) => {
    const panel = panels[id];
    current = id;
    main.inert = true;
    document.body.classList.add('panel-open');
    resetPlanets();
    panel.hidden = false;
    if (reduced.matches) {
      panel.classList.add('open');
    } else {
      void panel.offsetWidth;
      panel.classList.add('open');
    }
    panel.querySelector('h2').focus({ preventScroll: true });
  };

  const hide = (restoreFocus) => {
    const panel = panels[current];
    const link = links[current];
    current = null;
    panel.classList.remove('open');
    panel.hidden = true;
    panel.scrollTop = 0;
    main.inert = false;
    document.body.classList.remove('panel-open');
    resetPlanets();
    if (restoreFocus) {
      restoring = true;
      link.focus({ preventScroll: true });
      restoring = false;
    }
  };

  const render = () => {
    const id = location.hash.slice(1);
    if (id === current) return;
    if (!panels[id]) {
      if (current) hide(true);
      return;
    }
    if (current) hide(false);
    show(id);
  };

  const dismiss = () => {
    history.pushState(null, '', location.pathname + location.search);
    render();
  };

  IDS.forEach((id) => {
    const link = document.getElementById(`planet-${id}`);
    const panel = document.getElementById(`panel-${id}`);
    links[id] = link;
    labels[id] = document.querySelector(`.label[data-for="${id}"]`);
    panels[id] = panel;

    link.addEventListener('pointerdown', (e) => {
      touched = e.pointerType === 'touch';
    });
    link.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'touch') return;
      morph(id, true);
      grow(id);
    });
    link.addEventListener('pointerleave', (e) => {
      if (e.pointerType === 'touch') return;
      shrink(id);
      morph(id, false);
    });
    link.addEventListener('focus', () => {
      if (!restoring) morph(id, true);
    });
    link.addEventListener('blur', () => morph(id, false));
    link.addEventListener('click', (e) => {
      if (!touched) return;
      touched = false;
      e.preventDefault();
      morph(id, true).then((p) => {
        if (p === 1) location.hash = id;
      });
    });

    panel.querySelector('.back').addEventListener('click', dismiss);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && current) dismiss();
  });

  window.addEventListener('hashchange', render);
  render();
})();

document.addEventListener('click', (e) => {
  const m = e.target.closest('a.mail');
  if (!m) return;
  e.preventDefault();
  const r = (t) => t.split('').reverse().join('');
  location.href = 'mailto:' + r(m.dataset.u) + '@' + r(m.dataset.d);
});
