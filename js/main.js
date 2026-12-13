(() => {
  'use strict';

  /* ------------------------------------------------------------------------
     Configuration
     ------------------------------------------------------------------------ */
  const CONFIG = Object.freeze({
    audioSrc: 'assets/musica.mp3',
    volume: 0.9,
    fadeMs: 1200,

    // Optional reply button. Country code + number, digits only (e.g. "573001234567").
    whatsapp: '',
    whatsappMessage: 'Hola, vi tu detalle 🙂'
  });

  const MESSAGES = Object.freeze({
    idle: 'Toque la taza, le puse música.',
    playing: 'La música también es para usted. · Toque para pausar',
    error: 'No se pudo reproducir el audio'
  });

  /* ------------------------------------------------------------------------
     Elements
     ------------------------------------------------------------------------ */
  const page = document.getElementById('page');
  const cup = document.getElementById('cup');
  const hint = document.getElementById('hint');
  const reply = document.getElementById('reply');

  const audio = new Audio(CONFIG.audioSrc);
  audio.loop = true;
  audio.preload = 'auto';

  let fadeFrame = null;
  let fadeResolve = null;
  let busy = false;
  const mini = document.getElementById('mini-player');

  /* ------------------------------------------------------------------------
     Audio helpers
     ------------------------------------------------------------------------ */
  function fadeVolume(target, duration) {
    cancelAnimationFrame(fadeFrame);
    if (fadeResolve) fadeResolve();

    const from = audio.volume;
    const start = performance.now();

    return new Promise((resolve) => {
      fadeResolve = resolve;
      const step = (now) => {
        const progress = Math.min((now - start) / duration, 1);
        audio.volume = from + (target - from) * progress;

        if (progress < 1) {
          fadeFrame = requestAnimationFrame(step);
        } else {
          fadeResolve = null;
          resolve();
        }
      };
      fadeFrame = requestAnimationFrame(step);
    });
  }

  function render(isPlaying) {
    page.classList.toggle('is-playing', isPlaying);
    cup.setAttribute('aria-pressed', String(isPlaying));
    cup.setAttribute('aria-label', isPlaying ? 'Pausar canción' : 'Reproducir canción');
    hint.textContent = isPlaying ? MESSAGES.playing : MESSAGES.idle;
    mini.setAttribute("aria-pressed", String(isPlaying));
    document.getElementById("mini-icon").textContent = isPlaying ? "Ⅱ" : "▶";
    document.getElementById("mini-text").textContent = isPlaying ? "Pausar" : "Escuchar";
  }

  async function play() {
    try {
      audio.volume = 0;
      await audio.play();
      render(true);
      fadeVolume(CONFIG.volume, CONFIG.fadeMs);
    } catch (error) {
      hint.textContent = MESSAGES.error;
    }
  }

  async function pause() {
    render(false);
    await fadeVolume(0, CONFIG.fadeMs / 2);
    audio.pause();
  }

  /* ------------------------------------------------------------------------
     Events
     ------------------------------------------------------------------------ */
  async function toggle() {
    if (busy) return;
    busy = true;
    try { await (audio.paused ? play() : pause()); } finally { busy = false; }
  }
  cup.addEventListener('click', toggle);
  mini.addEventListener('click', toggle);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => { mini.hidden = entry.isIntersecting; }).observe(cup);
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add('visible'); observer.unobserve(entry.target); }
    }), { threshold: .08 });
    document.querySelectorAll('.chapter:not([hidden])').forEach(el => { el.classList.add('reveal-ready'); observer.observe(el); });
  }
  audio.addEventListener('error', () => {
    hint.textContent = MESSAGES.error;
  });

  // Pause quietly if the visitor leaves the tab.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && !audio.paused) {
      audio.pause();
      render(false);
    }
  });


  render(false);
  const notes = [
    ['Esos ojitos…','Tiene unos ojos demasiado lindos, señorita. Y una sonrisa que tampoco ayuda mucho a disimular lo preciosa que me parece. ¿Cómo hace uno para no quedarse mirándola?'],
    ['No es solo lo bonita','Me gustan sus ocurrencias, su humor y esa forma suya de hablar de las cosas que le gustan. Hasta cuando me corrige lo del café, jajaja. De lo poquito que conozco de usted, hay algo que me encanta.'],
    ['Me da curiosidad usted','No sé qué canción escucha cuando está feliz, qué cosas la hacen reír hasta que le duela la barriga o de qué podría hablar durante horas. Y justamente eso me da curiosidad. Me gusta lo que conozco de usted y me gustaría conocer un poquito más.'],
    ['Una última cosita','No necesitaba una fecha especial. Me dieron ganas de hacerle algo bonito a alguien que me parece muy bonita. Así de sencillo. Aunque, si además logré sonrojarla un poquito… mejor todavía. — Johan']
  ];
  const dialog = document.getElementById('note');
  const seen = new Set();
  let active = 0;
  document.querySelectorAll('[data-note]').forEach(button => button.addEventListener('click', () => {
    const i = Number(button.dataset.note);
    active = i;
    dialog.dataset.active = i;
    document.getElementById("note-art").style.backgroundImage = i < 2 ? `url(assets/foto_0${i+2}.jpg)` : "none";
    document.getElementById("continue").textContent = i < 2 ? "Hay algo más →" : "Volver";
    document.getElementById('note-index').textContent = i === 3 ? 'P. D.' : '';
    document.getElementById('note-title').textContent = notes[i][0];
    document.getElementById('note-text').textContent = notes[i][1];
    if(i < 3){seen.add(i);button.classList.add('seen');}
    dialog.showModal();
  }));
  document.getElementById("close").onclick = () => dialog.close();
  document.getElementById("continue").onclick = () => { dialog.close(); if(active < 2) document.querySelector(`[data-note="${active+1}"]`).click(); };
  dialog.addEventListener('click', e => {if(e.target === dialog) dialog.close();});
  document.querySelectorAll('.card img').forEach(img => {const hide = () => img.hidden = true; img.addEventListener('error',hide); if(img.complete && !img.naturalWidth) hide();});
})();
