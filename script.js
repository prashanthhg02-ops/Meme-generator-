(() => {
  const canvas = document.getElementById('memeCanvas');
  const ctx = canvas.getContext('2d');

  const fileInput = document.getElementById('fileInput');
  const templateSelect = document.getElementById('templateSelect');

  const topTextEl = document.getElementById('topText');
  const bottomTextEl = document.getElementById('bottomText');

  const fontSizeEl = document.getElementById('fontSize');
  const strokeWidthEl = document.getElementById('strokeWidth');
  const textColorEl = document.getElementById('textColor');

  const topYEl = document.getElementById('topY');
  const bottomYEl = document.getElementById('bottomY');

  const fontSizeOut = document.getElementById('fontSizeOut');
  const strokeWidthOut = document.getElementById('strokeWidthOut');
  const topYOut = document.getElementById('topYOut');
  const bottomYOut = document.getElementById('bottomYOut');

  const capsToggle = document.getElementById('capsToggle');
  const randomizeBtn = document.getElementById('randomize');
  const downloadBtn = document.getElementById('download');
  const resetBtn = document.getElementById('reset');

  const imgStatus = document.getElementById('imgStatus');
  const overlayHint = document.querySelector('.overlayHint');

  const state = {
    img: null,
    caps: true,
  };

  const samples = {
    sample1: {
      // Inline SVG data URL (no network dependency)
      src: svgDataUrl({
        bg1: '#ff6b6b',
        bg2: '#ffd93d',
        label: 'HAPPY DAY',
      }),
    },
    sample2: {
      src: svgDataUrl({
        bg1: '#00c2ff',
        bg2: '#7c5cff',
        label: 'CODE TIME',
      }),
    },
    sample3: {
      src: svgDataUrl({
        bg1: '#2bd673',
        bg2: '#00c2ff',
        label: 'STAY COOL',
      }),
    },
  };

  function svgDataUrl({ bg1, bg2, label }) {
    const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="900" height="540" viewBox="0 0 900 540">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${bg1}"/>
      <stop offset="1" stop-color="${bg2}"/>
    </linearGradient>
    <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="10" stdDeviation="10" flood-color="#000" flood-opacity="0.35"/>
    </filter>
  </defs>
  <rect width="900" height="540" fill="url(#g)"/>
  <g filter="url(#shadow)">
    <rect x="110" y="160" width="680" height="220" rx="26" fill="rgba(0,0,0,0.22)" stroke="rgba(255,255,255,0.35)"/>
    <text x="450" y="290" text-anchor="middle" font-size="54" font-weight="800" font-family="ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Arial" fill="#ffffff" opacity="0.95">${escapeXml(label)}</text>
  </g>
  <g opacity="0.22">
    <circle cx="120" cy="80" r="50" fill="#fff"/>
    <circle cx="780" cy="100" r="70" fill="#fff"/>
    <circle cx="760" cy="420" r="60" fill="#fff"/>
  </g>
</svg>`;

    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }

  function escapeXml(str) {
    return String(str)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '<')
      .replaceAll('>', '>')
      .replaceAll('"', '"')
      .replaceAll("'", '&apos;');
  }

  function fitImage(img) {
    const cw = canvas.width;
    const ch = canvas.height;

    const scale = Math.max(cw / img.width, ch / img.height);
    const w = img.width * scale;
    const h = img.height * scale;
    const x = (cw - w) / 2;
    const y = (ch - h) / 2;

    return { x, y, w, h };
  }

  function applyCaps(text) {
    return state.caps ? String(text).toUpperCase() : String(text);
  }

  function clearCanvas() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // nice base
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  function drawText(text, yPercent) {
    if (!text) return;

    const cw = canvas.width;
    const ch = canvas.height;

    const fontSize = Number(fontSizeEl.value);
    const strokeWidth = Number(strokeWidthEl.value);
    const color = textColorEl.value;

    ctx.font = `900 ${fontSize}px ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';

    const x = cw / 2;
    const y = (ch * (yPercent / 100));

    // Auto-shrink if too wide
    let displayText = text;
    const maxWidth = cw - 40;

    while (ctx.measureText(displayText).width > maxWidth && fontSize > 18) {
      const next = fontSize - 2;
      ctx.font = `900 ${next}px ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Arial`;
      if (ctx.measureText(displayText).width <= maxWidth) break;
      displayText = displayText;
    }

    // stroke then fill
    ctx.lineWidth = strokeWidth;
    ctx.strokeStyle = 'black';
    ctx.fillStyle = color;

    ctx.strokeText(displayText, x, y);
    ctx.fillText(displayText, x, y);
  }

  function redraw() {
    clearCanvas();

    if (state.img) {
      const { x, y, w, h } = fitImage(state.img);
      ctx.drawImage(state.img, x, y, w, h);
      overlayHint.style.display = 'none';
      imgStatus.textContent = 'Ready';
    } else {
      overlayHint.style.display = 'flex';
      imgStatus.textContent = 'No image selected';
      return;
    }

    // Top
    drawText(applyCaps(topTextEl.value).trim(), Number(topYEl.value));

    // Bottom: place from bottom using yPercent distance from bottom
    const bottomPercentFromTop = 100 - Number(bottomYEl.value);
    const bottomY = (canvas.height * (bottomPercentFromTop / 100));

    // Because drawText uses y as top baseline, we adjust by estimating font size
    // We'll temporarily set y and render directly.
    const text = applyCaps(bottomTextEl.value).trim();
    if (text) {
      const cw = canvas.width;
      const fontSize = Number(fontSizeEl.value);
      const strokeWidth = Number(strokeWidthEl.value);
      const color = textColorEl.value;

      ctx.font = `900 ${fontSize}px ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Arial`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';

      const maxWidth = cw - 40;
      let displayText = text;
      while (ctx.measureText(displayText).width > maxWidth && fontSize > 18) {
        const next = fontSize - 2;
        ctx.font = `900 ${next}px ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Arial`;
        if (ctx.measureText(displayText).width <= maxWidth) break;
      }

      ctx.lineWidth = strokeWidth;
      ctx.strokeStyle = 'black';
      ctx.fillStyle = color;

      // subtract a little so it doesn't overflow the bottom
      const y = bottomY - (Number(fontSizeEl.value) * 0.85);
      ctx.strokeText(displayText, cw / 2, y);
      ctx.fillText(displayText, cw / 2, y);
    }
  }

  function loadImageFromUrl(url) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = url;
    });
  }

  async function setImage(img) {
    state.img = img;
    redraw();
  }

  fileInput.addEventListener('change', async () => {
    const file = fileInput.files && fileInput.files[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    try {
      const img = await loadImageFromUrl(url);
      await setImage(img);
      imgStatus.textContent = file.name;
      templateSelect.value = '';
    } catch {
      imgStatus.textContent = 'Failed to load image';
    }
  });

  templateSelect.addEventListener('change', async () => {
    const key = templateSelect.value;
    if (!key) return;
    try {
      const img = await loadImageFromUrl(samples[key].src);
      await setImage(img);
      imgStatus.textContent = 'Sample loaded';
    } catch {
      imgStatus.textContent = 'Failed to load sample';
    }
  });

  function bindInputs() {
    const inputs = [
      topTextEl,
      bottomTextEl,
      fontSizeEl,
      strokeWidthEl,
      textColorEl,
      topYEl,
      bottomYEl,
    ];

    for (const el of inputs) {
      el.addEventListener('input', () => {
        syncOutputs();
        redraw();
      });
      el.addEventListener('change', () => {
        syncOutputs();
        redraw();
      });
    }
  }

  function syncOutputs() {
    fontSizeOut.value = fontSizeEl.value;
    strokeWidthOut.value = strokeWidthEl.value;
    topYOut.value = topYEl.value;
    bottomYOut.value = bottomYEl.value;

    fontSizeOut.textContent = fontSizeEl.value;
    strokeWidthOut.textContent = strokeWidthEl.value;
    topYOut.textContent = topYEl.value;
    bottomYOut.textContent = bottomYEl.value;
  }

  capsToggle.addEventListener('click', () => {
    state.caps = !state.caps;
    capsToggle.textContent = state.caps ? 'ON' : 'OFF';
    redraw();
  });

  randomizeBtn.addEventListener('click', () => {
    const topPool = [
      'I DID NOT ASK',
      'WHY IS IT SO HARD',
      'ME AFTER',
      'EXPECTATIONS',
      'WORKING AS INTENDED',
      'I SWEAR I WROTE TESTS',
    ];
    const bottomPool = [
      'BUT HERE WE ARE',
      'FOR ONE (1) BUG',
      'IN PRODUCTION',
      'AND STILL NO TIME',
      'EVERY SINGLE TIME',
      'PLEASE SEND HELP',
    ];

    const pick = arr => arr[Math.floor(Math.random() * arr.length)];
    topTextEl.value = pick(topPool);
    bottomTextEl.value = pick(bottomPool);
    redraw();
  });

  downloadBtn.addEventListener('click', () => {
    if (!state.img) return;
    const a = document.createElement('a');
    a.download = 'meme.png';
    a.href = canvas.toDataURL('image/png');
    a.click();
  });

  resetBtn.addEventListener('click', () => {
    fileInput.value = '';
    templateSelect.value = '';
    state.img = null;

    topTextEl.value = 'TOP TEXT';
    bottomTextEl.value = 'BOTTOM TEXT';

    fontSizeEl.value = '64';
    strokeWidthEl.value = '6';
    textColorEl.value = '#ffffff';

    topYEl.value = '10';
    bottomYEl.value = '10';

    state.caps = true;
    capsToggle.textContent = 'ON';

    syncOutputs();
    redraw();
  });

  // init
  syncOutputs();
  bindInputs();
  redraw();
})();

