(() => {
  'use strict';

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const state = {
    type: 'url', template: 'classic', frame: 'none', dot: 'square',
    foreground: '#17231d', background: '#ffffff', eye: 'square',
    colorMode: 'solid', gradientEnd: '#76a64e', error: 'H', logo: null, logoName: '', qr: null, scanner: null,
    scannerRunning: false, lastPayload: '', toastTimer: null
  };

  const templates = {
    classic: { foreground: '#17231d', background: '#ffffff', dot: 'square', eye: 'square', frame: 'none', title: 'Scan to explore', subtitle: 'Point your camera here' },
    fresh: { foreground: '#315b35', background: '#f2f8e9', dot: 'rounded', eye: 'extra-rounded', frame: 'bold', title: "Let’s connect", subtitle: 'A little closer, one scan away' },
    midnight: { foreground: '#25372d', background: '#ffffff', dot: 'dots', eye: 'extra-rounded', frame: 'scan', title: 'Discover more', subtitle: 'Your next stop starts here' },
    warm: { foreground: '#8b5140', background: '#fffaf5', dot: 'classy', eye: 'dot', frame: 'ticket', title: 'Scan & say hello', subtitle: 'We would love to hear from you' },
    ocean: { foreground: '#2e6272', background: '#f0f8fa', dot: 'rounded', eye: 'dot', frame: 'simple', title: 'Explore online', subtitle: 'Find us wherever you are' },
    mono: { foreground: '#141714', background: '#ffffff', dot: 'square', eye: 'square', frame: 'simple', title: 'Scan here', subtitle: 'Simple. Direct. Connected.' }
  };

  const frameClasses = ['none', 'simple', 'scan', 'bold', 'ticket'];
  const contentFieldTemplates = {
    url: `<label class="field-label" for="websiteInput">Website URL</label><div class="input-wrap"><span class="input-prefix">↗</span><input id="websiteInput" type="url" placeholder="https://yourwebsite.com" value="https://jaihodigital.com" autocomplete="url"><button class="input-clear" id="clearWebsite" aria-label="Clear URL">×</button></div><div class="field-hint">Include https:// for the best scanning experience.</div>`,
    text: `<label class="field-label" for="textContent">Your text</label><textarea class="text-input" id="textContent" maxlength="1200" rows="4" placeholder="Type a message, address, instructions or anything you want to share.">Hello from SimpleQR!</textarea><div class="field-hint">Text is encoded directly into the QR code. Longer text creates a denser code.</div>`,
    wifi: `<div class="field-grid"><div class="form-field"><label for="wifiName">Network name (SSID)</label><input id="wifiName" placeholder="Your Wi-Fi name" value="Guest Wi-Fi"></div><div class="form-field"><label for="wifiSecurity">Security</label><select id="wifiSecurity" class="select-input"><option value="WPA">WPA / WPA2</option><option value="WEP">WEP</option><option value="nopass">No password</option></select></div></div><div class="form-field" id="wifiPasswordField"><label for="wifiPassword">Password</label><input id="wifiPassword" type="text" placeholder="Wi-Fi password" value="welcome123"></div><div class="field-hint">Guests can join your network by scanning this code on supported phones.</div>`,
    email: `<div class="form-field"><label for="emailTo">Email address</label><input id="emailTo" type="email" placeholder="hello@example.com" value="hello@jaihodigital.com"></div><div class="form-field"><label for="emailSubject">Subject (optional)</label><input id="emailSubject" placeholder="Hello!" value="Enquiry"></div><div class="form-field"><label for="emailBody">Message (optional)</label><textarea id="emailBody" class="text-input" rows="3" placeholder="Write a short message...">I would like to know more.</textarea></div>`,
    phone: `<label class="field-label" for="phoneNumber">Phone number</label><div class="input-wrap"><span class="input-prefix">＋</span><input id="phoneNumber" type="tel" placeholder="+91 98765 43210" value="+91 98765 43210"></div><div class="field-hint">Scanning opens the phone dialler with this number.</div>`,
    contact: `<div class="field-grid"><div class="form-field"><label for="contactFirst">First name</label><input id="contactFirst" placeholder="First name" value="Jaiho"></div><div class="form-field"><label for="contactLast">Last name</label><input id="contactLast" placeholder="Last name" value="Team"></div></div><div class="form-field"><label for="contactOrg">Company / organization</label><input id="contactOrg" placeholder="Company name" value="Jaiho TechServe"></div><div class="field-grid"><div class="form-field"><label for="contactPhone">Phone</label><input id="contactPhone" type="tel" placeholder="+91 98765 43210"></div><div class="form-field"><label for="contactEmail">Email</label><input id="contactEmail" type="email" placeholder="hello@example.com"></div></div><div class="form-field"><label for="contactWebsite">Website</label><input id="contactWebsite" type="url" placeholder="https://example.com"></div><div class="field-hint">Creates a vCard contact QR that can be saved to a phone's address book.</div>`
  };

  function toast(message) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => el.classList.remove('show'), 2500);
  }

  function getPayload() {
    let value = '';
    if (state.type === 'url') {
      value = ($('#websiteInput')?.value || '').trim();
      if (value && !/^[a-zA-Z][a-zA-Z\d+.-]*:/.test(value)) value = `https://${value}`;
    } else if (state.type === 'text') {
      value = ($('#textContent')?.value || '').trim();
    } else if (state.type === 'wifi') {
      const ssid = ($('#wifiName')?.value || '').trim();
      const security = $('#wifiSecurity')?.value || 'WPA';
      const password = ($('#wifiPassword')?.value || '').trim();
      const esc = (v) => String(v).replace(/([\\;,:" ])/g, '\\$1');
      if (ssid) value = `WIFI:T:${security};S:${esc(ssid)};${security === 'nopass' ? '' : `P:${esc(password)};`}H:false;;`;
    } else if (state.type === 'email') {
      const to = ($('#emailTo')?.value || '').trim();
      const subject = ($('#emailSubject')?.value || '').trim();
      const body = ($('#emailBody')?.value || '').trim();
      if (to) value = `mailto:${to}${subject || body ? `?${[subject ? `subject=${encodeURIComponent(subject)}` : '', body ? `body=${encodeURIComponent(body)}` : ''].filter(Boolean).join('&')}` : ''}`;
    } else if (state.type === 'phone') {
      const number = ($('#phoneNumber')?.value || '').trim();
      if (number) value = `tel:${number.replace(/[^+\d]/g, '')}`;
    } else if (state.type === 'contact') {
      const first = ($('#contactFirst')?.value || '').trim();
      const last = ($('#contactLast')?.value || '').trim();
      const org = ($('#contactOrg')?.value || '').trim();
      const phone = ($('#contactPhone')?.value || '').trim();
      const email = ($('#contactEmail')?.value || '').trim();
      const website = ($('#contactWebsite')?.value || '').trim();
      const vcardEscape = (text) => String(text).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/;/g, '\\;').replace(/,/g, '\\,');
      if (first || last || org || phone || email || website) {
        value = ['BEGIN:VCARD', 'VERSION:3.0', `N:${vcardEscape(last)};${vcardEscape(first)};;;`, `FN:${vcardEscape([first,last].filter(Boolean).join(' ')) || vcardEscape(org)}`, org ? `ORG:${vcardEscape(org)}` : '', phone ? `TEL;TYPE=CELL:${vcardEscape(phone)}` : '', email ? `EMAIL:${vcardEscape(email)}` : '', website ? `URL:${vcardEscape(website)}` : '', 'END:VCARD'].filter(Boolean).join('\n');
      }
    }
    return value;
  }

  function getSafeFileName() {
    const value = getPayload();
    let name = 'simpleqr-code';
    if (state.type === 'url') {
      try { name = new URL(value).hostname.replace(/^www\./, '').replace(/[^a-z0-9.-]/gi, '-') || name; } catch (_) { /* use default */ }
    }
    return name.toLowerCase().slice(0, 48);
  }

  function qrOptions(data) {
    return {
      width: 640,
      height: 640,
      type: 'svg',
      data: data || 'https://example.com',
      margin: 12,
      qrOptions: { errorCorrectionLevel: state.logo ? 'H' : state.error },
      image: state.logo || undefined,
      imageOptions: { hideBackgroundDots: true, imageSize: 0.28, margin: 7, crossOrigin: 'anonymous' },
      dotsOptions: { color: state.foreground, gradient: state.colorMode === 'gradient' ? { type: 'linear', rotation: Math.PI / 4, colorStops: [{ offset: 0, color: state.foreground }, { offset: 1, color: state.gradientEnd }] } : undefined, type: state.dot },
      cornersSquareOptions: { color: state.foreground, gradient: state.colorMode === 'gradient' ? { type: 'linear', rotation: Math.PI / 4, colorStops: [{ offset: 0, color: state.foreground }, { offset: 1, color: state.gradientEnd }] } : undefined, type: state.eye },
      cornersDotOptions: { color: state.foreground, gradient: state.colorMode === 'gradient' ? { type: 'linear', rotation: Math.PI / 4, colorStops: [{ offset: 0, color: state.foreground }, { offset: 1, color: state.gradientEnd }] } : undefined, type: state.eye === 'dot' ? 'dot' : 'square' },
      backgroundOptions: { color: state.background }
    };
  }

  function renderQRCode() {
    const mount = $('#qrCode');
    if (!mount) return;
    if (typeof window.QRCodeStyling !== 'function') {
      mount.innerHTML = '<div style="font-size:10px;color:#9b665b;text-align:center;padding:45px 12px">QR library could not load.<br>Check your internet connection and refresh.</div>';
      return;
    }
    const payload = getPayload();
    state.lastPayload = payload;
    const options = qrOptions(payload);
    if (!state.qr) {
      state.qr = new window.QRCodeStyling(options);
      mount.innerHTML = '';
      state.qr.append(mount);
    } else {
      state.qr.update(options);
    }
    updateDesignCard();
  }

  let renderTimer = null;
  function queueRender() {
    clearTimeout(renderTimer);
    renderTimer = setTimeout(renderQRCode, 110);
  }

  function updateDesignCard() {
    const card = $('#designCard');
    const title = $('#designTitle');
    const subtitle = $('#designSubtitle');
    if (!card) return;
    card.classList.remove(...frameClasses.map((name) => `frame-${name}`));
    card.classList.add(`frame-${state.frame}`);
    card.style.backgroundColor = state.frame === 'none' ? state.background : '';
    card.style.color = state.frame === 'none' ? state.foreground : '';
    $('#qrPaper').style.backgroundColor = state.background;
    title.textContent = $('#frameTitle')?.value || '';
    subtitle.textContent = $('#frameSubtitle')?.value || '';
    const position = $('#textPosition')?.value || 'bottom';
    title.style.order = position === 'top' ? '1' : '3';
    $('#designEyebrow').style.order = position === 'top' ? '0' : '1';
    $('#qrPaper').style.order = '2';
    subtitle.style.order = position === 'top' ? '4' : '4';
    $('#designBrand').style.order = '5';
    $('#designEyebrow').style.display = state.frame === 'none' ? 'none' : 'block';
    $('#designBrand').style.display = state.frame === 'none' ? 'none' : 'block';
    $('#designBrand').innerHTML = state.frame === 'none' ? '' : 'MADE WITH <b>SimpleQR</b>';
    $('#foregroundHex').textContent = state.foreground.toUpperCase();
    $('#backgroundHex').textContent = state.background.toUpperCase();
    $('#gradientEndHex').textContent = state.gradientEnd.toUpperCase();
  }

  function selectTemplate(name) {
    const preset = templates[name];
    if (!preset) return;
    state.template = name;
    state.foreground = preset.foreground;
    state.background = preset.background;
    state.colorMode = 'solid';
    $('#colorMode').value = 'solid';
    $('#gradientExtra').hidden = true;
    state.dot = preset.dot;
    state.eye = preset.eye;
    state.frame = preset.frame;
    $('#foregroundColor').value = state.foreground;
    $('#backgroundColor').value = state.background;
    $('#eyeStyle').value = state.eye;
    $('#frameTitle').value = preset.title;
    $('#frameSubtitle').value = preset.subtitle;
    $$('.template-card').forEach((el) => el.classList.toggle('selected', el.dataset.template === name));
    $$('.shape-option').forEach((el) => el.classList.toggle('selected', el.dataset.dot === state.dot));
    $$('.frame-option').forEach((el) => el.classList.toggle('selected', el.dataset.frame === state.frame));
    renderQRCode();
    toast(`${name[0].toUpperCase()}${name.slice(1)} style applied`);
  }

  function setView(view) {
    const valid = ['create', 'templates', 'scanner', 'history'];
    if (!valid.includes(view)) return;
    $$('.view').forEach((el) => el.classList.toggle('active', el.id === `view-${view}`));
    $$('.nav-link').forEach((el) => el.classList.toggle('active', el.dataset.view === view));
    const labels = { create: 'Create QR', templates: 'Templates', scanner: 'QR scanner', history: 'Recent designs' };
    $('#breadcrumbCurrent').textContent = labels[view];
    $('#sidebar').classList.remove('open');
    if (view === 'history') renderHistory();
    if (view === 'create') queueRender();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function setContentType(type) {
    state.type = type;
    $$('.content-tab').forEach((el) => el.classList.toggle('active', el.dataset.type === type));
    $('#contentFields').innerHTML = contentFieldTemplates[type];
    if (type === 'wifi') {
      $('#wifiSecurity').addEventListener('change', () => {
        $('#wifiPasswordField').style.display = $('#wifiSecurity').value === 'nopass' ? 'none' : 'block';
        queueRender();
      });
    }
    if (type === 'url') $('#clearWebsite').addEventListener('click', () => { $('#websiteInput').value = ''; queueRender(); $('#websiteInput').focus(); });
    $('#contentFields').addEventListener('input', queueRender);
    $('#contentFields').addEventListener('change', queueRender);
    queueRender();
  }

  function fileToDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  function blobToDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  function escapeXml(text) {
    return String(text ?? '').replace(/[<>&'\"]/g, (char) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[char]));
  }

  function wrapQrSvg(qrDataUrl) {
    const cardBg = state.frame === 'scan' ? '#203128' : state.frame === 'bold' ? '#d4ef9a' : state.frame === 'ticket' ? '#fffefa' : state.frame === 'ocean' ? '#f0f8fa' : state.frame === 'warm' ? '#fffaf5' : state.background;
    const ink = state.frame === 'scan' ? '#f0f7e7' : state.frame === 'bold' ? '#263b2a' : state.frame === 'warm' ? '#8b5140' : state.frame === 'ocean' ? '#2e6272' : state.foreground;
    const muted = state.frame === 'scan' ? '#c5d2be' : state.frame === 'bold' ? '#597544' : '#849087';
    const frameStroke = state.frame === 'simple' ? '#dce4d6' : state.frame === 'ticket' ? '#829a73' : 'none';
    const title = escapeXml($('#frameTitle').value || '');
    const subtitle = escapeXml($('#frameSubtitle').value || '');
    const eyebrow = state.frame === 'none' ? '' : `<text x="600" y="104" text-anchor="middle" fill="${muted}" font-family="Arial,sans-serif" font-size="24" font-weight="700" letter-spacing="5">YOUR LINK, ONE SCAN AWAY</text>`;
    const brand = state.frame === 'none' ? '' : `<text x="600" y="1088" text-anchor="middle" fill="${muted}" font-family="Arial,sans-serif" font-size="19" font-weight="700" letter-spacing="3">MADE WITH <tspan fill="${state.frame === 'scan' ? '#d0f188' : '#688d44'}">SimpleQR</tspan></text>`;
    const border = state.frame === 'simple' ? `<rect x="32" y="32" width="1136" height="1336" rx="22" fill="none" stroke="${frameStroke}" stroke-width="3"/>` : state.frame === 'ticket' ? `<rect x="28" y="28" width="1144" height="1336" rx="8" fill="none" stroke="${frameStroke}" stroke-width="3" stroke-dasharray="11 9"/>` : '';
    const titleY = ($('#textPosition').value === 'top') ? 160 : 1060;
    const subtitleY = ($('#textPosition').value === 'top') ? 1110 : 1110;
    const qrY = ($('#textPosition').value === 'top') ? 270 : 150;
    const titleFont = title.length > 27 ? 34 : 44;
    const qrImage = `<image href="${qrDataUrl}" x="200" y="${qrY}" width="800" height="800" preserveAspectRatio="xMidYMid meet"/>`;
    const bottomTitleY = ($('#textPosition').value === 'top') ? titleY : 1030;
    const bottomSubtitleY = ($('#textPosition').value === 'top') ? 1100 : 1080;
    return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1200" height="1400" viewBox="0 0 1200 1400"><rect width="1200" height="1400" rx="30" fill="${cardBg}"/>${border}${eyebrow}<text x="600" y="${bottomTitleY}" text-anchor="middle" fill="${ink}" font-family="Arial,sans-serif" font-size="${titleFont}" font-weight="700">${title}</text>${qrImage}<text x="600" y="${bottomSubtitleY}" text-anchor="middle" fill="${muted}" font-family="Arial,sans-serif" font-size="25">${subtitle}</text>${brand.replace('y=\"1088\"', 'y=\"1320\"')}</svg>`;
  }

  async function createExportBlob(format) {
    if (!state.qr) throw new Error('The QR code is not ready yet.');
    const raw = await state.qr.getRawData('svg');
    const qrDataUrl = await blobToDataUrl(raw);
    const svgString = wrapQrSvg(qrDataUrl);
    if (format === 'svg') return new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const objectUrl = URL.createObjectURL(svgBlob);
    try {
      const image = new Image();
      image.decoding = 'async';
      await new Promise((resolve, reject) => { image.onload = resolve; image.onerror = reject; image.src = objectUrl; });
      const canvas = document.createElement('canvas');
      canvas.width = 1800;
      canvas.height = 1800;
      const context = canvas.getContext('2d');
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (!blob) throw new Error('Could not create PNG image.');
      return blob;
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1200);
  }

  async function downloadDesign(format) {
    try {
      if (!getPayload()) { toast('Add some content before downloading.'); return; }
      const blob = await createExportBlob(format);
      downloadBlob(blob, `${getSafeFileName()}-simpleqr.${format}`);
      toast(`${format.toUpperCase()} downloaded`);
    } catch (error) {
      console.error(error);
      toast(error.message || 'Could not export this QR code.');
    }
  }

  function getSettingsSnapshot() {
    return {
      type: state.type, template: state.template, frame: state.frame, dot: state.dot,
      foreground: state.foreground, background: state.background, eye: state.eye,
      colorMode: state.colorMode, gradientEnd: state.gradientEnd, error: state.error, logo: state.logo, logoName: state.logoName,
      frameTitle: $('#frameTitle').value, frameSubtitle: $('#frameSubtitle').value,
      textPosition: $('#textPosition').value, payload: getPayload(),
      fields: Object.fromEntries(['websiteInput','textContent','wifiName','wifiSecurity','wifiPassword','emailTo','emailSubject','emailBody','phoneNumber','contactFirst','contactLast','contactOrg','contactPhone','contactEmail','contactWebsite'].map((id) => [id, $(`#${id}`)?.value ?? '']))
    };
  }

  async function saveDesign() {
    try {
      if (!getPayload()) { toast('Add some content before saving.'); return; }
      const png = await state.qr.getRawData('png');
      const thumbnail = await blobToDataUrl(png);
      const item = { id: Date.now(), title: $('#frameTitle').value || getSafeFileName(), createdAt: new Date().toISOString(), settings: getSettingsSnapshot(), thumbnail };
      const history = JSON.parse(localStorage.getItem('simpleqr-history') || '[]');
      history.unshift(item);
      localStorage.setItem('simpleqr-history', JSON.stringify(history.slice(0, 8)));
      toast('Design saved on this device');
    } catch (error) {
      console.error(error);
      toast('Could not save. Browser storage may be full.');
    }
  }

  function restoreDesign(item) {
    const s = item.settings;
    if (s.type !== state.type) setContentType(s.type);
    if (s.fields) Object.entries(s.fields).forEach(([id, value]) => { const field = $(`#${id}`); if (field) field.value = value; });
    state.template = s.template; state.frame = s.frame; state.dot = s.dot;
    state.foreground = s.foreground; state.background = s.background; state.eye = s.eye;
    state.colorMode = s.colorMode || 'solid'; state.gradientEnd = s.gradientEnd || '#76a64e';
    $('#colorMode').value = state.colorMode; $('#gradientEnd').value = state.gradientEnd; $('#gradientExtra').hidden = state.colorMode !== 'gradient';
    state.error = s.error; state.logo = s.logo; state.logoName = s.logoName;
    $('#foregroundColor').value = state.foreground; $('#backgroundColor').value = state.background; $('#eyeStyle').value = state.eye;
    $('#frameTitle').value = s.frameTitle; $('#frameSubtitle').value = s.frameSubtitle; $('#textPosition').value = s.textPosition;
    $('#errorLevel').value = s.error;
    $('#logoFileName').textContent = s.logoName || 'Add your logo';
    $('#removeLogo').hidden = !s.logo;
    $$('.template-card').forEach((el) => el.classList.toggle('selected', el.dataset.template === s.template));
    $$('.shape-option').forEach((el) => el.classList.toggle('selected', el.dataset.dot === s.dot));
    $$('.frame-option').forEach((el) => el.classList.toggle('selected', el.dataset.frame === s.frame));
    setView('create');
    renderQRCode();
    toast('Design restored');
  }

  function renderHistory() {
    const grid = $('#historyGrid');
    let items = [];
    try { items = JSON.parse(localStorage.getItem('simpleqr-history') || '[]'); } catch (_) { items = []; }
    if (!items.length) {
      grid.innerHTML = `<div class="empty-state"><div class="empty-icon">◷</div><h2>No saved designs yet</h2><p>Save a QR design and it will be available here on this device.</p><button class="button button-dark" data-view="create">Create your first QR</button></div>`;
      return;
    }
    grid.innerHTML = items.map((item, index) => `<article class="history-item"><div class="history-thumb">${item.thumbnail ? `<img src="${item.thumbnail}" alt="QR thumbnail">` : '⌗'}</div><div class="history-info"><strong>${escapeXml(item.title || 'Untitled design')}</strong><small>${new Date(item.createdAt).toLocaleDateString()} · ${escapeXml(item.settings.type.toUpperCase())}</small></div><div class="history-actions"><button data-restore="${index}">Open</button><button data-delete="${index}" aria-label="Delete design">×</button></div></article>`).join('');
  }

  async function startScanner() {
    const status = $('#scannerStatus');
    if (!window.Html5Qrcode) { status.textContent = 'Scanner library did not load. Check your internet connection.'; return; }
    try {
      if (!state.scanner) state.scanner = new window.Html5Qrcode('reader');
      const cameras = await window.Html5Qrcode.getCameras();
      if (!cameras || !cameras.length) throw new Error('No camera was found on this device.');
      const cameraId = cameras.find((camera) => /back|rear|environment/i.test(camera.label))?.id || cameras[0].id;
      await state.scanner.start(cameraId, { fps: 10, qrbox: { width: 240, height: 240 }, aspectRatio: 1 }, (decodedText) => showScanResult(decodedText), () => {});
      state.scannerRunning = true;
      $('#startScanner').hidden = true;
      $('#stopScanner').hidden = false;
      status.textContent = 'Camera is active. Hold a QR code in front of the camera.';
    } catch (error) {
      console.error(error);
      status.textContent = error.message || 'Could not start camera. Check browser permissions and use HTTPS or localhost.';
    }
  }

  async function stopScanner() {
    if (state.scanner && state.scannerRunning) {
      try { await state.scanner.stop(); } catch (_) { /* already stopped */ }
      try { await state.scanner.clear(); } catch (_) { /* no-op */ }
    }
    state.scannerRunning = false;
    $('#startScanner').hidden = false;
    $('#stopScanner').hidden = true;
    $('#scannerStatus').textContent = 'Camera stopped. Start again whenever you are ready.';
  }

  function showScanResult(value) {
    const container = $('#scanResult');
    container.className = 'scan-result-value';
    container.textContent = value;
    $('#copyScanResult').disabled = false;
    $('#scannerStatus').textContent = 'QR code successfully decoded.';
    toast('QR code scanned');
    if (state.scannerRunning) stopScanner();
  }

  function bindEvents() {
    $$('.nav-link').forEach((button) => button.addEventListener('click', () => setView(button.dataset.view)));
    document.addEventListener('click', (event) => {
      const viewButton = event.target.closest('button[data-view]:not(.nav-link)');
      if (viewButton) setView(viewButton.dataset.view);
    });
    $$('.content-tab').forEach((button) => button.addEventListener('click', () => setContentType(button.dataset.type)));
    $$('.template-card, .library-card').forEach((button) => button.addEventListener('click', () => { selectTemplate(button.dataset.template); if (button.classList.contains('library-card')) setView('create'); }));

    $('#foregroundColor').addEventListener('input', (event) => { state.foreground = event.target.value; state.template = 'custom'; queueRender(); });
    $('#backgroundColor').addEventListener('input', (event) => { state.background = event.target.value; state.template = 'custom'; queueRender(); });
    $('#eyeStyle').addEventListener('change', (event) => { state.eye = event.target.value; queueRender(); });
    $('#colorMode').addEventListener('change', (event) => { state.colorMode = event.target.value; $('#gradientExtra').hidden = state.colorMode !== 'gradient'; queueRender(); });
    $('#gradientEnd').addEventListener('input', (event) => { state.gradientEnd = event.target.value; queueRender(); });
    $('#errorLevel').addEventListener('change', (event) => { state.error = event.target.value; queueRender(); });
    $$('#dotStyles button').forEach((button) => button.addEventListener('click', () => { state.dot = button.dataset.dot; $$('#dotStyles button').forEach((el) => el.classList.toggle('selected', el === button)); queueRender(); }));
    $$('#frameOptions button').forEach((button) => button.addEventListener('click', () => { state.frame = button.dataset.frame; $$('#frameOptions button').forEach((el) => el.classList.toggle('selected', el === button)); updateDesignCard(); }));
    ['frameTitle', 'frameSubtitle', 'textPosition'].forEach((id) => $(`#${id}`).addEventListener('input', updateDesignCard));
    $('#frameTitle').addEventListener('change', updateDesignCard);
    $('#customizeToggle').addEventListener('click', () => {
      const content = $('#customizeContent');
      const isOpen = content.hidden;
      content.hidden = !isOpen;
      $('#customizeToggle').textContent = isOpen ? 'Hide options ↑' : 'Show options ↓';
      $('#customizeToggle').setAttribute('aria-expanded', String(isOpen));
    });
    $('#uploadLogoButton').addEventListener('click', () => $('#logoInput').click());
    $('#logoDrop').addEventListener('click', (event) => { if (event.target.id !== 'uploadLogoButton') $('#logoInput').click(); });
    $('#logoInput').addEventListener('change', async (event) => {
      const file = event.target.files?.[0];
      if (!file) return;
      if (!/^image\/(png|jpeg|webp)$/.test(file.type)) { toast('Please choose a PNG, JPG or WebP image.'); return; }
      if (file.size > 350 * 1024) { toast('Please keep your logo under 350 KB for reliable local saving.'); return; }
      try {
        state.logo = await fileToDataUrl(file);
        state.logoName = file.name;
        $('#logoFileName').textContent = file.name;
        $('#removeLogo').hidden = false;
        $('#errorLevel').value = 'H'; state.error = 'H';
        queueRender(); toast('Logo added. High error correction enabled.');
      } catch (_) { toast('Could not read that image.'); }
    });
    $('#removeLogo').addEventListener('click', () => {
      state.logo = null; state.logoName = ''; $('#logoInput').value = '';
      $('#logoFileName').textContent = 'Add your logo'; $('#removeLogo').hidden = true; queueRender();
    });
    $('#downloadPng').addEventListener('click', () => downloadDesign('png'));
    $('#downloadSvg').addEventListener('click', () => downloadDesign('svg'));
    $('#saveDesignButton').addEventListener('click', saveDesign);
    $('#previewExpand').addEventListener('click', () => {
      const expanded = $('.preview-panel').classList.toggle('is-expanded');
      $('#previewExpand').textContent = expanded ? '⤡' : '⤢';
      $('#previewExpand').title = expanded ? 'Restore preview size' : 'Enlarge preview';
    });
    $('#resetButton').addEventListener('click', () => {
      state.logo = null; state.logoName = ''; state.type = 'url'; state.template = 'classic';
      $('#logoFileName').textContent = 'Add your logo'; $('#removeLogo').hidden = true; $('#logoInput').value = '';
      setContentType('url'); selectTemplate('classic'); $('#errorLevel').value = 'H'; state.error = 'H';
      toast('Editor reset');
    });
    $('#mobileMenu').addEventListener('click', () => $('#sidebar').classList.toggle('open'));
    $('#helpButton').addEventListener('click', () => $('#helpModal').hidden = false);
    $('#closeHelp').addEventListener('click', () => $('#helpModal').hidden = true);
    $('#gotIt').addEventListener('click', () => $('#helpModal').hidden = true);
    $('#helpModal').addEventListener('click', (event) => { if (event.target.id === 'helpModal') $('#helpModal').hidden = true; });
    $('#startScanner').addEventListener('click', startScanner);
    $('#stopScanner').addEventListener('click', stopScanner);
    $('#scanImageButton').addEventListener('click', () => $('#scanImageInput').click());
    $('#scanImageInput').addEventListener('change', async (event) => {
      const file = event.target.files?.[0];
      if (!file) return;
      if (!window.Html5Qrcode) { toast('Scanner library did not load.'); return; }
      try {
        if (state.scannerRunning) await stopScanner();
        if (!state.scanner) state.scanner = new window.Html5Qrcode('reader');
        const decoded = await state.scanner.scanFile(file, true);
        showScanResult(decoded);
      } catch (error) { toast(error?.message || 'No QR code found in that image.'); }
      event.target.value = '';
    });
    $('#copyScanResult').addEventListener('click', async () => {
      try { await navigator.clipboard.writeText($('#scanResult').textContent); toast('Result copied'); }
      catch (_) { toast('Clipboard access is unavailable in this browser.'); }
    });
    $('#historyGrid').addEventListener('click', (event) => {
      const restore = event.target.closest('[data-restore]');
      const remove = event.target.closest('[data-delete]');
      let items = [];
      try { items = JSON.parse(localStorage.getItem('simpleqr-history') || '[]'); } catch (_) { items = []; }
      if (restore) restoreDesign(items[Number(restore.dataset.restore)]);
      if (remove) {
        items.splice(Number(remove.dataset.delete), 1);
        localStorage.setItem('simpleqr-history', JSON.stringify(items)); renderHistory(); toast('Saved design removed');
      }
    });
  }

  function init() {
    $('#year').textContent = new Date().getFullYear();
    bindEvents();
    renderQRCode();
    updateDesignCard();
    // Re-attempt once if the CDN script finishes just after app initialization.
    setTimeout(() => { if (!state.qr && window.QRCodeStyling) renderQRCode(); }, 700);
  }

  document.addEventListener('DOMContentLoaded', init);
})();
