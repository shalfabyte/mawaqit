/* مواقيت مصر — سكربت الصفحة */
(function () {
  var TZ = 'Africa/Cairo';
  var PRAYERS = [
    { key: 'fajr', ar: 'الفجر', short: 'الفجر', prayer: true },
    { key: 'sunrise', ar: 'الشروق', short: 'الشروق', prayer: false },
    { key: 'dhuhr', ar: 'الظهر', short: 'الظهر', prayer: true },
    { key: 'asr', ar: 'العصر', short: 'العصر', prayer: true },
    { key: 'maghrib', ar: 'المغرب', short: 'المغرب', prayer: true },
    { key: 'isha', ar: 'العشاء', short: 'العشاء', prayer: true }
  ];
  var AR_MONTHS = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
  var AR_DAYS = ['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
  var body = document.body;
  var BASE = body.getAttribute('data-base') || './';
  var city = window.CITY || null;

  function timesFor(c, date) {
    var pt = new window.adhan.PrayerTimes(
      new window.adhan.Coordinates(c.lat, c.lon),
      date,
      window.adhan.CalculationMethod.Egyptian(),
      window.adhan.Madhab.Shafi
    );
    var o = {};
    PRAYERS.forEach(function (p) { o[p.key] = pt[p.key]; });
    return o;
  }
  function parts(d) {
    var f = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: false });
    var s = f.format(d).split(':');
    return { h: Number(s[0]), m: String(Number(s[1])).padStart(2, '0') };
  }
  function h12(d) {
    var p = parts(d), h = p.h % 24, suf = h < 12 ? 'ص' : 'م', hh = h % 12 === 0 ? 12 : h % 12;
    return { text: hh + ':' + p.m, suffix: suf };
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(d) {
    return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
  }
  function hijriText(d) {
    try {
      return new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', { timeZone: TZ, day: 'numeric', month: 'long', year: 'numeric' }).format(d);
    } catch (e) { return ''; }
  }
  function todayLine(d) {
    var wd = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, weekday: 'short' }).format(d);
    var idx = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(wd);
    var p = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, day: 'numeric', month: 'numeric', year: 'numeric' }).formatToParts(d);
    var g = function (t) { return p.filter(function (x) { return x.type === t; })[0].value; };
    return AR_DAYS[idx] + ' ' + g('day') + ' ' + AR_MONTHS[Number(g('month')) - 1] + ' ' + g('year');
  }

  /* ===== شريط المواقيت + العد التنازلي ===== */
  function renderDay() {
    if (!city || !window.adhan) return;
    var now = new Date();
    var t = timesFor(city, now);
    var next = null, nextName = '';
    for (var i = 0; i < PRAYERS.length; i++) {
      if (t[PRAYERS[i].key] > now) { next = t[PRAYERS[i].key]; nextName = PRAYERS[i].ar; break; }
    }
    var tomorrow = new Date(now.getTime() + 86400000);
    if (!next) { var tt = timesFor(city, tomorrow); next = tt.fajr; nextName = 'الفجر'; }

    var strip = document.getElementById('strip');
    if (strip) {
      strip.innerHTML = '';
      PRAYERS.forEach(function (p) {
        var cell = document.createElement('div');
        cell.className = 'pcell' + (p.key === 'sunrise' ? ' dim' : '') + (t[p.key] === next ? ' is-next' : '');
        var h = h12(t[p.key]);
        cell.innerHTML = '<div class="n">' + p.ar + '</div><div class="t">' + h.text + '</div><div class="s">' + h.suffix + '</div>';
        strip.appendChild(cell);
      });
    }
    var nameEl = document.getElementById('nextName');
    var atEl = document.getElementById('nextAt');
    if (nameEl) nameEl.textContent = nextName;
    if (atEl) { var nh = h12(next); atEl.textContent = 'الساعة ' + nh.text + ' ' + nh.suffix; }
    startCountdown(next, nextName, now);
    var hd = document.querySelectorAll('[data-hijri]');
    for (var k = 0; k < hd.length; k++) hd[k].textContent = hijriText(now);
    var dl = document.querySelectorAll('[data-today]');
    for (var j = 0; j < dl.length; j++) dl[j].textContent = todayLine(now);
    var up = document.querySelectorAll('.updated');
    for (var u = 0; u < up.length; u++) {
      if (up[u].textContent.indexOf('آخر تحديث') > -1) up[u].textContent = 'آخر تحديث للصفحة: ' + todayLine(now);
    }
  }

  var timer = null, target = null, targetName = '';
  function startCountdown(next, name, now) {
    target = next; targetName = name;
    if (timer) clearInterval(timer);
    tick();
    timer = setInterval(tick, 1000);
  }
  function tick() {
    var el = document.getElementById('count');
    if (!el || !target) return;
    var diff = target.getTime() - Date.now();
    if (diff <= 0) { renderDay(); return; }
    var s = Math.floor(diff / 1000);
    var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    el.innerHTML = pad(h) + ':' + pad(m) + ':' + pad(sec) + '<small>باقي على ' + targetName + '</small>';
  }

  /* ===== جدول الشهر ===== */
  var view = null;
  function renderMonth() {
    var host = document.getElementById('monthtable');
    if (!host || !city || !window.adhan) return;
    if (!view) { var n = new Date(); view = { y: n.getFullYear(), m: n.getMonth() }; }
    var y = view.y, m = view.m;
    var label = document.getElementById('monthlabel');
    if (label) label.textContent = AR_MONTHS[m] + ' ' + y;
    var rows = '', days = new Date(y, m + 1, 0).getDate();
    var todayKey = ymd(new Date());
    for (var d = 1; d <= days; d++) {
      var date = new Date(y, m, d, 12, 0, 0);
      var t = timesFor(city, date);
      var wd = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, weekday: 'short' }).format(date);
      var idx = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(wd);
      var key = y + '-' + pad(m + 1) + '-' + pad(d);
      rows += '<tr class="' + (key === todayKey ? 'today' : '') + (idx === 5 ? ' friday' : '') + '">' +
        '<td class="day">' + AR_DAYS[idx] + '</td>' +
        '<td>' + d + '</td>' +
        PRAYERS.map(function (p) { return '<td>' + h12(t[p.key]).text + '</td>'; }).join('') +
        '</tr>';
    }
    host.innerHTML = '<div class="tablewrap"><table><thead><tr><th>اليوم</th><th>التاريخ</th>' + PRAYERS.map(function (p) { return '<th>' + p.ar + '</th>'; }).join('') + '</tr></thead><tbody>' + rows + '</tbody></table></div>';
  }
  function shiftMonth(delta) {
    if (!view) { var n = new Date(); view = { y: n.getFullYear(), m: n.getMonth() }; }
    var d = new Date(view.y, view.m + delta, 1);
    view = { y: d.getFullYear(), m: d.getMonth() };
    renderMonth();
  }

  /* ===== القبلة ===== */
  function initQibla() {
    var btn = document.getElementById('compassBtn');
    if (!btn) return;
    btn.addEventListener('click', function () {
      function onOrient(e) {
        var heading = e.webkitCompassHeading != null ? e.webkitCompassHeading : (e.alpha != null ? 360 - e.alpha : null);
        if (heading == null) return;
        var needle = document.querySelector('.dial .needle');
        if (needle) {
          var q = Number(document.querySelector('.dial').getAttribute('data-q')) || 0;
          needle.style.setProperty('--q', (q - heading) + 'deg');
        }
      }
      function start() {
        window.addEventListener('deviceorientationabsolute', onOrient, true);
        window.addEventListener('deviceorientation', onOrient, true);
        btn.textContent = 'البوصلة شغّالة — حرّك الموبايل';
      }
      if (window.DeviceOrientationEvent && typeof window.DeviceOrientationEvent.requestPermission === 'function') {
        window.DeviceOrientationEvent.requestPermission().then(function (r) {
          if (r === 'granted') start(); else btn.textContent = 'لم يتم السماح بالبوصلة';
        }).catch(function () { btn.textContent = 'البوصلة غير متاحة'; });
      } else if (window.DeviceOrientationEvent) { start(); }
      else { btn.textContent = 'جهازك لا يدعم البوصلة'; }
    });
  }

  /* ===== اختيار المدينة ===== */
  function initPicker() {
    var sel = document.getElementById('citySel');
    if (sel) {
      sel.addEventListener('change', function () { location.href = BASE + 'prayer/' + sel.value + '/'; });
    }
    var near = document.getElementById('nearBtn');
    if (near) {
      near.addEventListener('click', function () {
        if (!navigator.geolocation) { near.textContent = 'المتصفح لا يدعم تحديد الموقع'; return; }
        near.textContent = 'بندوّر على أقرب مدينة…';
        navigator.geolocation.getCurrentPosition(function (pos) {
          var list = window.CITIES || [], best = null, bestD = 1e9;
          list.forEach(function (c) {
            var dLat = (c.lat - pos.coords.latitude) * 111, dLon = (c.lon - pos.coords.longitude) * 111 * Math.cos(pos.coords.latitude * Math.PI / 180);
            var d = dLat * dLat + dLon * dLon;
            if (d < bestD) { bestD = d; best = c; }
          });
          if (best) location.href = BASE + 'prayer/' + best.slug + '/';
        }, function () { near.textContent = 'مقدرناش نحدد موقعك — اختار من القائمة'; });
      });
    }
  }

  function boot() {
    renderDay();
    renderMonth();
    initQibla();
    initPicker();
    var prev = document.getElementById('prevMonth');
    var next = document.getElementById('nextMonth');
    if (prev) prev.addEventListener('click', function () { shiftMonth(-1); });
    if (next) next.addEventListener('click', function () { shiftMonth(1); });
    document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
