/**
 * うるうのるつぼ - メインスクリプト
 * ・ゲームカードの動的生成
 * ・キーボード＆マウスによるゲームセレクト操作
 * ・Web Audio API による 8-bit 効果音
 * ・CRT スキャンライン切替 / ピクセル星空背景
 */
(function () {
  'use strict';

  const STORAGE_KEYS = {
    bgm: 'uruu_rutsubo_bgm',
    sfx: 'uruu_rutsubo_sfx',
    crt: 'uruu_rutsubo_crt'
  };

  const games = Array.isArray(window.URUU_GAMES) ? window.URUU_GAMES : [];
  let selectedIndex = 0;
  let bgmEnabled = loadBool(STORAGE_KEYS.bgm, true);
  let sfxEnabled = loadBool(STORAGE_KEYS.sfx, true);
  let crtEnabled = loadBool(STORAGE_KEYS.crt, true);
  let audioCtx = null;
  let audioUnlocked = false;
  let bgmGain = null;
  let bgmFilter = null;
  let noiseBuffer = null;
  let bgmTimerId = null;
  let bgmNextNoteTime = 0;
  let bgmStep = 0;
  let bgmPlaying = false;

  function unlockAudio() {
    const firstUnlock = !audioUnlocked;
    audioUnlocked = true;
    const ctx = getAudioContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    if (firstUnlock && bgmEnabled && !document.hidden) {
      startBgm();
    }
  }

  function loadBool(key, fallback) {
    try {
      const v = localStorage.getItem(key);
      if (v === null) return fallback;
      return v === '1';
    } catch (_) {
      return fallback;
    }
  }

  function saveBool(key, val) {
    try {
      localStorage.setItem(key, val ? '1' : '0');
    } catch (_) {
      // localStorage が使えない環境は無視
    }
  }

  /* --------------------------------------------------------------------------
     8-bit Retro Sound Synthesizer (Web Audio API)
     -------------------------------------------------------------------------- */
  function getAudioContext() {
    if (!audioUnlocked) return null;
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      audioCtx = new Ctx();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playTone(freq, duration, type, volume, delay) {
    if (!sfxEnabled) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime + (delay || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(volume || 0.04, now + 0.006);
    gain.gain.linearRampToValueAtTime(0, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playCursorSfx() {
    playTone(660, 0.055, 'square', 0.03, 0);
  }

  function playConfirmSfx() {
    playTone(587.33, 0.06, 'square', 0.04, 0);
    playTone(880, 0.09, 'square', 0.04, 0.055);
  }

  function playToggleSfx(isOn) {
    if (isOn) {
      playTone(523.25, 0.05, 'square', 0.035, 0);
      playTone(783.99, 0.07, 'square', 0.035, 0.05);
    } else {
      playTone(440, 0.06, 'square', 0.03, 0);
      playTone(293.66, 0.08, 'square', 0.03, 0.05);
    }
  }

  /* --------------------------------------------------------------------------
     8-bit Chiptune BGM Sequencer (Web Audio API / 4ch NES-style loop)
     -------------------------------------------------------------------------- */
  const BGM_BPM = 124;
  const STEP_SEC = 60 / BGM_BPM / 4; // 16分音符
  const TOTAL_STEPS = 128; // 8小節ループ

  // MIDIノート番号 -> 周波数
  function midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  // 主旋律（8小節 × 16ステップ = 128、0は休符 / -1はタイ継続）
  // 明るく冒険感のある Cメジャー〜Aマイナー進行（ゲームセレクト風）
  const MELODY_SEQ = [
    // Bar 1: C
    72, 0, 76, 0, 79, 0, 76, 0, 84, -1, 83, 0, 79, 0, 76, 0,
    // Bar 2: G
    74, 0, 79, 0, 83, 0, 79, 0, 81, -1, 79, 0, 74, 0, 0, 0,
    // Bar 3: Am
    76, 0, 79, 0, 81, 0, 84, 0, 83, -1, 81, 0, 79, 0, 76, 0,
    // Bar 4: F -> G
    77, 0, 76, 0, 74, 0, 72, 0, 74, -1, -1, 0, 79, 0, 0, 0,
    // Bar 5: C
    72, 0, 76, 0, 79, 0, 84, 0, 86, -1, 84, 0, 83, 0, 79, 0,
    // Bar 6: Em
    76, 0, 79, 0, 83, 0, 86, 0, 88, -1, 86, 0, 83, 0, 79, 0,
    // Bar 7: F
    81, 0, 84, 0, 81, 0, 77, 0, 79, 0, 81, 0, 79, 0, 76, 0,
    // Bar 8: G -> turnaround
    74, 0, 77, 0, 79, 0, 83, 0, 84, -1, -1, 0, 79, 0, 0, 0
  ];

  // アルペジオ用コード定義（1小節ごとの構成音）
  const CHORD_BARS = [
    [60, 64, 67, 72], // C
    [55, 59, 62, 67], // G
    [57, 60, 64, 69], // Am
    [53, 57, 60, 67], // F/G
    [60, 64, 67, 72], // C
    [52, 55, 59, 64], // Em
    [53, 57, 60, 65], // F
    [55, 59, 62, 67]  // G
  ];

  // 三角波ベースルート（1小節ごと、4小節目後半のみGへ移動）
  const BASS_ROOTS = [48, 43, 45, 41, 48, 40, 41, 43];

  function ensureBgmNodes(ctx) {
    if (!bgmGain) {
      bgmGain = ctx.createGain();
      bgmGain.gain.setValueAtTime(0, ctx.currentTime);
      bgmGain.connect(ctx.destination);
    }
    if (!bgmFilter) {
      bgmFilter = ctx.createBiquadFilter();
      bgmFilter.type = 'lowpass';
      bgmFilter.frequency.setValueAtTime(3200, ctx.currentTime);
      bgmFilter.Q.setValueAtTime(0.5, ctx.currentTime);
      bgmFilter.connect(bgmGain);
    }
    if (!noiseBuffer) {
      const len = Math.floor(ctx.sampleRate * 0.14);
      noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      let prev = 0;
      for (let i = 0; i < len; i++) {
        // 1次平滑化して高域のトゲを抑えた柔らかいノイズ
        const white = Math.random() * 2 - 1;
        prev = prev * 0.65 + white * 0.35;
        data[i] = prev;
      }
    }
  }

  function scheduleLead(ctx, time, midi, steps) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const dur = Math.max(0.06, steps * STEP_SEC * 0.9);
    const attack = 0.014;
    osc.type = 'square';
    osc.frequency.setValueAtTime(midiToFreq(midi), time);

    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(0.048, time + attack);
    gain.gain.linearRampToValueAtTime(0.022, time + dur * 0.68);
    gain.gain.linearRampToValueAtTime(0, time + dur);

    osc.connect(gain);
    gain.connect(bgmFilter);
    osc.start(time);
    osc.stop(time + dur + 0.025);
  }

  function scheduleArp(ctx, time, midi) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const dur = STEP_SEC * 1.45;
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(midiToFreq(midi), time);

    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(0.032, time + 0.014);
    gain.gain.linearRampToValueAtTime(0, time + dur);

    osc.connect(gain);
    gain.connect(bgmFilter);
    osc.start(time);
    osc.stop(time + dur + 0.025);
  }

  function scheduleBass(ctx, time, midi) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const dur = STEP_SEC * 1.8;
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(midiToFreq(midi), time);

    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(0.085, time + 0.014);
    gain.gain.linearRampToValueAtTime(0, time + dur);

    osc.connect(gain);
    gain.connect(bgmFilter);
    osc.start(time);
    osc.stop(time + dur + 0.025);
  }

  function scheduleKick(ctx, time) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(125, time);
    osc.frequency.exponentialRampToValueAtTime(44, time + 0.085);

    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(0.085, time + 0.008);
    gain.gain.linearRampToValueAtTime(0, time + 0.095);

    osc.connect(gain);
    gain.connect(bgmFilter);
    osc.start(time);
    osc.stop(time + 0.12);
  }

  function scheduleSnare(ctx, time) {
    if (!noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1200, time);
    filter.Q.setValueAtTime(1.1, time);

    const gain = ctx.createGain();
    const dur = 0.068;
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(0.022, time + 0.008);
    gain.gain.linearRampToValueAtTime(0, time + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(bgmFilter);
    src.start(time);
    src.stop(time + dur + 0.025);
  }

  function scheduleBgmStep(ctx, step, time) {
    const bar = Math.floor(step / 16);
    const beatStep = step % 16;

    // 1. Lead melody (タイ -1 を数えて音長を決定)
    const note = MELODY_SEQ[step];
    if (note > 0) {
      let hold = 1;
      while (step + hold < TOTAL_STEPS && MELODY_SEQ[step + hold] === -1) {
        hold++;
      }
      scheduleLead(ctx, time, note, hold);
    }

    // 2. Arpeggio (8分音符刻みでコード構成音を循環)
    if (beatStep % 2 === 0) {
      const chord = CHORD_BARS[bar];
      const arpNote = chord[(beatStep / 2) % chord.length];
      scheduleArp(ctx, time, arpNote);
    }

    // 3. Triangle Bass (8分オクターブ)
    if (beatStep % 2 === 0) {
      let root = BASS_ROOTS[bar];
      if (bar === 3 && beatStep >= 8) root = 43; // Bar 4 後半は G
      const oct = beatStep % 4 === 2 ? 12 : 0;
      scheduleBass(ctx, time, root + oct);
    }

    // 4. Drums (ぷつぷつ防止のため柔らかいキック＆バックビートのみ)
    if (beatStep === 0 || beatStep === 8 || beatStep === 10) {
      scheduleKick(ctx, time);
    }
    if (beatStep === 4 || beatStep === 12) {
      scheduleSnare(ctx, time);
    }
  }

  function bgmScheduler() {
    if (!bgmPlaying) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    // 遅延で過去時刻に溜まった場合のまとめ鳴り（クリック）を防止
    if (bgmNextNoteTime < ctx.currentTime) {
      bgmNextNoteTime = ctx.currentTime + 0.02;
    }

    while (bgmNextNoteTime < ctx.currentTime + 0.22) {
      scheduleBgmStep(ctx, bgmStep, bgmNextNoteTime);
      bgmNextNoteTime += STEP_SEC;
      bgmStep = (bgmStep + 1) % TOTAL_STEPS;
    }
  }

  function startBgm() {
    if (!bgmEnabled || !audioUnlocked || bgmPlaying) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    ensureBgmNodes(ctx);
    bgmGain.gain.cancelScheduledValues(ctx.currentTime);
    bgmGain.gain.setValueAtTime(bgmGain.gain.value, ctx.currentTime);
    bgmGain.gain.linearRampToValueAtTime(0.95, ctx.currentTime + 0.25);

    bgmPlaying = true;
    bgmNextNoteTime = ctx.currentTime + 0.06;
    bgmTimerId = window.setInterval(bgmScheduler, 50);
    bgmScheduler();
    syncToggleUI();
  }

  function stopBgm(resetPosition) {
    if (bgmTimerId !== null) {
      window.clearInterval(bgmTimerId);
      bgmTimerId = null;
    }
    bgmPlaying = false;
    if (resetPosition) {
      bgmStep = 0;
    }
    if (audioCtx && bgmGain) {
      const now = audioCtx.currentTime;
      bgmGain.gain.cancelScheduledValues(now);
      bgmGain.gain.setValueAtTime(bgmGain.gain.value, now);
      bgmGain.gain.linearRampToValueAtTime(0, now + 0.14);
    }
    syncToggleUI();
  }

  /* --------------------------------------------------------------------------
     Game Cards Rendering & Selection
     -------------------------------------------------------------------------- */
  function createGameCard(game, index) {
    const article = document.createElement('article');
    article.className = 'game-card';
    article.setAttribute('role', 'listitem');
    article.dataset.index = String(index);
    if (game.accentColor) {
      article.style.setProperty('--card-accent', game.accentColor);
    }

    const genresHtml = (game.genres || [])
      .map((g) => `<span class="genre-tag">${escapeHtml(g)}</span>`)
      .join('');

    article.innerHTML = `
      <div class="card-header">
        <span class="card-slot pixel-en">
          <span class="select-cursor" aria-hidden="true">▶</span>
          ${escapeHtml(game.slot || `GAME 0${index + 1}`)}
        </span>
        <span class="card-platform pixel-en">${escapeHtml(game.platform || 'BROWSER')}</span>
      </div>

      <a class="card-thumb-link" href="${escapeAttr(game.url)}" target="_blank" rel="noopener noreferrer" aria-label="${escapeAttr(game.title)} をプレイする">
        <img class="card-thumb" src="${escapeAttr(game.image)}" alt="${escapeAttr(game.imageAlt || game.title)}" loading="eager" width="1280" height="720">
        <span class="card-thumb-badge pixel-en">START ↗</span>
      </a>

      <div class="card-body">
        <div class="card-title-block">
          <div class="card-title-head">
            <h2 class="card-title">${escapeHtml(game.title)}</h2>
            ${game.version ? `<span class="card-version${game.isBeta ? ' is-beta' : ''}">${escapeHtml(game.version)}</span>` : ''}
          </div>
          ${game.subtitle ? `<p class="card-subtitle">${escapeHtml(game.subtitle)}</p>` : ''}
        </div>

        <div class="meta-row">
          <span class="meta-label pixel-en">GENRE / ジャンル</span>
          <div class="genre-list">${genresHtml}</div>
        </div>

        <div class="meta-row" style="flex: 1;">
          <span class="meta-label pixel-en">ABOUT / 概要</span>
          <div class="summary-box">
            <p class="summary-text">${escapeHtml(game.summary)}</p>
          </div>
        </div>

        <div class="card-actions">
          <a class="play-btn pixel-en" href="${escapeAttr(game.url)}" target="_blank" rel="noopener noreferrer">
            <span class="play-icon" aria-hidden="true">▶</span>
            PLAY GAME
          </a>
        </div>
      </div>
    `;

    article.addEventListener('mouseenter', () => {
      if (selectedIndex !== index) {
        setSelected(index, true);
      }
    });

    article.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        playConfirmSfx();
      });
    });

    return article;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function escapeAttr(str) {
    return escapeHtml(str);
  }

  function setSelected(index, withSound) {
    if (games.length === 0) return;
    selectedIndex = (index + games.length) % games.length;
    const cards = document.querySelectorAll('.game-card');
    cards.forEach((card, i) => {
      card.classList.toggle('is-selected', i === selectedIndex);
    });
    if (withSound) {
      playCursorSfx();
    }
  }

  function renderGames() {
    const grid = document.getElementById('game-grid');
    const countEl = document.getElementById('game-count');
    if (!grid) return;

    grid.innerHTML = '';
    games.forEach((game, idx) => {
      grid.appendChild(createGameCard(game, idx));
    });

    if (countEl) {
      countEl.textContent = String(games.length).padStart(2, '0');
    }

    setSelected(0, false);
  }

  /* --------------------------------------------------------------------------
     System Toggles (BGM / SFX / CRT)
     -------------------------------------------------------------------------- */
  function syncToggleUI() {
    const bgmBtn = document.getElementById('toggle-bgm');
    const bgmState = document.getElementById('bgm-state');
    const sfxBtn = document.getElementById('toggle-sfx');
    const sfxState = document.getElementById('sfx-state');
    const crtBtn = document.getElementById('toggle-crt');
    const crtState = document.getElementById('crt-state');

    if (bgmBtn && bgmState) {
      bgmBtn.setAttribute('aria-pressed', String(bgmEnabled));
      bgmBtn.classList.toggle('is-playing', bgmEnabled && bgmPlaying);
      bgmState.textContent = bgmEnabled ? 'ON' : 'OFF';
    }
    if (sfxBtn && sfxState) {
      sfxBtn.setAttribute('aria-pressed', String(sfxEnabled));
      sfxState.textContent = sfxEnabled ? 'ON' : 'OFF';
    }
    if (crtBtn && crtState) {
      crtBtn.setAttribute('aria-pressed', String(crtEnabled));
      crtState.textContent = crtEnabled ? 'ON' : 'OFF';
    }
    document.body.classList.toggle('crt-on', crtEnabled);
  }

  function toggleBgm() {
    bgmEnabled = !bgmEnabled;
    saveBool(STORAGE_KEYS.bgm, bgmEnabled);
    if (bgmEnabled) {
      startBgm();
      playToggleSfx(true);
    } else {
      stopBgm(false);
      playToggleSfx(false);
    }
    syncToggleUI();
  }

  function toggleSfx() {
    sfxEnabled = !sfxEnabled;
    saveBool(STORAGE_KEYS.sfx, sfxEnabled);
    syncToggleUI();
    if (sfxEnabled) {
      playToggleSfx(true);
    }
  }

  function toggleCrt() {
    crtEnabled = !crtEnabled;
    saveBool(STORAGE_KEYS.crt, crtEnabled);
    syncToggleUI();
    playToggleSfx(crtEnabled);
  }

  /* --------------------------------------------------------------------------
     Keyboard Navigation
     -------------------------------------------------------------------------- */
  function bindEvents() {
    const bgmBtn = document.getElementById('toggle-bgm');
    const sfxBtn = document.getElementById('toggle-sfx');
    const crtBtn = document.getElementById('toggle-crt');

    window.addEventListener('pointerdown', (e) => {
      if (!e.isTrusted) return;
      if (e.target && e.target.closest && e.target.closest('#toggle-bgm')) return;
      unlockAudio();
    }, { passive: true });
    window.addEventListener('keydown', (e) => {
      if (!e.isTrusted) return;
      if (e.key === 'b' || e.key === 'B') return;
      unlockAudio();
    }, { passive: true });

    // 別タブでゲームを開いた際にBGMが被らないよう自動一時停止・復帰
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (bgmPlaying) stopBgm(false);
      } else if (bgmEnabled && audioUnlocked) {
        startBgm();
      }
    });

    if (bgmBtn) bgmBtn.addEventListener('click', (e) => {
      if (e.isTrusted) {
        // 初回クリックがBGMボタン自身だった場合、二重切替にならず即ON/OFFする
        if (!audioUnlocked && bgmEnabled) {
          audioUnlocked = true;
          startBgm();
          playToggleSfx(true);
          return;
        }
        audioUnlocked = true;
      }
      toggleBgm();
    });
    if (sfxBtn) sfxBtn.addEventListener('click', (e) => {
      if (e.isTrusted) unlockAudio();
      toggleSfx();
    });
    if (crtBtn) crtBtn.addEventListener('click', (e) => {
      if (e.isTrusted) unlockAudio();
      toggleCrt();
    });

    document.addEventListener('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      switch (e.key) {
        case 'ArrowRight':
        case 'd':
        case 'D':
          e.preventDefault();
          setSelected(selectedIndex + 1, true);
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          e.preventDefault();
          setSelected(selectedIndex - 1, true);
          break;
        case 'Enter': {
          // 既にリンクやボタンにフォーカスがある場合はブラウザの標準動作に任せる
          if (tag === 'A' || tag === 'BUTTON') return;
          const targetGame = games[selectedIndex];
          if (targetGame && targetGame.url) {
            e.preventDefault();
            playConfirmSfx();
            window.open(targetGame.url, '_blank', 'noopener,noreferrer');
          }
          break;
        }
        case 'b':
        case 'B':
          if (e.isTrusted && !audioUnlocked && bgmEnabled) {
            audioUnlocked = true;
            startBgm();
            playToggleSfx(true);
            break;
          }
          if (e.isTrusted) audioUnlocked = true;
          toggleBgm();
          break;
        case 'c':
        case 'C':
          toggleCrt();
          break;
        case 'm':
        case 'M':
          toggleSfx();
          break;
        default:
          break;
      }
    });
  }

  /* --------------------------------------------------------------------------
     Retro Pixel Starfield Canvas
     -------------------------------------------------------------------------- */
  function initStarfield() {
    const canvas = document.getElementById('starfield');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const palette = ['#ffffff', '#4deeea', '#f7c948', '#b4bfe3', '#ff8c42'];
    let stars = [];
    let width = 0;
    let height = 0;

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width;
      canvas.height = height;

      const count = Math.min(70, Math.max(28, Math.floor((width * height) / 18000)));
      stars = Array.from({ length: count }, () => ({
        x: Math.floor(Math.random() * width),
        y: Math.floor(Math.random() * height),
        size: Math.random() < 0.72 ? 2 : 3,
        speed: 0.12 + Math.random() * 0.28,
        phase: Math.random() * Math.PI * 2,
        color: palette[Math.floor(Math.random() * palette.length)]
      }));
    }

    function drawFrame(time) {
      ctx.clearRect(0, 0, width, height);
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        if (!reducedMotion) {
          s.y += s.speed;
          if (s.y > height) {
            s.y = -s.size;
            s.x = Math.floor(Math.random() * width);
          }
        }
        const twinkle = reducedMotion
          ? 0.55
          : 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(time * 0.002 + s.phase));
        ctx.globalAlpha = twinkle;
        ctx.fillStyle = s.color;
        ctx.fillRect(Math.floor(s.x), Math.floor(s.y), s.size, s.size);
      }
      ctx.globalAlpha = 1;

      if (!reducedMotion) {
        requestAnimationFrame(drawFrame);
      }
    }

    resize();
    window.addEventListener('resize', resize);
    requestAnimationFrame(drawFrame);
  }

  /* --------------------------------------------------------------------------
     PWA (Service Worker & Install Prompt)
     -------------------------------------------------------------------------- */
  function initPwa() {
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.protocol === 'http:')) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch(() => {});
      });
    }

    const installBtn = document.getElementById('install-pwa');
    if (!installBtn) return;

    let deferredPrompt = null;

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredPrompt = e;
      installBtn.hidden = false;
    });

    installBtn.addEventListener('click', async (e) => {
      if (e.isTrusted) unlockAudio();
      playConfirmSfx();
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      try {
        await deferredPrompt.userChoice;
      } catch (_) {
        // キャンセル時は無視
      }
      deferredPrompt = null;
      installBtn.hidden = true;
    });

    window.addEventListener('appinstalled', () => {
      deferredPrompt = null;
      installBtn.hidden = true;
    });
  }

  /* --------------------------------------------------------------------------
     Init
     -------------------------------------------------------------------------- */
  function init() {
    const yearEl = document.getElementById('copy-year');
    if (yearEl) {
      yearEl.textContent = String(new Date().getFullYear());
    }
    syncToggleUI();
    renderGames();
    bindEvents();
    initStarfield();
    initPwa();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
