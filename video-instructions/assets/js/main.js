(() => {
  'use strict';

  const DATA = window.INSTRUCTIONS;
  const CFG = window.INSTRUCTIONS_CONFIG;
  if (!DATA) return;

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  const LS_KEY = 'instructionsOverride';

  /* ---------- локальные правки поверх файла (в этом браузере) ---------- */
  const readOverride = () => {
    try { return JSON.parse(localStorage.getItem(LS_KEY) || 'null'); }
    catch (e) { return null; }
  };
  const writeOverride = (data) => {
    try {
      const clean = JSON.parse(JSON.stringify(data));
      Object.keys(clean.houses || {}).forEach((hid) => {
        (clean.houses[hid].sections || []).forEach((sec) => {
          (sec.videos || []).forEach((v) => { delete v.blob; });
        });
      });
      localStorage.setItem(LS_KEY, JSON.stringify(clean));
    } catch (e) { /* хранилище недоступно */ }
  };

  const merged = () => {
    const ov = readOverride();
    const d = JSON.parse(JSON.stringify(DATA));
    if (ov && ov.houses && ov.banner) { d.houses = ov.houses; d.banner = ov.banner; }
    return d;
  };

  const findHouse = (data, id) => (data.houses && data.houses[id]) || null;

  const homePageUsage = () => {
    const t = $('#bannerTitle'), l = $('#bannerLead');
    if (t) t.textContent = DATA.banner.title;
    if (l) l.textContent = DATA.banner.lead;
  };

  /* ---------- встраивание видео ---------- */
  const videoEmbed = (v) => {
    const src = v && v.src ? v.src.trim() : '';
    const poster = v && v.poster ? v.poster.trim() : '';

    if (!src) {
      const wrap = document.createElement('div');
      wrap.className = 'vph';
      const lab = document.createElement('span');
      lab.className = 'vph__label';
      lab.textContent = 'Видео ещё не добавлено';
      const tip = document.createElement('span');
      tip.className = 'vph__tip';
      tip.textContent = 'Перетащите видео сюда из проводника (в «Управлении видео»).';
      wrap.append(lab, tip);
      return wrap;
    }

    const html = document.createElement('div');
    html.className = 'vid';

    const yt = src.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([\w-]{6,})/);
    const vk = src.match(/(?:vk\.com\/video[-0-9_]+(?:\?|$))|oid=(-?\d+)&id=(\d+)/i);

    if (yt) {
      const box = document.createElement('div');
      box.className = 'vid__box';
      const iframe = document.createElement('iframe');
      iframe.src = 'https://www.youtube-nocookie.com/embed/' + yt[1];
      iframe.title = (v && v.caption) || 'Видео-инструкция';
      iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
      iframe.allowFullscreen = true;
      iframe.loading = 'lazy';
      box.appendChild(iframe);
      html.appendChild(box);
    } else if (vk) {
      let ext = '';
      if (vk[1]) ext = 'oid=' + vk[1] + '&id=' + vk[2];
      else ext = (src.split('video_ext.php?')[1] || src.replace(/^.*vk\.com\//, 'video' ));
      const box = document.createElement('div');
      box.className = 'vid__box';
      const iframe = document.createElement('iframe');
      iframe.src = 'https://vk.com/video_ext.php?' + ext;
      iframe.title = (v && v.caption) || 'Видео-инструкция';
      iframe.allow = 'autoplay; clipboard-write; picture-in-picture; web-share';
      iframe.allowFullscreen = true;
      iframe.loading = 'lazy';
      box.appendChild(iframe);
      html.appendChild(box);
    } else if (/\.(mp4|webm|ogv|ogg|mov)(\?.*)?$/i.test(src) || /^https?:\/\/.+/i.test(src)) {
      const box = document.createElement('div');
      box.className = 'vid__box';
      const video = document.createElement('video');
      video.controls = true;
      video.preload = 'metadata';
      video.playsInline = true;
      if (poster) video.poster = poster;
      const source = document.createElement('source');
      source.src = src;
      const mime = src.match(/\.webm/i) ? 'video/webm'
        : src.match(/\.ogv|\.ogg/i) ? 'video/ogg'
        : src.match(/\.mov/i) ? 'video/quicktime'
        : 'video/mp4';
      source.type = mime;
      video.appendChild(source);
      box.appendChild(video);
      html.appendChild(box);
    } else {
      const a = document.createElement('a');
      a.className = 'vlink';
      a.href = src;
      a.target = '_blank';
      a.rel = 'noopener';
      a.textContent = src;
      html.appendChild(a);
    }

    if (v && v.caption) {
      const cap = document.createElement('p');
      cap.className = 'vid__cap';
      cap.textContent = v.caption;
      html.prepend(cap);
    }

    return html;
  };

  /* ---------- рендер списка ---------- */
  const state = { houseId: 'aframe' };

  const switchTabs = (data, active) => {
    $$('.tab[data-house]').forEach((tab) => {
      const on = tab.dataset.house === active;
      tab.classList.toggle('is-active', on);
      tab.setAttribute('aria-pressed', String(on));
    });
  };

  const renderHouse = (data, id) => {
    state.houseId = id;
    const house = findHouse(data, id);
    const shell = $('#list');
    if (!house || !shell) return;

    switchTabs(data, id);
    const nameEl = $('#houseName'), introEl = $('#houseIntro');
    if (nameEl) nameEl.textContent = house.name;
    if (introEl) introEl.textContent = house.intro;

    shell.textContent = '';
    if (!house.sections || house.sections.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'empty';
      empty.textContent = 'Видео-инструкции для этого дома пока не готовы.';
      shell.appendChild(empty);
      return;
    }

    house.sections.forEach((sec, idx) => {
      const card = document.createElement('article');
      card.className = 'card';

      const head = document.createElement('div');
      head.className = 'card__head';
      const num = document.createElement('span');
      num.className = 'card__num';
      num.textContent = String(idx + 1).padStart(2, '0');
      const title = document.createElement('h2');
      title.textContent = sec.title;
      head.append(num, title);

      const body = document.createElement('div');
      body.className = 'card__body';

      const textWrap = document.createElement('div');
      textWrap.className = 'card__text';
      textWrap.innerHTML = sec.text.join('');

      body.append(textWrap);

      if (sec.videos && (sec.videos.length || typeof sec.videos === 'object')) {
        card.classList.add('card--media');
        const media = document.createElement('div');
        media.className = 'card__media';
        if (sec.videos.length) {
          sec.videos.forEach((v) => media.appendChild(videoEmbed(v)));
        } else {
          media.appendChild(videoEmbed({ src: '', caption: '' }));
        }
        body.append(media);
      }

      if (sec.afterText && sec.afterText.length) {
        const afterWrap = document.createElement('div');
        afterWrap.className = 'card__text card__after';
        afterWrap.innerHTML = sec.afterText.join('');
        body.append(afterWrap);
      }

      card.append(head, body);
      shell.appendChild(card);
    });
  };

  /* ---------- редактор видео ---------- */
  const buildEditor = () => {
    const holder = $('#editor');
    if (!holder) return;
    if (holder.dataset.built) return;
    holder.dataset.built = '1';
    holder.textContent = '';

    const data = merged();
    const wrap = document.createElement('div');
    wrap.className = 'editor';

    Object.keys(data.houses).forEach((hid) => {
      const h = data.houses[hid];
      h.sections.forEach((sec) => {
        if (!sec.videos) return;
        const row = document.createElement('details');
        row.className = 'editor__row';
        row.open = false;

        const sum = document.createElement('summary');
        sum.textContent = h.name + ' · ' + sec.title;
        row.appendChild(sum);

        const form = document.createElement('div');
        form.className = 'editor__form';

        // Список уже добавленных видео
        const list = document.createElement('div');
        list.className = 've-list';

        const renderList = () => {
          list.textContent = '';
          (sec.videos || []).forEach((v, vi) => {
            const item = document.createElement('div');
            item.className = 've-item';

            const preview = document.createElement('div');
            preview.className = 've-preview';
            if (v.src) {
              const directSrc = (v.blob && /\.(mp4|webm|ogv|ogg|mov)$/i.test(v.src)) ? v.blob : v.src;
              if (/\.(mp4|webm|ogv|ogg|mov)(\?.*)?$/i.test(directSrc) || /^https?:\/\/.+/i.test(directSrc)) {
                const video = document.createElement('video');
                video.src = directSrc;
                video.preload = 'metadata';
                video.muted = true;
                preview.appendChild(video);
              } else {
                const link = document.createElement('a');
                link.href = v.src;
                link.target = '_blank';
                link.rel = 'noopener';
                link.textContent = v.src;
                preview.appendChild(link);
              }
            } else {
              preview.textContent = 'пусто';
            }

            const meta = document.createElement('div');
            meta.className = 've-meta';
            const cap = document.createElement('input');
            cap.type = 'text';
            cap.value = v.caption || '';
            cap.placeholder = 'Подпись (необязательно)';
            cap.addEventListener('change', () => {
              sec.videos[vi].caption = cap.value;
              writeOverride(data);
            });

            const srcLine = document.createElement('div');
            srcLine.className = 've-src';
            const src = document.createElement('input');
            src.type = 'text';
            src.value = v.src || '';
            src.placeholder = 'videos/файл.mp4 или https://…';
            src.addEventListener('change', () => {
              sec.videos[vi].src = src.value;
              writeOverride(data);
            });

            const del = document.createElement('button');
            del.type = 'button';
            del.className = 'btn btn--ghost btn--sm';
            del.textContent = 'Удалить';
            del.addEventListener('click', () => {
              sec.videos.splice(vi, 1);
              writeOverride(data);
              renderList();
            });
            srcLine.append(src, del);
            meta.append(cap, srcLine);
            item.append(preview, meta);
            list.appendChild(item);
          });
        };
        renderList();

        // Ссылка вручную
        const manual = document.createElement('div');
        manual.className = 've-add';
        const manualInput = document.createElement('input');
        manualInput.type = 'url';
        manualInput.placeholder = 'Вставить ссылку: https://…  или  videos/файл.mp4';
        manualInput.referrerPolicy = 'no-referrer';
        const addBtn = document.createElement('button');
        addBtn.type = 'button';
        addBtn.className = 'btn btn--ghost btn--sm';
        addBtn.textContent = 'Добавить';
        addBtn.addEventListener('click', () => {
          const val = manualInput.value.trim();
          if (!val) return;
          sec.videos.push({ src: val, poster: '', caption: '' });
          manualInput.value = '';
          writeOverride(data);
          renderList();
        });
        manual.append(manualInput, addBtn);

        // Зона перетаскивания файлов из проводника
        const drop = document.createElement('div');
        drop.className = 've-drop';
        const dropLabel = document.createElement('div');
        dropLabel.className = 've-drop__label';
        dropLabel.textContent = 'Перетащите видео сюда из проводника';
        const dropTip = document.createElement('div');
        dropTip.className = 've-drop__tip';
        dropTip.textContent = 'Файл попадёт в папку videos/ сайта. После «Скопировать videos.js» пришлите его мне, чтобы вписать насовсем.';
        drop.append(dropLabel, dropTip);

        const fileInput = document.createElement('input');
        fileInput.type = 'file';
        fileInput.accept = 'video/*';
        fileInput.multiple = true;
        fileInput.hidden = true;
        drop.addEventListener('click', () => fileInput.click());
        fileInput.addEventListener('change', () => {
          if (fileInput.files.length) {
            Array.from(fileInput.files).forEach((f) => addDroppedFile(data, sec, f));
            fileInput.value = '';
            writeOverride(data);
            renderList();
          }
        });

        ['dragenter', 'dragover'].forEach((ev) => {
          drop.addEventListener(ev, (e) => {
            e.preventDefault();
            drop.classList.add('is-over');
          });
        });
        ['dragleave', 'drop'].forEach((ev) => {
          drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove('is-over'); });
        });
        drop.addEventListener('drop', (e) => {
          e.preventDefault();
          const fs = e.dataTransfer && e.dataTransfer.files;
          if (fs && fs.length) {
            Array.from(fs).forEach((f) => addDroppedFile(data, sec, f));
            writeOverride(data);
            renderList();
          }
        });

        form.append(list, manual, drop, fileInput);
        row.appendChild(form);
        wrap.appendChild(row);
      });
    });

    const footer = document.createElement('div');
    footer.className = 'editor__foot';
    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'btn btn--ghost';
    copyBtn.textContent = 'Скопировать обновлённый videos.js';
    copyBtn.addEventListener('click', () => copyData());
    const hint = document.createElement('p');
    hint.className = 'note';
    hint.textContent = 'Скопированный код пришлите в MultiTool — я впишу ссылки в файл videos.js, и видео откроется у всех посетителей.';
    footer.append(copyBtn, hint);

    holder.append(wrap, footer);
  };

  /* Перетащенный файл из проводника → пункт видео.
     src кладём пути videos/имя.mp4, а локальное превью держим через объектный
     URL в поле blob (работает в текущей сессии). Настоящий файл должен лежать
     в папке videos/ сайта, иначе посетители его не увидят. */
  const addDroppedFile = (data, sec, file) => {
    void data;
    if (!file || !file.type || file.type.indexOf('video/') !== 0) {
      prompt('Похоже, это не видеофайл. Можете скопировать имя файла и вставить его в поле ссылки:', file && file.name ? 'videos/' + file.name : '');
      return;
    }
    sec.videos.push({
      src: 'videos/' + file.name,
      poster: '',
      caption: '',
      blob: URL.createObjectURL(file)
    });
  };

  const copyData = async () => {
    const data = merged();
    // blob — объектный URL для превью в текущей сессии, в файл он не должен попадать
    Object.keys(data.houses).forEach((hid) => {
      (data.houses[hid].sections || []).forEach((sec) => {
        (sec.videos || []).forEach((v) => { delete v.blob; });
      });
    });
    const code =
      '/* Обновлённый videos.js — перешлите этот блок в MultiTool */\n' +
      'window.INSTRUCTIONS = ' + JSON.stringify(data, null, 2) + ';';
    try {
      await navigator.clipboard.writeText(code);
      const hint = $('#copyHint');
      if (hint) { hint.hidden = false; setTimeout(() => { hint.hidden = true; }, 2500); }
    } catch (e) {
      prompt('Скопируйте код вручную:', code);
    }
  };

  /* ---------- контакты подвала и поля видео ---------- */
  const initAdmin = () => {
    if (CFG && CFG.phoneText && $('#phoneLink')) {
      $('#phoneLink').textContent = CFG.phoneText;
      $('#phoneLink').href = 'tel:' + CFG.phoneRaw;
    }
    if (CFG && CFG.legalName) {
      const n = $('#legalName');
      if (n) {
        n.textContent = CFG.legalName + ', ';
        n.hidden = false;
      }
    }
    const phonesBox = $('#phones');
    if (phonesBox && CFG && CFG.phones && CFG.phones.length) {
      CFG.phones.forEach((p) => {
        const a = document.createElement('a');
        a.className = 'foot__phone';
        a.href = 'tel:' + p.raw;
        const num = document.createElement('span');
        num.textContent = p.text;
        const who = document.createElement('i');
        who.textContent = p.name;
        a.append(num, who);
        phonesBox.appendChild(a);
      });
    }

    buildEditor();
  };

  /* ---------- инициализация ---------- */
  homePageUsage();
  initAdmin();

  // вкладки домов
  const tabs = $$('.tab[data-house]');
  tabs.forEach((t) => t.addEventListener('click', () => renderHouse(merged(), t.dataset.house)));

  renderHouse(merged(), state.houseId);
})();