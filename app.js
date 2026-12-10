(() => {
      'use strict';

      /* ============================================================
         1. GENTLE WEB AUDIO MUSIC-BOX CHIMES (ZERO EXTERNAL FILES)
      ============================================================ */
      let audioCtx = null;
      let soundEnabled = true;

      const soundToggle = document.getElementById('soundToggle');
      const soundOnIcon = document.getElementById('soundOnIcon');
      const soundOffIcon = document.getElementById('soundOffIcon');

      function ensureAudio() {
        if (!soundEnabled) return null;
        if (!audioCtx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (AC) audioCtx = new AC();
        }
        if (audioCtx && audioCtx.state === 'suspended') {
          audioCtx.resume().catch(() => {});
        }
        return audioCtx;
      }

      function playChimeNote(freq, delaySec = 0, duration = 1.4, volume = 0.045) {
        const ctx = ensureAudio();
        if (!ctx || !soundEnabled) return;
        const now = ctx.currentTime + delaySec;
        const osc = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc2.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        osc2.frequency.setValueAtTime(freq * 2, now);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(volume, now + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

        const g2 = ctx.createGain();
        g2.gain.value = 0.16;

        osc.connect(gain);
        osc2.connect(g2);
        g2.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now);
        osc2.start(now);
        osc.stop(now + duration + 0.05);
        osc2.stop(now + duration + 0.05);
      }

      function playBloomChord() {
        // Warm dreamy Fmaj9 arpeggio
        const notes = [349.23, 440.0, 523.25, 659.25, 783.99, 1046.5];
        notes.forEach((n, i) => playChimeNote(n, i * 0.11, 2.0, 0.038));
      }

      function playRevealSparkle() {
        const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
        notes.forEach((n, i) => playChimeNote(n, i * 0.075, 1.5, 0.035));
      }

      function playSoftPop() {
        playChimeNote(587.33, 0, 0.5, 0.02);
      }

      soundToggle.addEventListener('click', () => {
        soundEnabled = !soundEnabled;
        soundOnIcon.style.display = soundEnabled ? 'block' : 'none';
        soundOffIcon.style.display = soundEnabled ? 'none' : 'block';
        if (soundEnabled) playSoftPop();
      });

      /* ============================================================
         2. WATERCOLOR FLOWER SPRITE BANK & BLOOM ENGINE (STAGE 1)
      ============================================================ */
      const flowerCanvas = document.getElementById('flowerCanvas');
      const fCtx = flowerCanvas.getContext('2d');
      const introStage = document.getElementById('introStage');
      const envelopeBtn = document.getElementById('envelopeBtn');
      const tapPrompt = document.getElementById('tapPrompt');
      const bloomCue = document.getElementById('bloomCue');

      let flowerSprites = [];
      let activeBlooms = [];
      let bloomRaf = null;
      let bloomStartTime = 0;
      let introOpened = false;
      let transitionScheduled = null;

      function createOffscreen(size) {
        const c = document.createElement('canvas');
        c.width = size;
        c.height = size;
        return c;
      }

      // Painterly watercolor petal helper
      function drawWatercolorPetal(ctx, len, wid, innerCol, midCol, outerCol, alpha = 0.84) {
        ctx.save();
        ctx.globalAlpha = alpha;
        const grad = ctx.createRadialGradient(len * 0.35, 0, wid * 0.05, len * 0.52, 0, len * 0.72);
        grad.addColorStop(0, innerCol);
        grad.addColorStop(0.55, midCol);
        grad.addColorStop(1, outerCol);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(len * 0.25, -wid * 0.82, len * 0.85, -wid * 0.72, len, 0);
        ctx.bezierCurveTo(len * 0.85, wid * 0.72, len * 0.25, wid * 0.82, 0, 0);
        ctx.fill();

        // Subtle watercolor edge pigment bloom
        ctx.strokeStyle = outerCol;
        ctx.globalAlpha = alpha * 0.28;
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.restore();
      }

      function buildFlowerSprites() {
        const S = 180;
        const C = S / 2;
        const specs = [
          // 0: White Daisy with sunny golden center
          () => {
            const c = createOffscreen(S), ctx = c.getContext('2d');
            ctx.translate(C, C);
            const count = 13;
            for (let i = 0; i < count; i++) {
              ctx.save();
              ctx.rotate((i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.08);
              drawWatercolorPetal(ctx, 68 + Math.random() * 7, 14, '#fffdf7', '#ffffff', '#efe8dc', 0.94);
              ctx.restore();
            }
            // Golden center
            const cg = ctx.createRadialGradient(-4, -4, 3, 0, 0, 21);
            cg.addColorStop(0, '#ffe478');
            cg.addColorStop(0.65, '#f2b830');
            cg.addColorStop(1, '#c9851e');
            ctx.fillStyle = cg;
            ctx.beginPath();
            ctx.arc(0, 0, 19, 0, Math.PI * 2);
            ctx.fill();
            // Textured pollen dots
            for (let i = 0; i < 18; i++) {
              const a = Math.random() * Math.PI * 2;
              const r = Math.random() * 14;
              ctx.fillStyle = i % 2 ? 'rgba(255,248,210,0.6)' : 'rgba(165,98,18,0.45)';
              ctx.beginPath();
              ctx.arc(Math.cos(a) * r, Math.sin(a) * r, 1.5, 0, Math.PI * 2);
              ctx.fill();
            }
            return c;
          },
          // 1: Coral / Terracotta Garden Rose
          () => {
            const c = createOffscreen(S), ctx = c.getContext('2d');
            ctx.translate(C, C);
            const layers = [
              { n: 9, len: 70, wid: 34, c1: '#e48573', c2: '#df7869', c3: '#f4b8a7', a: 0.78 },
              { n: 7, len: 54, wid: 28, c1: '#d9695e', c2: '#ea8d7d', c3: '#f8cabd', a: 0.84 },
              { n: 6, len: 36, wid: 22, c1: '#c85050', c2: '#e17a70', c3: '#f4b5a6', a: 0.88 },
              { n: 5, len: 20, wid: 14, c1: '#b23d46', c2: '#d46161', c3: '#ec978c', a: 0.92 }
            ];
            layers.forEach((L, li) => {
              for (let i = 0; i < L.n; i++) {
                ctx.save();
                ctx.rotate((i / L.n) * Math.PI * 2 + li * 0.42);
                drawWatercolorPetal(ctx, L.len, L.wid, L.c1, L.c2, L.c3, L.a);
                ctx.restore();
              }
            });
            return c;
          },
          // 2: Soft Blush Pink Peony
          () => {
            const c = createOffscreen(S), ctx = c.getContext('2d');
            ctx.translate(C, C);
            const rings = [
              { n: 10, len: 72, wid: 34, c1: '#f0a6b8', c2: '#f6c2cf', c3: '#fde4ea', a: 0.78 },
              { n: 8, len: 54, wid: 27, c1: '#e4879f', c2: '#f2afc0', c3: '#fbd9e2', a: 0.84 },
              { n: 6, len: 34, wid: 20, c1: '#d56d8c', c2: '#eb9bb1', c3: '#f7c9d6', a: 0.9 }
            ];
            rings.forEach((L, li) => {
              for (let i = 0; i < L.n; i++) {
                ctx.save();
                ctx.rotate((i / L.n) * Math.PI * 2 + li * 0.35);
                drawWatercolorPetal(ctx, L.len, L.wid, L.c1, L.c2, L.c3, L.a);
                ctx.restore();
              }
            });
            ctx.fillStyle = '#f2cc77';
            ctx.beginPath();
            ctx.arc(0, 0, 9, 0, Math.PI * 2);
            ctx.fill();
            return c;
          },
          // 3: Periwinkle / Cornflower Blue Hydrangea Cluster
          () => {
            const c = createOffscreen(S), ctx = c.getContext('2d');
            ctx.translate(C, C);
            const florets = [
              [0, 0, 1.05], [-30, -20, 0.92], [30, -18, 0.92],
              [-28, 24, 0.9], [28, 22, 0.92], [0, -34, 0.88],
              [0, 34, 0.88], [-42, 3, 0.78], [42, 2, 0.78]
            ];
            florets.forEach(([fx, fy, sc], fi) => {
              ctx.save();
              ctx.translate(fx, fy);
              ctx.scale(sc, sc);
              ctx.rotate(fi * 0.65);
              const palettes = [
                ['#7d96d6', '#9bb2e6', '#cad8f6'],
                ['#8c97d9', '#aab3e8', '#d5daf8'],
                ['#728fd0', '#8faae2', '#bfd0f5']
              ];
              const p = palettes[fi % palettes.length];
              for (let k = 0; k < 4; k++) {
                ctx.save();
                ctx.rotate(k * Math.PI / 2 + 0.3);
                drawWatercolorPetal(ctx, 28, 16, p[0], p[1], p[2], 0.84);
                ctx.restore();
              }
              ctx.fillStyle = '#fff9df';
              ctx.beginPath();
              ctx.arc(0, 0, 3.3, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            });
            return c;
          },
          // 4: Blush Anemone with dark espresso center
          () => {
            const c = createOffscreen(S), ctx = c.getContext('2d');
            ctx.translate(C, C);
            for (let i = 0; i < 7; i++) {
              ctx.save();
              ctx.rotate((i / 7) * Math.PI * 2 + 0.2);
              drawWatercolorPetal(ctx, 68, 34, '#e6b4be', '#f2cfd7', '#fbf0f3', 0.88);
              ctx.restore();
            }
            const cg = ctx.createRadialGradient(0, 0, 2, 0, 0, 16);
            cg.addColorStop(0, '#3a2431');
            cg.addColorStop(0.7, '#241620');
            cg.addColorStop(1, 'rgba(54,32,48,0.1)');
            ctx.fillStyle = cg;
            ctx.beginPath();
            ctx.arc(0, 0, 16, 0, Math.PI * 2);
            ctx.fill();
            for (let i = 0; i < 16; i++) {
              const a = (i / 16) * Math.PI * 2;
              ctx.fillStyle = '#4a3140';
              ctx.beginPath();
              ctx.arc(Math.cos(a) * 18, Math.sin(a) * 18, 2, 0, Math.PI * 2);
              ctx.fill();
            }
            return c;
          },
          // 5: Golden Marigold / Sunflower
          () => {
            const c = createOffscreen(S), ctx = c.getContext('2d');
            ctx.translate(C, C);
            for (let ring = 0; ring < 2; ring++) {
              const n = ring === 0 ? 16 : 12;
              const len = ring === 0 ? 68 : 50;
              for (let i = 0; i < n; i++) {
                ctx.save();
                ctx.rotate((i / n) * Math.PI * 2 + ring * 0.2);
                drawWatercolorPetal(ctx, len, 14, '#d98f24', '#f0b63e', '#fae07f', 0.88);
                ctx.restore();
              }
            }
            const cg = ctx.createRadialGradient(-3, -3, 2, 0, 0, 20);
            cg.addColorStop(0, '#7e4e24');
            cg.addColorStop(0.75, '#593317');
            cg.addColorStop(1, '#3d220e');
            ctx.fillStyle = cg;
            ctx.beginPath();
            ctx.arc(0, 0, 19, 0, Math.PI * 2);
            ctx.fill();
            return c;
          },
          // 6: Dusty Magenta / Berry Cosmos
          () => {
            const c = createOffscreen(S), ctx = c.getContext('2d');
            ctx.translate(C, C);
            for (let i = 0; i < 8; i++) {
              ctx.save();
              ctx.rotate((i / 8) * Math.PI * 2);
              drawWatercolorPetal(ctx, 68, 26, '#9c436b', '#c4688f', '#e5a4bf', 0.85);
              ctx.restore();
            }
            ctx.fillStyle = '#f5cb5c';
            ctx.beginPath();
            ctx.arc(0, 0, 11, 0, Math.PI * 2);
            ctx.fill();
            return c;
          },
          // 7: Warm Peach / Apricot Ranunculus
          () => {
            const c = createOffscreen(S), ctx = c.getContext('2d');
            ctx.translate(C, C);
            const rings = [
              { n: 10, len: 68, wid: 32, c1: '#e6986d', c2: '#f4b890', c3: '#fde0c8', a: 0.82 },
              { n: 8, len: 50, wid: 26, c1: '#de8357', c2: '#efa87c', c3: '#fad4b4', a: 0.88 },
              { n: 7, len: 32, wid: 18, c1: '#cf6b42', c2: '#e79268', c3: '#f7c19e', a: 0.92 },
              { n: 5, len: 16, wid: 12, c1: '#bc5733', c2: '#dc7c54', c3: '#f0ab86', a: 0.95 }
            ];
            rings.forEach((L, li) => {
              for (let i = 0; i < L.n; i++) {
                ctx.save();
                ctx.rotate((i / L.n) * Math.PI * 2 + li * 0.5);
                drawWatercolorPetal(ctx, L.len, L.wid, L.c1, L.c2, L.c3, L.a);
                ctx.restore();
              }
            });
            return c;
          },
          // 8: Deep Violet / Indigo Pansy Blossom
          () => {
            const c = createOffscreen(S), ctx = c.getContext('2d');
            ctx.translate(C, C);
            for (let i = 0; i < 6; i++) {
              ctx.save();
              ctx.rotate((i / 6) * Math.PI * 2 + 0.15);
              drawWatercolorPetal(ctx, 64, 34, '#4e4199', '#7566c2', '#b1a7e6', 0.84);
              ctx.restore();
            }
            ctx.fillStyle = '#f8e08e';
            ctx.beginPath();
            ctx.arc(0, 0, 10, 0, Math.PI * 2);
            ctx.fill();
            return c;
          },
          // 9: Soft Sage & Olive Watercolor Leaf Cluster
          () => {
            const c = createOffscreen(S), ctx = c.getContext('2d');
            ctx.translate(C, C);
            const angles = [-0.55, 0, 0.55, 2.6, 3.14, 3.68];
            angles.forEach((ang, idx) => {
              ctx.save();
              ctx.rotate(ang);
              drawWatercolorPetal(ctx, 64 - (idx % 2) * 10, 18, '#6e8c67', '#89a87e', '#b6cda9', 0.72);
              ctx.restore();
            });
            return c;
          }
        ];

        flowerSprites = specs.map(fn => fn());
      }

      function resizeFlowerCanvas() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        flowerCanvas.width = Math.floor(window.innerWidth * dpr);
        flowerCanvas.height = Math.floor(window.innerHeight * dpr);
        fCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }

      function generateFlowerGarden() {
        const W = window.innerWidth;
        const H = window.innerHeight;
        const cx = W / 2;
        const cy = H / 2;
        const maxDist = Math.hypot(cx, cy);
        const blooms = [];

        // Phase A: Immediate burst sprouting directly out of the open envelope mouth
        for (let i = 0; i < 24; i++) {
          const angle = Math.random() * Math.PI * 2;
          const radius = Math.random() * Math.min(W, H) * 0.16;
          blooms.push({
            x: cx + Math.cos(angle) * radius,
            y: cy - 18 + Math.sin(angle) * radius * 0.85,
            size: (68 + Math.random() * 58) * (W < 520 ? 0.78 : 1),
            sprite: i % 5 === 0 ? 9 : Math.floor(Math.random() * 9),
            rot: Math.random() * Math.PI * 2,
            rotSpeed: (Math.random() - 0.5) * 0.25,
            delay: 40 + i * 26,
            dur: 520 + Math.random() * 240
          });
        }

        // Phase B: Stratified full-screen watercolor tapestry so zero gaps remain
        const baseCell = W < 520 ? 64 : 88;
        const cols = Math.ceil(W / baseCell) + 2;
        const rows = Math.ceil(H / baseCell) + 2;

        // Layer 1: Foliage & large background blooms
        for (let r = -1; r < rows; r++) {
          for (let col = -1; col < cols; col++) {
            const x = (col + 0.5 + (Math.random() - 0.5) * 0.72) * baseCell;
            const y = (r + 0.5 + (Math.random() - 0.5) * 0.72) * baseCell;
            const dist = Math.hypot(x - cx, y - cy);
            const norm = dist / (maxDist || 1);
            const isLeaf = Math.random() < 0.14;
            blooms.push({
              x,
              y,
              size: (baseCell * (1.42 + Math.random() * 0.78)),
              sprite: isLeaf ? 9 : Math.floor(Math.random() * 9),
              rot: Math.random() * Math.PI * 2,
              rotSpeed: (Math.random() - 0.5) * 0.16,
              delay: 260 + norm * 1450 + Math.random() * 340,
              dur: 600 + Math.random() * 300
            });
          }
        }

        // Layer 2: Crisp foreground hero daisies, roses, hydrangeas, marigolds
        const accentCount = Math.min(75, Math.max(36, Math.floor((W * H) / 14500)));
        for (let i = 0; i < accentCount; i++) {
          const x = Math.random() * W;
          const y = Math.random() * H;
          const dist = Math.hypot(x - cx, y - cy);
          const norm = dist / (maxDist || 1);
          blooms.push({
            x,
            y,
            size: (baseCell * (1.05 + Math.random() * 0.72)),
            sprite: Math.floor(Math.random() * 9),
            rot: Math.random() * Math.PI * 2,
            rotSpeed: (Math.random() - 0.5) * 0.18,
            delay: 580 + norm * 1350 + Math.random() * 480,
            dur: 560 + Math.random() * 260
          });
        }

        // Sort so later blooming hero blossoms draw naturally on top
        blooms.sort((a, b) => a.delay - b.delay);
        return blooms;
      }

      function easeOutBack(t) {
        const c1 = 1.45;
        const c3 = c1 + 1;
        return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
      }

      function animateFlowerGarden(ts) {
        if (!bloomStartTime) bloomStartTime = ts;
        const elapsed = ts - bloomStartTime;
        const W = window.innerWidth;
        const H = window.innerHeight;
        fCtx.clearRect(0, 0, W, H);

        let allSettled = true;
        for (let i = 0; i < activeBlooms.length; i++) {
          const b = activeBlooms[i];
          if (elapsed < b.delay) {
            allSettled = false;
            continue;
          }
          const raw = (elapsed - b.delay) / b.dur;
          const p = Math.min(1, raw);
          if (p < 1) allSettled = false;

          const sc = easeOutBack(p);
          const alpha = Math.min(1, p * 2.2);
          const rot = b.rot + b.rotSpeed * Math.min(1.5, raw);
          const drawSize = b.size * sc;

          fCtx.save();
          fCtx.globalAlpha = alpha;
          fCtx.translate(b.x, b.y);
          fCtx.rotate(rot);
          fCtx.drawImage(flowerSprites[b.sprite], -drawSize / 2, -drawSize / 2, drawSize, drawSize);
          fCtx.restore();
        }

        if (!allSettled || elapsed < 3600) {
          bloomRaf = requestAnimationFrame(animateFlowerGarden);
        }
      }

      function openEnvelopeIntro() {
        if (introOpened) return;
        introOpened = true;
        ensureAudio();
        playBloomChord();

        envelopeBtn.classList.add('opened');
        tapPrompt.classList.add('hidden');

        resizeFlowerCanvas();
        activeBlooms = generateFlowerGarden();
        bloomStartTime = 0;

        // Start flower burst as flap finishes lifting and letter slides out
        setTimeout(() => {
          bloomRaf = requestAnimationFrame(animateFlowerGarden);
        }, 420);

        // Show subtle continue cue once screen fills with lush blooms
        setTimeout(() => {
          if (introOpened && !introStage.classList.contains('fade-out')) {
            bloomCue.classList.add('visible');
          }
        }, 2550);

        // Smoothly transition automatically into the gift card
        transitionScheduled = setTimeout(() => {
          enterGiftStage();
        }, 3850);
      }

      envelopeBtn.addEventListener('click', openEnvelopeIntro);
      bloomCue.addEventListener('click', () => {
        if (transitionScheduled) clearTimeout(transitionScheduled);
        enterGiftStage();
      });

      /* ============================================================
         3. AMBIENT FLOATING HEARTS & TULIPS (STAGE 2 BACKDROP)
      ============================================================ */
      const giftStage = document.getElementById('giftStage');
      const ambientLayer = document.getElementById('ambientLayer');
      const confettiDots = document.getElementById('confettiDots');

      const HEART_SVG = `<svg viewBox="0 0 32 32" fill="currentColor" width="100%" height="100%"><path d="M16 27.2C16 27.2 4.5 19.6 4.5 11.4C4.5 7.4 7.5 4.6 11.2 4.6C13.5 4.6 15.2 5.8 16 7.4C16.8 5.8 18.5 4.6 20.8 4.6C24.5 4.6 27.5 7.4 27.5 11.4C27.5 19.6 16 27.2 16 27.2Z"/></svg>`;
      const TULIP_SVG = `<svg viewBox="0 0 32 36" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" width="100%" height="100%"><path d="M16 32 V18"/><path d="M16 28 C12 27 9.5 24.5 9 21 C12.5 21.5 14.8 23.5 16 26"/><path d="M16 28 C20 27 22.5 24.5 23 21 C19.5 21.5 17.2 23.5 16 26"/><path d="M10 9 C10 15.5 12.6 18.5 16 18.5 C19.4 18.5 22 15.5 22 9 L19 12 L16 7.5 L13 12 Z"/></svg>`;

      function buildAmbientDecor() {
        ambientLayer.innerHTML = '';
        const count = 24;
        for (let i = 0; i < count; i++) {
          const el = document.createElement('div');
          el.className = 'float-motif';
          const isTulip = i % 3 === 0;
          el.innerHTML = isTulip ? TULIP_SVG : HEART_SVG;
          const size = isTulip ? 24 + Math.random() * 14 : 18 + Math.random() * 20;
          el.style.width = size + 'px';
          el.style.height = size + 'px';
          el.style.left = (Math.random() * 96) + '%';
          el.style.color = isTulip ? '#e9a6bb' : '#f2b1c6';
          el.style.setProperty('--dur', (15 + Math.random() * 14).toFixed(1) + 's');
          el.style.setProperty('--delay', (-Math.random() * 24).toFixed(1) + 's');
          el.style.setProperty('--op', (isTulip ? 0.34 : 0.32 + Math.random() * 0.22).toFixed(2));
          el.style.setProperty('--rot-start', (-14 + Math.random() * 28).toFixed(0) + 'deg');
          el.style.setProperty('--rot-end', (-14 + Math.random() * 28).toFixed(0) + 'deg');
          el.style.setProperty('--drift-x', (-26 + Math.random() * 52).toFixed(0) + 'px');
          el.style.setProperty('--sc', (0.85 + Math.random() * 0.38).toFixed(2));
          ambientLayer.appendChild(el);
        }

        // Subtle pastel dots for the memory slides
        confettiDots.innerHTML = '';
        const dotColors = ['#f6d46b', '#8ed4c9', '#f3a7bd', '#bfa8e8', '#f6ba9d'];
        const positions = [
          [14, 24], [84, 20], [22, 74], [78, 72], [32, 30],
          [68, 28], [18, 52], [86, 48], [48, 18], [56, 80]
        ];
        positions.forEach(([x, y], idx) => {
          const d = document.createElement('span');
          d.className = 'cdot';
          d.style.left = x + '%';
          d.style.top = y + '%';
          d.style.setProperty('--col', dotColors[idx % dotColors.length]);
          d.style.setProperty('--sz', (5 + (idx % 3) * 2) + 'px');
          d.style.setProperty('--dur', (3.6 + (idx % 4) * 0.9) + 's');
          confettiDots.appendChild(d);
        });
      }

      /* ============================================================
         4. SLIDE CONTROLLER & TYPEWRITER ENGINE
      ============================================================ */
      const slides = Array.from(document.querySelectorAll('.slide'));
      const stepDots = Array.from(document.querySelectorAll('.step-dot'));

      const TYPEWRITER_LINES = [
        'Halloz Hamodii',
        'I made you something',
        "ready? (make sure ya wifi's stable.. 🥹)"
      ];

      let currentSlide = -1;
      let activeTimers = [];
      let typingState = { running: false, fullText: '', el: null, cursor: null, hint: null, idx: -1 };

      function clearAllSlideTimers() {
        activeTimers.forEach(t => clearTimeout(t));
        activeTimers = [];
      }

      function scheduleTimer(fn, ms) {
        const id = setTimeout(fn, ms);
        activeTimers.push(id);
        return id;
      }

      function enterGiftStage() {
        if (giftStage.classList.contains('active')) return;
        bloomCue.classList.remove('visible');
        introStage.classList.add('fade-out');
        giftStage.classList.add('active');

        if (bloomRaf) {
          cancelAnimationFrame(bloomRaf);
          bloomRaf = null;
        }

        scheduleTimer(() => {
          goToSlide(0);
        }, 420);
      }

      function goToSlide(index) {
        if (index < 0 || index >= slides.length) return;
        clearAllSlideTimers();
        typingState.running = false;

        slides.forEach((s, i) => {
          if (i === currentSlide && i !== index) {
            s.classList.remove('active');
            s.classList.add('exiting');
            setTimeout(() => s.classList.remove('exiting'), 720);
          } else if (i !== index) {
            s.classList.remove('active', 'exiting');
          }
        });

        currentSlide = index;
        slides[index].classList.add('active');

        stepDots.forEach((d, i) => {
          const isAct = i === index;
          d.classList.toggle('active', isAct);
          if (isAct) d.setAttribute('aria-current', 'step');
          else d.removeAttribute('aria-current');
        });
        confettiDots.classList.toggle('visible', index >= 4);

        if (index <= 2) {
          runTypewriterSlide(index);
        } else if (index === 3) {
          setupScratchCard(false);
        } else if (index === 4) {
          playSoftPop();
        } else if (index === 5) {
          runFinaleReveal();
        }
      }

      const TEARY_EMOJI_SVG = `<svg class="inline-emoji" viewBox="0 0 36 36" role="img" aria-label="🥹" xmlns="http://www.w3.org/2000/svg"><defs><radialGradient id="eface" cx="38%" cy="32%" r="68%"><stop offset="0%" stop-color="#ffea85"/><stop offset="65%" stop-color="#ffcb4c"/><stop offset="100%" stop-color="#f5a623"/></radialGradient></defs><circle cx="18" cy="18" r="16.5" fill="url(#eface)"/><ellipse cx="9.2" cy="21.5" rx="3.2" ry="1.9" fill="#f78da7" opacity="0.5"/><ellipse cx="26.8" cy="21.5" rx="3.2" ry="1.9" fill="#f78da7" opacity="0.5"/><path d="M9.5 11.8 Q12.2 10 14.5 11" stroke="#664500" stroke-width="1.6" stroke-linecap="round" fill="none"/><path d="M26.5 11.8 Q23.8 10 21.5 11" stroke="#664500" stroke-width="1.6" stroke-linecap="round" fill="none"/><circle cx="12.5" cy="17.2" r="3.4" fill="#4e3418"/><circle cx="23.5" cy="17.2" r="3.4" fill="#4e3418"/><circle cx="11.4" cy="15.8" r="1.35" fill="#ffffff"/><circle cx="22.4" cy="15.8" r="1.35" fill="#ffffff"/><circle cx="13.5" cy="18.2" r="0.65" fill="#ffffff" opacity="0.85"/><circle cx="24.5" cy="18.2" r="0.65" fill="#ffffff" opacity="0.85"/><path d="M9.4 19.8 Q12.5 22.3 15.4 19.9 Q12.5 21.2 9.4 19.8 Z" fill="#8fd8ff"/><path d="M20.6 19.9 Q23.5 22.3 26.6 19.8 Q23.5 21.2 20.6 19.9 Z" fill="#8fd8ff"/><path d="M14.2 24.4 Q18 27.2 21.8 24.4" stroke="#664500" stroke-width="1.75" stroke-linecap="round" fill="none"/></svg>`;

      function renderTypedText(el, str) {
        if (!str.includes('🥹')) {
          el.textContent = str;
          return;
        }
        const safe = str
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/🥹/g, TEARY_EMOJI_SVG);
        el.innerHTML = safe;
      }

      function runTypewriterSlide(idx) {
        const textEl = document.getElementById('twText' + idx);
        const cursorEl = document.getElementById('twCursor' + idx);
        const hintEl = document.getElementById('twHint' + idx);
        const fullText = TYPEWRITER_LINES[idx];
        const chars = Array.from(fullText); // Properly handles emoji surrogate pairs!

        textEl.textContent = '';
        cursorEl.classList.remove('hidden');
        hintEl.classList.remove('show');

        typingState = { running: true, fullText, el: textEl, cursor: cursorEl, hint: hintEl, idx };

        let pos = 0;
        let currentStr = '';
        const speed = idx === 0 ? 78 : idx === 1 ? 66 : 52;

        function stepChar() {
          if (currentSlide !== idx || !typingState.running) return;
          if (pos < chars.length) {
            currentStr += chars[pos];
            renderTypedText(textEl, currentStr);
            pos++;
            const jitter = chars[pos - 1] === ' ' ? 22 : (Math.random() * 24 - 8);
            scheduleTimer(stepChar, Math.max(30, speed + jitter));
          } else {
            typingState.running = false;
            scheduleTimer(() => {
              if (currentSlide === idx) hintEl.classList.add('show');
            }, 420);
            // Auto-advance smoothly just like Video 2
            const holdMs = idx === 0 ? 1850 : idx === 1 ? 1850 : 2250;
            scheduleTimer(() => {
              if (currentSlide === idx) goToSlide(idx + 1);
            }, holdMs);
          }
        }

        scheduleTimer(stepChar, 340);
      }

      // Allow tapping on typewriter slides to complete/advance immediately
      document.querySelectorAll('[data-advance]').forEach((box) => {
        box.addEventListener('click', () => {
          if (currentSlide < 0 || currentSlide > 2) return;
          if (typingState.running) {
            clearAllSlideTimers();
            typingState.running = false;
            renderTypedText(typingState.el, typingState.fullText);
            typingState.hint.classList.add('show');
            scheduleTimer(() => {
              if (currentSlide === typingState.idx) goToSlide(currentSlide + 1);
            }, 1350);
          } else {
            goToSlide(currentSlide + 1);
          }
        });
      });

      /* ============================================================
         5. INTERACTIVE WATERCOLOR SCRATCH-OFF CARD (SLIDE 3)
      ============================================================ */
      const scratchFrame = document.getElementById('scratchFrame');
      const scratchCanvas = document.getElementById('scratchCanvas');
      const sCtx = scratchCanvas.getContext('2d', { willReadFrequently: true });
      const scratchBadge = document.getElementById('scratchBadge');
      const scratchHint = document.getElementById('scratchHint');
      const afterScratchBtn = document.getElementById('afterScratchBtn');

      let isScratching = false;
      let lastPt = null;
      let scratchRevealed = false;
      let scratchInitialized = false;
      let strokeCounter = 0;

      function paintCoralFoil() {
        const rect = scratchFrame.getBoundingClientRect();
        const w = Math.max(260, Math.round(rect.width));
        const h = Math.max(140, Math.round(rect.height));
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        scratchCanvas.width = Math.round(w * dpr);
        scratchCanvas.height = Math.round(h * dpr);
        sCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        sCtx.globalCompositeOperation = 'source-over';
        sCtx.clearRect(0, 0, w, h);

        // Warm coral/peach base gradient faithful to Video 2
        const bg = sCtx.createLinearGradient(0, 0, w, h);
        bg.addColorStop(0, '#f2b7aa');
        bg.addColorStop(0.45, '#eba89a');
        bg.addColorStop(1, '#e39c8f');
        sCtx.fillStyle = bg;
        sCtx.fillRect(0, 0, w, h);

        // Soft painterly watercolor clouds over the foil
        const clouds = [
          [w * 0.18, h * 0.3, w * 0.28, 'rgba(255, 224, 214, 0.34)'],
          [w * 0.78, h * 0.25, w * 0.24, 'rgba(220, 134, 122, 0.22)'],
          [w * 0.52, h * 0.75, w * 0.32, 'rgba(255, 214, 202, 0.28)'],
          [w * 0.86, h * 0.82, w * 0.22, 'rgba(214, 128, 118, 0.22)']
        ];
        clouds.forEach(([cx, cy, r, col]) => {
          const g = sCtx.createRadialGradient(cx, cy, 4, cx, cy, r);
          g.addColorStop(0, col);
          g.addColorStop(1, 'rgba(235, 168, 154, 0)');
          sCtx.fillStyle = g;
          sCtx.fillRect(0, 0, w, h);
        });

        // Subtle foil sheen shimmer speckles
        for (let i = 0; i < 120; i++) {
          sCtx.fillStyle = i % 2 ? 'rgba(255,255,255,0.12)' : 'rgba(180,95,88,0.06)';
          sCtx.beginPath();
          sCtx.arc(Math.random() * w, Math.random() * h, 0.8 + Math.random() * 1.4, 0, Math.PI * 2);
          sCtx.fill();
        }
      }

      function setupScratchCard(forceReset = false) {
        if (scratchInitialized && !forceReset) return;
        scratchInitialized = true;
        scratchRevealed = false;
        strokeCounter = 0;
        scratchFrame.classList.remove('revealed');
        scratchCanvas.style.opacity = '1';
        scratchBadge.classList.remove('hidden');
        scratchHint.classList.remove('faded');
        scratchHint.textContent = 'Rub with your finger or mouse to reveal';
        afterScratchBtn.classList.add('hidden-btn');

        // Wait one frame for layout measurement if just became visible
        requestAnimationFrame(() => paintCoralFoil());
      }

      function getScratchPos(e) {
        const rect = scratchCanvas.getBoundingClientRect();
        return {
          x: e.clientX - rect.left,
          y: e.clientY - rect.top
        };
      }

      function eraseWatercolorBrush(x, y) {
        sCtx.save();
        sCtx.globalCompositeOperation = 'destination-out';

        // Soft watercolor feathered dab
        const radius = window.innerWidth < 520 ? 24 : 28;
        const grad = sCtx.createRadialGradient(x, y, radius * 0.28, x, y, radius);
        grad.addColorStop(0, 'rgba(0,0,0,1)');
        grad.addColorStop(0.68, 'rgba(0,0,0,0.86)');
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        sCtx.fillStyle = grad;
        sCtx.beginPath();
        sCtx.arc(x, y, radius, 0, Math.PI * 2);
        sCtx.fill();

        // Organic satellite softness so edges resemble watercolor washes
        for (let k = 0; k < 2; k++) {
          const ox = x + (Math.random() - 0.5) * 18;
          const oy = y + (Math.random() - 0.5) * 18;
          const rr = radius * (0.45 + Math.random() * 0.35);
          const g2 = sCtx.createRadialGradient(ox, oy, 2, ox, oy, rr);
          g2.addColorStop(0, 'rgba(0,0,0,0.65)');
          g2.addColorStop(1, 'rgba(0,0,0,0)');
          sCtx.fillStyle = g2;
          sCtx.beginPath();
          sCtx.arc(ox, oy, rr, 0, Math.PI * 2);
          sCtx.fill();
        }
        sCtx.restore();
      }

      function scratchSegment(from, to) {
        const dx = to.x - from.x;
        const dy = to.y - from.y;
        const dist = Math.hypot(dx, dy);
        const steps = Math.max(1, Math.ceil(dist / 6));
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          eraseWatercolorBrush(from.x + dx * t, from.y + dy * t);
        }
      }

      function checkScratchCoverage() {
        if (scratchRevealed) return;
        const w = scratchCanvas.width;
        const h = scratchCanvas.height;
        if (!w || !h) return;

        // Sample the central text area (inner 74% width x 58% height)
        const sx = Math.floor(w * 0.13);
        const sy = Math.floor(h * 0.21);
        const sw = Math.floor(w * 0.74);
        const sh = Math.floor(h * 0.58);
        const data = sCtx.getImageData(sx, sy, sw, sh).data;

        let cleared = 0;
        let total = 0;
        const step = 16; // sample stride for fast zero-jank computation
        for (let i = 3; i < data.length; i += 4 * step) {
          total++;
          if (data[i] < 110) cleared++;
        }

        const ratio = total > 0 ? cleared / total : 0;
        if (ratio >= 0.42) {
          completeScratchReveal();
        }
      }

      function completeScratchReveal() {
        if (scratchRevealed) return;
        scratchRevealed = true;
        scratchFrame.classList.add('revealed');
        scratchBadge.classList.add('hidden');
        scratchHint.textContent = 'Revealed ✨';
        scratchHint.classList.add('faded');
        playRevealSparkle();
        launchSparkles();

        // Gently soften the middle foil while leaving pretty watercolor coral edges (like Video 2!)
        const rect = scratchCanvas.getBoundingClientRect();
        const w = rect.width;
        const h = rect.height;
        sCtx.save();
        sCtx.globalCompositeOperation = 'destination-out';
        const g = sCtx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.12, w * 0.5, h * 0.5, w * 0.46);
        g.addColorStop(0, 'rgba(0,0,0,1)');
        g.addColorStop(0.75, 'rgba(0,0,0,0.92)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        sCtx.fillStyle = g;
        sCtx.fillRect(0, 0, w, h);
        sCtx.restore();

        scheduleTimer(() => {
          afterScratchBtn.classList.remove('hidden-btn');
        }, 420);
      }

      scratchCanvas.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        scratchCanvas.setPointerCapture(e.pointerId);
        isScratching = true;
        scratchBadge.classList.add('hidden');
        const pt = getScratchPos(e);
        lastPt = pt;
        eraseWatercolorBrush(pt.x, pt.y);
      });

      scratchCanvas.addEventListener('pointermove', (e) => {
        if (!isScratching) return;
        e.preventDefault();
        const pt = getScratchPos(e);
        if (lastPt) scratchSegment(lastPt, pt);
        lastPt = pt;
        strokeCounter++;
        if (strokeCounter % 10 === 0) checkScratchCoverage();
      });

      function endScratch(e) {
        if (!isScratching) return;
        isScratching = false;
        lastPt = null;
        if (e && e.pointerId !== undefined && scratchCanvas.hasPointerCapture(e.pointerId)) {
          scratchCanvas.releasePointerCapture(e.pointerId);
        }
        checkScratchCoverage();
      }

      scratchCanvas.addEventListener('pointerup', endScratch);
      scratchCanvas.addEventListener('pointercancel', endScratch);

      afterScratchBtn.addEventListener('click', () => goToSlide(4));

      /* ============================================================
         6. JOYFUL SPARKLE BURST ON SCRATCH REVEAL
      ============================================================ */
      const sparkleCanvas = document.getElementById('sparkleCanvas');
      const spCtx = sparkleCanvas.getContext('2d');
      let sparkles = [];
      let sparkleRaf = null;

      function launchSparkles() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        sparkleCanvas.width = Math.floor(window.innerWidth * dpr);
        sparkleCanvas.height = Math.floor(window.innerHeight * dpr);
        spCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const rect = scratchFrame.getBoundingClientRect();
        const ox = rect.left + rect.width / 2;
        const oy = rect.top + rect.height / 2;
        const colors = ['#e66a97', '#b164d4', '#f4b49f', '#f7cf6a', '#9fd4cc'];

        sparkles = [];
        for (let i = 0; i < 42; i++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 2.2 + Math.random() * 5.2;
          sparkles.push({
            x: ox + (Math.random() - 0.5) * rect.width * 0.6,
            y: oy + (Math.random() - 0.5) * rect.height * 0.4,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 1.6,
            size: 3 + Math.random() * 4.5,
            color: colors[i % colors.length],
            alpha: 1,
            decay: 0.015 + Math.random() * 0.012,
            isHeart: i % 4 === 0
          });
        }

        if (sparkleRaf) cancelAnimationFrame(sparkleRaf);
        function tick() {
          spCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
          let alive = false;
          for (const p of sparkles) {
            if (p.alpha <= 0) continue;
            alive = true;
            p.x += p.vx;
            p.y += p.vy;
            p.vy += 0.07;
            p.vx *= 0.985;
            p.alpha -= p.decay;

            spCtx.save();
            spCtx.globalAlpha = Math.max(0, p.alpha);
            spCtx.fillStyle = p.color;
            spCtx.translate(p.x, p.y);
            if (p.isHeart) {
              const s = p.size * 0.65;
              spCtx.beginPath();
              spCtx.moveTo(0, s);
              spCtx.bezierCurveTo(-s * 1.6, -s * 0.2, -s * 0.8, -s * 1.5, 0, -s * 0.5);
              spCtx.bezierCurveTo(s * 0.8, -s * 1.5, s * 1.6, -s * 0.2, 0, s);
              spCtx.fill();
            } else {
              spCtx.beginPath();
              spCtx.arc(0, 0, p.size * 0.55, 0, Math.PI * 2);
              spCtx.fill();
            }
            spCtx.restore();
          }
          if (alive) {
            sparkleRaf = requestAnimationFrame(tick);
          } else {
            spCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
          }
        }
        sparkleRaf = requestAnimationFrame(tick);
      }

      /* ============================================================
         7. MEMORY SLIDES & FINALE ANIMATION
      ============================================================ */
      const memoryNextBtn = document.getElementById('memoryNextBtn');
      const duoLine1 = document.getElementById('duoLine1');
      const duoSep = document.getElementById('duoSep');
      const duoLine2 = document.getElementById('duoLine2');
      const dateKeepsake = document.getElementById('dateKeepsake');
      const finaleActions = document.getElementById('finaleActions');
      const replayBtn = document.getElementById('replayBtn');

      memoryNextBtn.addEventListener('click', () => goToSlide(5));

      function runFinaleReveal() {
        duoLine1.classList.remove('show');
        duoSep.classList.remove('show');
        duoLine2.classList.remove('show');
        dateKeepsake.classList.remove('show');
        finaleActions.classList.remove('show');

        scheduleTimer(() => {
          duoLine1.classList.add('show');
          playSoftPop();
        }, 240);

        scheduleTimer(() => {
          duoSep.classList.add('show');
          duoLine2.classList.add('show');
        }, 1250);

        scheduleTimer(() => {
          dateKeepsake.classList.add('show');
          playChimeNote(659.25, 0, 1.4, 0.03);
          playChimeNote(783.99, 0.14, 1.6, 0.03);
        }, 2250);

        scheduleTimer(() => {
          finaleActions.classList.add('show');
        }, 2950);
      }

      function replayExperience() {
        clearAllSlideTimers();
        if (transitionScheduled) clearTimeout(transitionScheduled);
        if (bloomRaf) cancelAnimationFrame(bloomRaf);

        // Reset gift stage
        giftStage.classList.remove('active');
        slides.forEach(s => s.classList.remove('active', 'exiting'));
        currentSlide = -1;
        scratchInitialized = false;
        scratchRevealed = false;
        confettiDots.classList.remove('visible');

        // Reset envelope intro stage cleanly while hidden so it re-seals instantly
        introOpened = false;
        envelopeBtn.classList.add('instant-reset');
        envelopeBtn.classList.remove('opened');
        void envelopeBtn.offsetWidth; // flush styles immediately
        envelopeBtn.classList.remove('instant-reset');
        tapPrompt.classList.remove('hidden');
        bloomCue.classList.remove('visible');
        fCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
        introStage.classList.remove('fade-out');
      }

      replayBtn.addEventListener('click', replayExperience);

      // Step dot navigation
      stepDots.forEach(dot => {
        dot.addEventListener('click', () => {
          const target = Number(dot.dataset.go);
          if (target === 3) {
            setupScratchCard(true);
          }
          goToSlide(target);
        });
      });

      // Keyboard navigation support
      window.addEventListener('keydown', (e) => {
        if (!introOpened && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          openEnvelopeIntro();
          return;
        }
        if (giftStage.classList.contains('active')) {
          if (e.key === 'ArrowRight') {
            if (currentSlide < 5 && (currentSlide !== 3 || scratchRevealed)) {
              goToSlide(currentSlide + 1);
            }
          } else if (e.key === 'ArrowLeft' && currentSlide > 0) {
            goToSlide(currentSlide - 1);
          }
        }
      });

      window.addEventListener('resize', () => {
        if (!introStage.classList.contains('fade-out')) {
          resizeFlowerCanvas();
        }
        if (currentSlide === 3 && !scratchRevealed) {
          paintCoralFoil();
        }
      });

      /* ============================================================
         INITIALIZE
      ============================================================ */
      buildFlowerSprites();
      resizeFlowerCanvas();
      buildAmbientDecor();
    })();
