(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ', PREFIX = 'cablefree-';
  var phone = DEVICE === 'android' || DEVICE === 'iphone';
  var canScreen = !phone && navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia;
  var peer, conn, call, stream, photos = [], at = 0, fileUrl, wake, wanted = 0;

  var base = new URL('./', location.href);
  $('tvurl').textContent = (base.host + base.pathname).replace(/\/$/, '') + '/tv';
  function say(t) { $('status').textContent = t || ''; }
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }

  /* ---- code entry ---- */
  var cells = document.querySelectorAll('.bars i');
  function paint() {
    var v = $('code').value.toUpperCase().replace(/[^0-9A-Z]/g, '').slice(0, 6);
    if ($('code').value !== v) $('code').value = v;
    cells.forEach(function (c, i) { c.textContent = v[i] || ''; c.className = i === Math.min(v.length, 5) ? 'at' : ''; });
    return v;
  }
  $('code').addEventListener('input', paint); paint();
  $('codeform').addEventListener('submit', function (e) {
    e.preventDefault();
    var v = paint();
    if (v.length < 6) { say('The code has six characters.'); $('code').focus(); return; }
    connect(v);
  });
  var last = store('cf-last');
  if (last) { $('last').hidden = false; $('last').textContent = 'Reconnect to ' + last; $('last').onclick = function () { $('code').value = last; paint(); connect(last); }; }

  /* ---- connection ---- */
  function getPeer() {
    return new Promise(function (ok, no) {
      if (peer && peer.open) return ok(peer);
      if (peer) peer.destroy();
      var p = peer = new Peer();
      var t = setTimeout(function () { no(new Error('network')); }, 15000);
      p.on('open', function () { clearTimeout(t); ok(p); });
      p.on('disconnected', function () { setTimeout(function () { if (!p.destroyed && p.disconnected) p.reconnect(); }, 2000); });
      p.on('error', function (e) { clearTimeout(t); no(e); });
    });
  }
  function attempt(p, code) {
    return new Promise(function (ok, no) {
      var c = p.connect(PREFIX + code, { reliable: true });
      var t = setTimeout(function () { done(new Error('timeout')); }, 15000);
      function onErr(e) { if (e.type === 'peer-unavailable') done(e); }
      function done(e) { clearTimeout(t); p.off('error', onErr); if (e) { c.close(); no(e); } else ok(c); }
      p.on('error', onErr); c.on('open', function () { done(); });
    });
  }
  async function connect(code, patience) {
    var id = ++wanted, until = Date.now() + (patience || 0);
    $('connect').disabled = true; say('Connecting to ' + code + '…');
    try {
      var c;
      for (;;) {
        try { c = await attempt(await getPeer(), code); break; }
        catch (e) { if (Date.now() > until || id !== wanted) throw e; await new Promise(function (r) { setTimeout(r, 1500); }); }
      }
      if (id !== wanted) return c.close();
      conn = c;
      c.on('close', function () { if (conn === c) { reset(); say('The screen disconnected. Enter its code to connect again.'); } });
      if (!patience) store('cf-last', code);
      $('step-code').hidden = true; $('step-share').hidden = false;
      $('connected').textContent = 'Connected to ' + code;
      say('Choose what to show.');
    } catch (e) {
      if (id === wanted) say(e.type === 'peer-unavailable' ? 'No screen is showing ' + code + '. Check the code, and that the screen page is still open on the TV.'
        : e.message === 'timeout' ? 'Found the screen but couldn\'t reach it. Put both devices on the same Wi-Fi and try again.'
        : 'Couldn\'t reach the connection server. Check your internet and try again.');
    } finally { $('connect').disabled = false; }
  }
  function reset() {
    stopShare(); if (conn) { var c = conn; conn = null; c.close(); }
    $('step-share').hidden = true; $('step-code').hidden = false; say('');
  }
  $('leave').onclick = reset;
  addEventListener('pagehide', function () { if (peer) peer.destroy(); });

  /* ---- sending ---- */
  function mode() { return document.querySelector('[name=mode]:checked').value; }
  function tune() {
    if (!stream || !call || !call.peerConnection) return;
    var v = stream.getVideoTracks()[0]; if (!v) return;
    try { v.contentHint = mode(); } catch (e) {}
    call.peerConnection.getSenders().forEach(function (s) {
      if (!s.track || s.track.kind !== 'video') return;
      var p = s.getParameters(); if (!p.encodings || !p.encodings.length) return;
      p.encodings[0].maxBitrate = 12e6; p.encodings[0].maxFramerate = mode() === 'motion' ? 60 : 30;
      p.degradationPreference = mode() === 'motion' ? 'maintain-framerate' : 'maintain-resolution';
      s.setParameters(p).catch(function () {});
    });
  }
  function stereo(sdp) { return sdp.replace(/(a=fmtp:\d+ [^\r\n]*useinbandfec=1)/g, '$1;stereo=1;maxaveragebitrate=192000'); }
  function send(s, label) {
    var old = call; stream = s;
    var c = call = peer.call(conn.peer, s, { sdpTransform: stereo });
    if (old) old.close();
    var pc = c.peerConnection;
    pc.addEventListener('iceconnectionstatechange', function () {
      if (c !== call) return;
      if (/connected|completed/.test(pc.iceConnectionState)) { tune(); setTimeout(function () { route(c, label); }, 2500); }
      if (pc.iceConnectionState === 'failed') { stopShare(); say('The connection dropped. Move closer to the Wi-Fi router and share again.'); }
    });
    s.getVideoTracks().forEach(function (t) { t.addEventListener('ended', function () { if (stream === s) { stopShare(); say('Sharing stopped.'); } }); });
    $('live').hidden = false; $('photo').hidden = true; $('photonav').hidden = true; $('preview').hidden = false;
    document.querySelector('.mode').hidden = false;
    say(label); keepAwake();
  }
  async function route(c, label) {
    if (c !== call) return;
    var st = await c.peerConnection.getStats(), pair, relay = false;
    st.forEach(function (r) { if (r.type === 'candidate-pair' && r.nominated && r.state === 'succeeded') pair = r; });
    if (pair) st.forEach(function (r) { if ((r.id === pair.localCandidateId || r.id === pair.remoteCandidateId) && r.candidateType === 'relay') relay = true; });
    if (c === call && relay) say(label + ' It\'s going through a relay, so expect a softer picture. The same Wi-Fi on both devices fixes that.');
  }
  function stopShare() {
    var s = stream, c = call; stream = call = null;
    if (s) s.getTracks().forEach(function (t) { t.stop(); });
    if (c) c.close();
    if (conn && conn.open) conn.send({ t: 'clear' });
    var p = $('preview'); p.pause(); p.srcObject = null; p.removeAttribute('src'); p.controls = false; p.load();
    if (fileUrl) { URL.revokeObjectURL(fileUrl); fileUrl = null; }
    photos = []; $('live').hidden = true;
    if (wake) { wake.release().catch(function () {}); wake = null; }
  }
  $('stop').onclick = function () { stopShare(); say('Sharing stopped.'); };
  document.querySelector('.mode').addEventListener('change', tune);
  async function keepAwake() { try { if (!wake || wake.released) wake = await navigator.wakeLock.request('screen'); } catch (e) {} }
  document.addEventListener('visibilitychange', function () { if (!document.hidden && !$('live').hidden) keepAwake(); });

  $('s-screen').onclick = async function () {
    try {
      var s = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: { ideal: 60 }, width: { max: 3840 }, height: { max: 2160 } },
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }, systemAudio: 'include', surfaceSwitching: 'include' });
      if (!conn) { s.getTracks().forEach(function (t) { t.stop(); }); return; }
      clearLocal(); $('preview').muted = true; $('preview').srcObject = s; $('preview').play().catch(function () {});
      send(s, s.getAudioTracks().length ? 'Your screen and sound are on the TV.' : 'Your screen is on the TV, without sound. For sound, tick the audio box when you choose what to share.');
    } catch (e) { say(e.name === 'NotAllowedError' ? 'Screen sharing was cancelled or blocked. On a Mac, allow the browser under Privacy & Security, Screen Recording.' : 'This browser couldn\'t capture the screen. Try Chrome or Edge.'); }
  };
  $('s-camera').onclick = async function () {
    try {
      var s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } } });
      if (!conn) { s.getTracks().forEach(function (t) { t.stop(); }); return; }
      clearLocal(); $('preview').muted = true; $('preview').srcObject = s; $('preview').play().catch(function () {});
      send(s, 'The camera is on the TV.');
    } catch (e) { say('The camera is blocked. Allow it in the browser\'s site settings.'); }
  };
  $('s-files').onclick = function () { $('file').value = ''; $('file').click(); };
  function clearLocal() { if (stream || photos.length) stopShare(); }

  $('file').onchange = function () {
    var f = [].slice.call(this.files); if (!f.length || !conn) return;
    var v = f.filter(function (x) { return /^video\//.test(x.type); })[0];
    clearLocal();
    if (v) showVideo(v); else { photos = f; at = 0; showPhoto(); }
  };
  async function showPhoto() {
    var f = photos[at], n = at;
    try {
      var img = await createImageBitmap(f, { imageOrientation: 'from-image' });
      var k = Math.min(1, 3840 / img.width, 2160 / img.height), cv = document.createElement('canvas');
      cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
      var g = cv.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(img, 0, 0, cv.width, cv.height);
      var b = await new Promise(function (r) { cv.toBlob(r, 'image/jpeg', .9); });
      if (!conn || photos[n] !== f || n !== at) return;
      conn.send({ t: 'photo', data: await b.arrayBuffer() });
      if (fileUrl) URL.revokeObjectURL(fileUrl); fileUrl = URL.createObjectURL(b);
      $('photo').src = fileUrl; $('photo').hidden = false; $('preview').hidden = true;
      $('live').hidden = false; document.querySelector('.mode').hidden = true;
      $('photonav').hidden = photos.length < 2; $('count').textContent = (at + 1) + ' of ' + photos.length;
      say('The photo is on the TV.'); keepAwake();
    } catch (e) { say('This browser can\'t open ' + f.name + '. Try a JPG or PNG.'); }
  }
  $('prev').onclick = function () { at = (at + photos.length - 1) % photos.length; showPhoto(); };
  $('next').onclick = function () { at = (at + 1) % photos.length; showPhoto(); };

  async function showVideo(f) {
    var p = $('preview'); fileUrl = URL.createObjectURL(f);
    if (p.captureStream) {               // Chrome, Edge, Android: stream it live, controlled from here
      p.src = fileUrl; p.controls = true; p.muted = false;
      document.querySelector('[name=mode][value=motion]').checked = true;
      try { await p.play(); } catch (e) { say('This browser can\'t play ' + f.name + '. Try an MP4.'); return; }
      if (conn) send(p.captureStream(), 'The video is on the TV. Play and pause it here.');
    } else if (f.size > 200e6) { say('This browser can only send videos under 200 MB. Try Chrome on a laptop or Android.');
    } else {                             // Safari and Firefox: hand the file to the screen
      say('Sending the video…');
      conn.send({ t: 'video', mime: f.type, data: await f.arrayBuffer() });
      $('live').hidden = false; $('preview').hidden = true; $('photo').hidden = true; $('photonav').hidden = true; document.querySelector('.mode').hidden = true;
      say('Sending the video. It starts on the TV when it arrives.'); keepAwake();
    }
  }

  /* ---- cast to a Google TV that has nothing open ---- */
  document.addEventListener('click', async function (e) {
    if (e.target.id !== 'castbtn') return;
    var code = ''; crypto.getRandomValues(new Uint32Array(6)).forEach(function (n) { code += ALPHABET[n % ALPHABET.length]; });
    try {
      var link = await new PresentationRequest([new URL('tv/?cast#' + code, base).href]).start();
      reset(); scrollTo({ top: 0 }); link.onclose = link.onterminate = function () { if (conn && conn.peer === PREFIX + code) reset(); };
      connect(code, 30000);
    } catch (x) { if (x.name !== 'NotAllowedError' && x.name !== 'AbortError') { scrollTo({ top: 0 }); say('No castable TV found on this Wi-Fi. Use the Chrome menu steps, or the code.'); } }
  });

  /* ---- start ---- */
  if (!canScreen) { $('s-screen').hidden = true; $('s-files').className = 'go'; $('phone-note').hidden = !phone; }
  function fromHash() { var h = location.hash.slice(1).toUpperCase(); if (/^[0-9A-Z]{6}$/.test(h)) { history.replaceState(null, '', location.pathname); $('code').value = h; paint(); connect(h); } }
  addEventListener('hashchange', fromHash); fromHash();
  var prompt; addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); prompt = e; $('install').hidden = false; });
  $('install').onclick = function () { prompt.prompt(); $('install').hidden = true; };
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(function () {});
})();
