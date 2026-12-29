/* Events: reads assets/data/events.json and fills
   - the Events list page   (<main data-events-list>)
   - the Home page carousel (<ul id="home-events">)
   - event detail pages     (<main data-event="slug">, or events/view/?e=slug)
   - the top banner on every page (next upcoming event, visitors can hide it)
   See assets/data/README.md for how to edit events. */
(function () {
  var script = document.currentScript || (function () {
    var s = document.querySelectorAll('script[src*="events.js"]');
    return s[s.length - 1];
  })();
  var BASE = new URL('../../', script.src).href; // site root
  var NNBSP = ' ';
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function parse(s, endOfDay) {
    var m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/.exec(String(s || ''));
    if (!m) return null;
    var h = m[4] === undefined ? (endOfDay ? 23 : 0) : +m[4];
    var mi = m[5] === undefined ? (endOfDay ? 59 : 0) : +m[5];
    return new Date(+m[1], +m[2] - 1, +m[3], h, mi);
  }
  function prep(e) {
    e._start = parse(e.start, false);
    e._end = parse(e.end || e.start, true) || e._start;
    if (e._end < e._start) e._end = e._start;
    return e;
  }
  function sameDay(a, b) {
    return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  }
  function fmtDate(d) { return DAYS[d.getDay()] + ', ' + MONTHS[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear(); }
  function fmtTime(d) {
    var h = d.getHours(), m = d.getMinutes();
    return (h % 12 || 12) + ':' + (m < 10 ? '0' : '') + m + NNBSP + (h < 12 ? 'AM' : 'PM');
  }
  function monthDay(d) { return MONTHS[d.getMonth()] + ' ' + d.getDate(); }
  function href(e) {
    return e.page ? BASE + 'events/' + e.slug + '/' : BASE + 'events/view/?e=' + encodeURIComponent(e.slug);
  }
  function img(p) { return /^(https?:)?\/\//.test(p) ? p : BASE + p.replace(/^\//, ''); }
  function fixBody(html) {
    // image paths inside the HTML are written relative to the site root
    return String(html || '').replace(/(src=")(?!https?:|\/\/|data:)([^"]+)"/g, function (_, a, p) { return a + img(p) + '"'; });
  }
  function isMulti(e) { return !sameDay(e._start, e._end); }

  /* "Wednesday, October 28, 2026" + "7:00 PM – 8:00 PM"  (or the multi-day form) */
  function metaLines(e) {
    if (isMulti(e)) {
      if (e.allDay) return [fmtDate(e._start) + ' –', fmtDate(e._end)];
      return [fmtDate(e._start) + ', ' + fmtTime(e._start) + ' –', fmtDate(e._end) + ', ' + fmtTime(e._end)];
    }
    if (e.allDay) return [fmtDate(e._start)];
    return [fmtDate(e._start), fmtTime(e._start) + ' – ' + fmtTime(e._end)];
  }

  function load() {
    return fetch(BASE + 'assets/data/events.json', { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error('events.json ' + r.status); return r.json(); })
      .then(function (list) {
        return list.map(prep).filter(function (e) { return e._start; })
          .sort(function (a, b) { return a._start - b._start; });
      });
  }
  function upcoming(all) {
    var now = new Date();
    return all.filter(function (e) { return e._end >= now; });
  }

  /* ---------- Home carousel ---------- */
  function renderHome(all, ul) {
    var up = upcoming(all).slice(0, 5);
    var section = ul.closest('section'); // starts hidden in index.html
    if (section) section.hidden = !up.length;
    if (!up.length) return;
    ul.innerHTML = up.map(function (e) {
      var h = href(e), s = e._start;
      return '<li class="event-card">' +
        '<a class="event-thumb" href="' + h + '"><img src="' + img(e.image) + '" alt="' + esc(e.title) + '"><span class="event-date"><span class="m">' +
        MONTHS[s.getMonth()].slice(0, 3) + '</span><span class="d">' + s.getDate() + '</span></span></a>' +
        '<a class="event-title" href="' + h + '">' + esc(e.title) + '</a>' +
        '<time class="event-meta">' + monthDay(s) + ', ' + s.getFullYear() + '</time></li>';
    }).join('');
    ul.scrollLeft = 0;
    ul.dispatchEvent(new Event('scroll'));
  }

  /* ---------- List page ---------- */
  function renderList(all, box) {
    var up = upcoming(all);
    if (!up.length) { box.innerHTML = '<p class="ev-none">No upcoming events.</p>'; return; }
    box.innerHTML = up.map(function (e) {
      var h = href(e), s = e._start;
      var meta = isMulti(e) ? metaLines(e).join(' ') : (e.allDay ? '' : fmtTime(e._start) + ' – ' + fmtTime(e._end));
      return '<article class="eventlist-event">' +
        '<a class="eventlist-column-thumbnail" href="' + h + '"><img src="' + img(e.image) + '" alt="' + esc(e.title) + '"></a>' +
        '<div class="eventlist-column-date"><div class="eventlist-datetag"><div class="eventlist-datetag-inner">' +
        '<div class="eventlist-datetag-startdate eventlist-datetag-startdate--month">' + MONTHS[s.getMonth()].slice(0, 3) + '</div>' +
        '<div class="eventlist-datetag-startdate eventlist-datetag-startdate--day">' + s.getDate() + '</div></div></div></div>' +
        '<div class="eventlist-column-info">' +
        '<h1 class="eventlist-title"><a class="eventlist-title-link" href="' + h + '">' + esc(e.title) + '</a></h1>' +
        (meta ? '<ul class="eventlist-meta"><li class="eventlist-meta-item">' + meta + '</li></ul>' : '') +
        (e.excerpt ? '<div class="eventlist-excerpt">' + fixBody(e.excerpt) + '</div>'
          : '<div class="eventlist-description">' + fixBody(e.body) + '</div>') +
        '<a class="eventlist-button" href="' + h + '">View Event →</a>' +
        '</div></article>';
    }).join('');
  }

  /* ---------- Detail page ---------- */
  function galleryHTML(g) {
    if (!g || !g.length) return '';
    return '<div class="ev-gallery"><div class="ev-stage">' +
      g.map(function (p, i) { return '<div class="ev-slide' + (i ? '' : ' on') + '"><img src="' + img(p) + '" alt=""></div>'; }).join('') +
      '</div><div class="ev-thumbs"><div class="ev-thumbs-in">' +
      g.map(function (p, i) { return '<button type="button" class="ev-thumb' + (i ? '' : ' on') + '" aria-label="Slide ' + (i + 1) + '"><img src="' + img(p) + '" alt=""></button>'; }).join('') +
      '</div></div></div>';
  }
  function initGallery(root) {
    var g = root.querySelector('.ev-gallery');
    if (!g) return;
    var slides = g.querySelectorAll('.ev-slide'), thumbs = g.querySelectorAll('.ev-thumb'), cur = 0, timer;
    function go(i) {
      cur = (i + slides.length) % slides.length;
      slides.forEach(function (s, k) { s.classList.toggle('on', k === cur); });
      thumbs.forEach(function (t, k) { t.classList.toggle('on', k === cur); });
      var strip = g.querySelector('.ev-thumbs');
      var t = thumbs[cur];
      if (strip.scrollWidth > strip.clientWidth) strip.scrollLeft = t.offsetLeft - (strip.clientWidth - t.offsetWidth) / 2;
    }
    function play() { clearInterval(timer); if (slides.length > 1) timer = setInterval(function () { go(cur + 1); }, 5000); }
    thumbs.forEach(function (t, k) { t.addEventListener('click', function () { go(k); play(); }); });
    play();
  }
  function formHTML(e) {
    var label = esc(e.registrationButton || 'Register');
    return '<form class="form ev-form" action="https://formspree.io/f/mljnoowq" method="POST" novalidate>' +
      '<input type="hidden" name="_subject" value="Registration: ' + esc(e.title) + '">' +
      '<input type="hidden" name="event" value="' + esc(e.title) + '">' +
      '<input type="text" name="_gotcha" tabindex="-1" autocomplete="off" style="display:none">' +
      '<fieldset class="field"><legend class="form-label">Name</legend><div class="field-row">' +
      '<div><label class="form-label sub" for="ev-fn">First Name <span class="req">(required)</span></label><input id="ev-fn" name="first_name" type="text" autocomplete="given-name" required></div>' +
      '<div><label class="form-label sub" for="ev-ln">Last Name <span class="req">(required)</span></label><input id="ev-ln" name="last_name" type="text" autocomplete="family-name" required></div>' +
      '</div></fieldset>' +
      '<div class="field"><label class="form-label" for="ev-em">Email <span class="req">(required)</span></label><input id="ev-em" name="email" type="email" autocomplete="email" required>' +
      '<label class="checkbox"><input type="checkbox" name="newsletter" value="Sign up for news and updates"><span>Sign up for news and updates</span></label></div>' +
      '<div class="field"><label class="form-label" for="ev-sj">Subject <span class="req">(required)</span></label><input id="ev-sj" name="subject" type="text" required></div>' +
      '<div class="field"><label class="form-label" for="ev-ms">Message <span class="req">(required)</span></label><textarea id="ev-ms" name="message" required></textarea></div>' +
      '<button class="btn-submit" type="submit">' + label + '</button></form>';
  }
  function initForm(root) {
    var f = root.querySelector('form.ev-form');
    if (!f) return;
    if (f.classList.contains('kids-form')) { initKidsForm(f); return; }
    f.addEventListener('submit', function (ev) {
      var ok = true;
      f.querySelectorAll('[required]').forEach(function (i) { if (!i.value.trim()) { ok = false; i.classList.add('bad'); } else i.classList.remove('bad'); });
      if (!ok) { ev.preventDefault(); return; }
      if (!window.fetch || /YOUR_FORM_ID/.test(f.action)) return; // plain submit
      ev.preventDefault();
      fetch(f.action, { method: 'POST', body: new FormData(f), headers: { Accept: 'application/json' } })
        .then(function (r) {
          f.innerHTML = r.ok ? '<p class="form-thanks">Thank you! Your registration has been sent.</p>' : '<p class="form-thanks">Sorry, something went wrong. Please try again or call 810-395-2195.</p>';
        })
        .catch(function () { f.innerHTML = '<p class="form-thanks">Sorry, something went wrong. Please try again or call 810-395-2195.</p>'; });
    });
  }
  /* ---------- Children's sign-up form ("registration": "kids"), for example VBS ----------
     A parent signs up one or more children. Each child sends child_1_first_name, child_1_age, ... */
  var MAX_KIDS = 10;
  var GRADES = ['Not in school yet', 'Preschool', 'Kindergarten', '1st grade', '2nd grade', '3rd grade', '4th grade', '5th grade', '6th grade', '7th grade or higher'];
  var kidUid = 0;

  /* One labelled field. o: id, name or key (key = child field, named by numberKids), label, hint, error, type, required ... */
  function fieldHTML(o) {
    var hintId = o.hint ? o.id + '-hint' : '';
    var attrs = ' id="' + o.id + '"' + (o.key ? ' data-key="' + o.key + '"' : ' name="' + o.name + '"') +
      (o.required ? ' required' : '') + ' autocomplete="' + (o.autocomplete || 'off') + '"' +
      ' data-error="' + esc(o.error || '') + '"' + (hintId ? ' data-hint="' + hintId + '" aria-describedby="' + hintId + '"' : '');
    var control;
    if (o.type === 'select') {
      control = '<select' + attrs + '><option value="">Choose one</option>' +
        o.options.map(function (t) { return '<option>' + esc(t) + '</option>'; }).join('') + '</select>';
    } else if (o.type === 'textarea') {
      control = '<textarea' + attrs + '></textarea>';
    } else {
      control = '<input type="' + (o.type || 'text') + '"' + attrs + (o.numeric ? ' inputmode="numeric" maxlength="2"' : '') + '>';
    }
    return '<div class="field"><label class="form-label sub" for="' + o.id + '">' + o.label +
      ' <span class="req">' + (o.required ? '(required)' : '(optional)') + '</span></label>' +
      (hintId ? '<p class="form-hint" id="' + hintId + '">' + o.hint + '</p>' : '') + control +
      '<p class="form-error" id="' + o.id + '-err" hidden></p></div>';
  }
  function kidHTML() {
    var id = 'kid' + (++kidUid) + '-';
    return '<fieldset class="kid"><legend class="kid-title" tabindex="-1"></legend>' +
      '<div class="field-row">' +
      fieldHTML({ id: id + 'fn', key: 'first_name', label: 'First Name', required: true, error: 'Enter the child’s first name.' }) +
      fieldHTML({ id: id + 'ln', key: 'last_name', label: 'Last Name', required: true, error: 'Enter the child’s last name.' }) +
      '</div><div class="field-row row-age">' +
      fieldHTML({ id: id + 'age', key: 'age', label: 'Age', required: true, numeric: true, error: 'Enter the child’s age as a number.' }) +
      fieldHTML({ id: id + 'gr', key: 'last_grade_finished', type: 'select', options: GRADES, label: 'Last Grade Finished', required: true, error: 'Choose a grade.' }) +
      '</div>' +
      fieldHTML({ id: id + 'al', key: 'allergies_or_needs', type: 'textarea', label: 'Allergies, Medical or Other Needs', required: true, hint: 'Tell us what our helpers need to know. Write “None” if there is nothing.', error: 'Tell us about any needs, or write “None”.' }) +
      '<button class="kid-remove" type="button">Remove this child</button></fieldset>';
  }
  function kidsFormHTML(e) {
    return '<form class="form ev-form kids-form" action="https://formspree.io/f/mljnoowq" method="POST" novalidate data-title="' + esc(e.title) + '">' +
      '<input type="hidden" name="_subject" value="Registration: ' + esc(e.title) + '">' +
      '<input type="hidden" name="event" value="' + esc(e.title) + '">' +
      '<input type="text" name="_gotcha" tabindex="-1" autocomplete="off" aria-hidden="true" style="display:none">' +
      '<h2 class="form-heading">Sign up your children</h2>' +
      '<p class="form-intro">For a parent or guardian to fill in. One form covers all the children in your family.</p>' +
      '<fieldset><legend>Parent or guardian</legend><div class="field-row">' +
      fieldHTML({ id: 'kf-fn', name: 'parent_first_name', label: 'First Name', required: true, autocomplete: 'given-name', error: 'Enter your first name.' }) +
      fieldHTML({ id: 'kf-ln', name: 'parent_last_name', label: 'Last Name', required: true, autocomplete: 'family-name', error: 'Enter your last name.' }) +
      '</div>' +
      fieldHTML({ id: 'kf-ph', name: 'parent_phone', type: 'tel', label: 'Phone', required: true, autocomplete: 'tel', hint: 'The best number to reach you during the event.', error: 'Enter a phone number with area code.' }) +
      fieldHTML({ id: 'kf-em', name: 'email', type: 'email', label: 'Email', required: true, autocomplete: 'email', error: 'Enter an email address, like name@example.com.' }) +
      '</fieldset>' +
      '<div class="kids">' + kidHTML() + '</div>' +
      '<button class="kid-add" type="button">+ Add another child</button>' +
      '<p class="kid-max" hidden>To sign up more than ' + MAX_KIDS + ' children, please call 810-395-2195.</p>' +
      '<fieldset><legend>Emergency contact</legend><p class="form-hint">Someone other than you, in case we can’t reach you.</p><div class="field-row row-contact">' +
      fieldHTML({ id: 'kf-en', name: 'emergency_contact_name', label: 'Name', required: true, error: 'Enter a name.' }) +
      fieldHTML({ id: 'kf-ep', name: 'emergency_contact_phone', type: 'tel', label: 'Phone', required: true, error: 'Enter a phone number with area code.' }) +
      '</div></fieldset>' +
      '<fieldset><legend>Pick-up and notes</legend>' +
      fieldHTML({ id: 'kf-pu', name: 'others_who_may_pick_up', type: 'textarea', label: 'Who Else May Pick Up Your Children?', hint: 'Full names of any adults besides you.' }) +
      fieldHTML({ id: 'kf-nt', name: 'notes', type: 'textarea', label: 'Anything Else We Should Know?' }) +
      '</fieldset>' +
      '<p class="form-privacy">We only use this information to run the event and keep your children safe. See our <a href="' + BASE + 'privacy/">Privacy Policy</a>.</p>' +
      '<p class="form-status" role="alert"></p>' +
      '<button class="btn-submit" type="submit">' + esc(e.registrationButton || 'Register') + '</button>' +
      '<p class="sr-only" role="status"></p></form>';
  }
  function fieldOk(i) {
    var v = i.value.trim();
    if (!v) return !i.required;
    if (i.type === 'email') return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
    if (i.type === 'tel') return v.replace(/\D/g, '').length >= 10;
    if (i.getAttribute('data-key') === 'age') return /^\d{1,2}$/.test(v) && +v >= 1 && +v <= 18;
    return true;
  }
  function checkField(i) {
    var ok = fieldOk(i), err = document.getElementById(i.id + '-err'), hint = i.getAttribute('data-hint');
    i.classList.toggle('bad', !ok);
    err.hidden = ok;
    err.textContent = ok ? '' : i.getAttribute('data-error');
    if (ok) i.removeAttribute('aria-invalid'); else i.setAttribute('aria-invalid', 'true');
    var described = [hint, ok ? '' : err.id].filter(Boolean).join(' ');
    if (described) i.setAttribute('aria-describedby', described); else i.removeAttribute('aria-describedby');
    return ok;
  }
  function initKidsForm(f) {
    var kids = f.querySelector('.kids'), add = f.querySelector('.kid-add'), status = f.querySelector('.form-status');
    var say = f.querySelector('[role=status]'), button = f.querySelector('.btn-submit'), label = button.textContent, sending = false;
    function numberKids() {
      var list = kids.querySelectorAll('.kid');
      list.forEach(function (k, n) {
        k.querySelector('.kid-title').textContent = 'Child ' + (n + 1);
        var rm = k.querySelector('.kid-remove');
        rm.hidden = list.length === 1;
        rm.setAttribute('aria-label', 'Remove child ' + (n + 1));
        k.querySelectorAll('[data-key]').forEach(function (i) { i.name = 'child_' + (n + 1) + '_' + i.getAttribute('data-key'); });
      });
      add.hidden = list.length >= MAX_KIDS;
      f.querySelector('.kid-max').hidden = list.length < MAX_KIDS;
      return list.length;
    }
    function fail(text) {
      sending = false;
      button.disabled = false;
      button.textContent = label;
      status.textContent = text;
    }
    add.addEventListener('click', function () {
      kids.insertAdjacentHTML('beforeend', kidHTML());
      say.textContent = 'Child ' + numberKids() + ' added.';
      kids.lastElementChild.querySelector('input').focus();
    });
    kids.addEventListener('click', function (ev) {
      var rm = ev.target.closest('.kid-remove');
      if (!rm) return;
      var gone = rm.closest('.kid'), next = gone.nextElementSibling || gone.previousElementSibling;
      gone.remove();
      var left = numberKids();
      say.textContent = 'Child removed. ' + left + (left === 1 ? ' child' : ' children') + ' on this form.';
      next.querySelector('.kid-title').focus();
    });
    // once a field is marked wrong, clear the mark as soon as it is fixed
    f.addEventListener('input', function (ev) {
      if (!ev.target.classList.contains('bad') || !checkField(ev.target)) return;
      if (!f.querySelector('.bad')) status.textContent = '';
    });
    f.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (sending) return;
      var bad = Array.prototype.filter.call(f.querySelectorAll('[data-error]'), function (i) { return !checkField(i); });
      if (bad.length) {
        status.textContent = bad.length === 1 ? 'One answer needs fixing. It is marked above.' : bad.length + ' answers need fixing. They are marked above.';
        bad[0].focus();
        return;
      }
      var names = Array.prototype.map.call(kids.querySelectorAll('[data-key=first_name]'), function (i) { return i.value.trim(); });
      f.elements._subject.value = 'Registration: ' + f.getAttribute('data-title') + ' - ' + f.elements.parent_last_name.value.trim() +
        ' (' + names.length + (names.length === 1 ? ' child)' : ' children)');
      sending = true;
      button.disabled = true;
      button.textContent = 'Sending';
      status.textContent = '';
      var sorry = 'Sorry, your sign-up was not sent. Your answers are still here. Please try again or call 810-395-2195.';
      fetch(f.action, { method: 'POST', body: new FormData(f), headers: { Accept: 'application/json' } })
        .then(function (r) {
          if (!r.ok) { fail(sorry); return; }
          var who = names.length === 1 ? names[0] : names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1];
          var p = document.createElement('p');
          p.className = 'form-thanks';
          p.tabIndex = -1;
          p.textContent = 'Thank you! We received your ' + f.getAttribute('data-title') + ' sign-up for ' + who + '. If anything changes, please call 810-395-2195.';
          f.replaceChildren(p);
          p.focus();
        })
        .catch(function () { fail(sorry); });
    });
    numberKids();
  }
  function pager(e, cls, label, dir) {
    var arrow = '<span class="ev-pg-icon"><svg viewBox="0 0 20 40" aria-hidden="true"><path d="' + (dir === 'prev' ? 'M16 2 3 20l13 18' : 'M4 2l13 18L4 38') + '"/></svg></span>';
    if (!e) return '<span class="ev-pg ' + cls + '"></span>';
    var txt = '<span class="ev-pg-text"><span class="ev-pg-date">' + monthDay(e._start) + '</span><h2 class="ev-pg-title">' + esc(e.title) + '</h2></span>';
    return '<a class="ev-pg ' + cls + '" href="' + href(e) + '">' + (dir === 'prev' ? arrow + txt : txt + arrow) + '</a>';
  }
  function locHTML(e) {
    if (!e.location && !e.address) return '';
    var map = e.address ? ' <a href="https://maps.google.com/?q=' + encodeURIComponent(e.address) + '" target="_blank" rel="noopener">(map)</a>' : '';
    return '<p class="eventitem-meta eventitem-address">' + (e.location ? esc(e.location) + '<br>' : '') + (e.address ? esc(e.address) + '<br>' : '') + map.trim() + '</p>';
  }
  function renderDetail(all, main) {
    var slug = main.getAttribute('data-event') || new URLSearchParams(location.search).get('e') || '';
    var idx = -1;
    all.forEach(function (e, i) { if (e.slug === slug) idx = i; });
    var box = main.querySelector('#event-detail') || main;
    if (idx < 0) {
      box.innerHTML = '<a class="eventitem-backlink" href="' + BASE + 'events/">← Back to All Events</a><div class="eventitem"><div class="eventitem-column-meta"><h1 class="eventitem-title">Event not found</h1></div></div>';
      return;
    }
    var e = all[idx];
    document.title = e.title + ' — First Baptist Church of Capac';
    var lines = metaLines(e);
    box.innerHTML =
      '<a class="eventitem-backlink" href="' + BASE + 'events/">← Back to All Events</a>' +
      '<article class="eventitem"><div class="eventitem-column-meta"><h1 class="eventitem-title">' + esc(e.title) + '</h1>' +
      '<p class="eventitem-meta">' + lines.map(esc).join('<br>') + '</p>' + locHTML(e) + '</div>' +
      '<div class="eventitem-column-content"><div class="ev-body">' + fixBody(e.body) + '</div>' +
      galleryHTML(e.gallery) + (e.registration ? '<div class="ev-reg">' + (e.registration === 'kids' ? kidsFormHTML(e) : formHTML(e)) + '</div>' : '') +
      '</div></article>' +
      '<nav class="item-pagination" aria-label="More events">' +
      pager(all[idx - 1], 'ev-pg-prev', 'Previous', 'prev') + pager(all[idx + 1], 'ev-pg-next', 'Next', 'next') + '</nav>';
    initGallery(box);
    initForm(box);
  }

  /* ---------- Top banner: the next upcoming event, on every page ---------- */
  var DISMISS_KEY = 'fbc-banner-dismissed';
  // Any change to the event (new event, new date or time, new title) makes a new key,
  // so the banner shows again for visitors who closed it before.
  function bannerKey(e) { return e.slug + '|' + e.start + '|' + e.title; }
  function shortTime(d) {
    var h = d.getHours(), m = d.getMinutes();
    return (h % 12 || 12) + (m ? ':' + (m < 10 ? '0' : '') + m : '') + NNBSP + (h < 12 ? 'AM' : 'PM');
  }
  /* "today at 7 PM", "this Saturday at 2 PM", "Wednesday, October 28 at 7 PM" */
  function when(e, now) {
    var s = e._start;
    if (s <= now) return isMulti(e) ? 'happening now through ' + DAYS[e._end.getDay()] : 'happening now';
    var days = Math.round((new Date(s.getFullYear(), s.getMonth(), s.getDate()) -
      new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5);
    var day = days === 0 ? 'today' : days === 1 ? 'tomorrow'
      : days < 7 && s.getDay() > now.getDay() ? 'this ' + DAYS[s.getDay()]
      : DAYS[s.getDay()] + ', ' + monthDay(s);
    return e.allDay ? day : day + ' at ' + shortTime(s);
  }
  function renderBanner(all) {
    var e = upcoming(all)[0];
    if (!e) return;
    var key = bannerKey(e);
    try { if (localStorage.getItem(DISMISS_KEY) === key) return; } catch (err) {}
    var bar = document.createElement('div');
    bar.className = 'site-banner';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', 'Next event');
    bar.innerHTML = '<a class="site-banner-link" href="' + href(e) + '"><strong>' + esc(e.title) + '</strong> ' +
      esc(when(e, new Date())) + ' <span class="site-banner-more">Details →</span></a>' +
      '<button class="site-banner-close" type="button" aria-label="Hide this message">×</button>';
    bar.querySelector('.site-banner-close').addEventListener('click', function () {
      bar.remove();
      try { localStorage.setItem(DISMISS_KEY, key); } catch (err) {}
    });
    document.body.insertBefore(bar, document.body.firstChild);
  }

  function start() {
    var home = document.getElementById('home-events');
    var list = document.getElementById('event-list');
    var det = document.querySelector('main[data-event]');
    load().then(function (all) {
      renderBanner(all);
      if (home) renderHome(all, home);
      if (list) renderList(all, list);
      if (det) renderDetail(all, det);
      document.documentElement.classList.add('events-ready');
    }).catch(function (err) {
      if (window.console) console.error('events.js', err);
      if (list) list.innerHTML = '<p class="ev-none">Sorry, we could not load the events. Please call 810-395-2195.</p>';
    });
  }
  start();
})();
