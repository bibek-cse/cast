// Which built-in mirroring works from which device to which screen.
(function () {
  var FROM = { windows: 'Windows laptop', mac: 'Mac', android: 'Android phone', iphone: 'iPhone or iPad', linux: 'Linux or Chromebook' };
  var TO = { cast: 'Google TV, Android TV or Chromecast', miracast: 'Samsung, LG or another smart TV', airplay: 'Apple TV or a TV with AirPlay', laptop: 'Another laptop', plain: 'A plain monitor or older TV' };
  var chrome = ['Put the laptop and TV on the same Wi-Fi.', 'In Chrome, open the ⋮ menu, then <b>Cast, save and share</b>, then <b>Cast</b>.', 'Open <b>Sources</b>, choose <b>Cast screen</b>, and pick your TV.'];
  var winK = ['Turn Wi-Fi on. An internet connection isn\'t needed.', 'Press <b>Windows + K</b>.', 'Pick your TV. If the TV asks, allow the connection.', 'Press <b>Windows + P</b> to choose between a copy of your screen and extra desktop space.'];
  var air = ['Put both on the same Wi-Fi.', 'Open <b>Control Centre</b> and tap <b>Screen Mirroring</b>.', 'Pick the TV. Type the code it shows if it asks.'];
  var useCode = 'Use <a href="#t-code">the code at the top of this page</a> instead.';
  var phoneNo = 'You can still send photos, videos or the camera with <a href="#t-code">the code at the top</a>.';
  var A = {
    windows: {
      cast: ['Cast from Chrome', chrome, 'Edge has the same thing under More tools, Cast media to device.', 'cast'],
      miracast: ['Windows + K', winK, 'TV missing from the list? Some models only listen while their Screen Share or Screen Mirroring input is open.'],
      airplay: ['Windows can\'t send to AirPlay', null, 'Try <b>Windows + K</b> anyway, since many of these TVs also accept Windows. Otherwise: ' + useCode],
      laptop: ['The code is quickest', null, useCode + ' For Windows to Windows without internet, install the optional feature <b>Wireless Display</b> on the receiving laptop, open its Connect app, then press <b>Windows + K</b> on yours.'],
      plain: ['Plug in a receiver once', ['Buy a Miracast display adapter or a Chromecast / Google TV stick.', 'Plug it into the monitor\'s HDMI port and leave it there.', 'From then on, press <b>Windows + K</b> for Miracast, or cast from Chrome for Google.'], 'Have an old laptop? Connect it to the monitor, open the screen page on it, and use the code.']
    },
    mac: {
      cast: ['Cast from Chrome', chrome, 'macOS asks once for screen recording permission.', 'cast'],
      miracast: ['Try AirPlay first', air, 'Many Samsung and LG TVs from about 2018 onward accept AirPlay. If yours isn\'t listed, ' + useCode.toLowerCase().replace('use ', 'use ')],
      airplay: ['AirPlay', air, ''],
      laptop: ['The code is quickest', null, useCode + ' Between two recent Macs, turn on <b>AirPlay Receiver</b> on the other Mac and use Screen Mirroring.'],
      plain: ['Plug in a receiver once', ['Plug an Apple TV, or a Chromecast / Google TV stick, into the monitor.', 'Use Screen Mirroring for Apple TV, or cast from Chrome for Google.'], 'Have an old laptop? Connect it to the monitor, open the screen page on it, and use the code.']
    },
    android: {
      cast: ['Cast from quick settings', ['Put the phone and TV on the same Wi-Fi.', 'Swipe down twice and tap <b>Cast</b> or <b>Screen Cast</b>.', 'Pick your TV and choose the whole screen.'], 'No such tile? Open the Google Home app, tap the TV, then <b>Cast my screen</b>.'],
      miracast: ['Your phone\'s mirroring tile', ['Turn Wi-Fi on and swipe down twice.', 'Tap the mirroring tile: <b>Smart View</b> on Samsung, <b>Cast</b> or <b>Wireless display</b> on most others.', 'Pick your TV and allow the connection if it asks.'], 'Google Pixel phones can\'t do this. They only mirror to Google TV and Chromecast.'],
      airplay: ['Android can\'t send to AirPlay', null, 'Check whether the TV also accepts Cast or Miracast. ' + phoneNo],
      laptop: ['Turn the Windows laptop into a receiver', ['On the laptop, open Settings, System, <b>Projecting to this PC</b>, and add the <b>Wireless Display</b> feature.', 'Launch its <b>Connect</b> app.', 'On the phone, tap Smart View, Cast or Wireless display and pick the laptop.'], 'Pixel phones can\'t do this. ' + phoneNo],
      plain: ['Plug in a receiver once', ['Buy a Chromecast / Google TV stick, which works with nearly every Android phone.', 'Plug it into HDMI and leave it there.', 'Tap <b>Cast</b> on the phone from then on.'], 'A Miracast adapter also works with Samsung and most phones other than Pixel.']
    },
    iphone: {
      cast: ['iPhone can\'t mirror its whole screen to Google TV', null, 'First check Screen Mirroring, since some of these TVs also have AirPlay. Apps such as YouTube have their own Cast button. ' + phoneNo],
      miracast: ['Try AirPlay', air, 'Many Samsung and LG TVs from about 2018 onward accept it. If yours isn\'t listed, the iPhone can\'t mirror to it. ' + phoneNo],
      airplay: ['AirPlay', air, ''],
      laptop: ['Works with a recent Mac', ['On the Mac, open System Settings, General, <b>AirDrop &amp; Handoff</b>, and turn on <b>AirPlay Receiver</b>.', 'On the iPhone, open Control Centre and tap <b>Screen Mirroring</b>.', 'Pick the Mac.'], 'Windows has no built-in AirPlay receiver. ' + phoneNo],
      plain: ['Plug in an Apple TV once', ['Plug the Apple TV into the monitor\'s HDMI port and leave it there.', 'Use <b>Screen Mirroring</b> on the iPhone from then on.'], '']
    },
    linux: {
      cast: ['Cast from Chrome', chrome, '', 'cast'],
      miracast: ['Use the code', null, useCode + ' On GNOME, the Network Displays app can also reach Miracast TVs.'],
      airplay: ['Use the code', null, useCode],
      laptop: ['Use the code', null, useCode],
      plain: ['Plug in a receiver once', ['Plug a Chromecast / Google TV stick into the monitor.', 'Cast from Chrome from then on.'], 'Have an old laptop? Connect it to the monitor, open the screen page on it, and use the code.']
    }
  };
  A.mac.miracast[2] = 'Many Samsung and LG TVs from about 2018 onward accept AirPlay. If yours isn\'t listed: ' + useCode;
  var ua = navigator.userAgent;
  var me = /iPhone|iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? 'iphone' : /Android/.test(ua) ? 'android' : /Windows/.test(ua) ? 'windows' : /Macintosh/.test(ua) ? 'mac' : 'linux';
  window.DEVICE = me;
  function radios(id, map, sel) {
    document.getElementById(id).innerHTML = Object.keys(map).map(function (k) {
      return '<label><input type="radio" name="' + id + '" value="' + k + '"' + (k === sel ? ' checked' : '') + '>' + map[k] + '</label>';
    }).join('');
  }
  function show() {
    var a = A[document.querySelector('[name=from]:checked').value][document.querySelector('[name=to]:checked').value];
    document.getElementById('answer').innerHTML = '<h3>' + a[0] + '</h3>' + (a[1] ? '<ol><li>' + a[1].join('</li><li>') + '</li></ol>' : '') +
      (a[3] && window.PresentationRequest && me !== 'android' ? '<p><button class="go" id="castbtn">Find my TV from here</button></p>' : '') + (a[2] ? '<p>' + a[2] + '</p>' : '');
  }
  radios('from', FROM, me); radios('to', TO, me === 'iphone' || me === 'mac' ? 'airplay' : 'cast');
  document.querySelector('.pick').addEventListener('change', show); show();
})();
