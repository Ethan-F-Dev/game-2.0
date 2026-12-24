// src/ui/pages/MainPage.js — Main page DOM builder from THEME config

export function createMainPage({ container, theme, onMenuClick }) {
  const { title, menu } = theme;
  container.innerHTML = '';

  const h1 = document.createElement('h1');
  h1.className = 'title-main';
  h1.appendChild(document.createTextNode(`${title.main} `));

  const versionSpan = document.createElement('span');
  versionSpan.className = title.versionStyle === 'neon' ? 'title-version neon' : 'title-version';
  versionSpan.textContent = title.version;
  h1.appendChild(versionSpan);

  if (title.subtitle && title.subtitleOnOwnLine === false) {
    h1.appendChild(document.createTextNode(' '));
    const subInline = document.createElement('span');
    subInline.className = 'title-subtitle';
    subInline.textContent = title.subtitle;
    h1.appendChild(subInline);
  }
  container.appendChild(h1);

  if (title.subtitle && title.subtitleOnOwnLine !== false) {
    const sub = document.createElement('p');
    sub.className = 'title-subtitle';
    sub.textContent = title.subtitle;
    container.appendChild(sub);
  }

  const menuWrap = document.createElement('div');
  menuWrap.className = 'menu-items';

  const handlers = [];
  for (const item of menu.items) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = item.enabled ? 'menu-btn' : 'menu-btn disabled';
    btn.dataset.menu = item.id;
    btn.disabled = !item.enabled;
    btn.textContent = item.enabled ? item.label : `${item.label} (soon)`;

    const handler = () => {
      if (btn.disabled) return;
      if (typeof onMenuClick === 'function') {
        onMenuClick(btn.dataset.menu);
      }
    };
    btn.addEventListener('click', handler);
    handlers.push({ btn, handler });
    menuWrap.appendChild(btn);
  }
  container.appendChild(menuWrap);

  return {
    root: container,
    destroy() {
      for (const { btn, handler } of handlers) {
        btn.removeEventListener('click', handler);
      }
      container.innerHTML = '';
    },
  };
}