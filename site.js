const data = JSON.parse(document.getElementById('data').textContent);
const $ = (selector, from = document) => from.querySelector(selector);
const fill = (text, values) => text.replace(/\{(\w+)\}/g, (all, key) => values[key] ?? all);
const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const minutes = (time) => { const [h, m] = time.split(':').map(Number); return h * 60 + m; };
const shown = (time) => (time === '24:00' ? '00:00' : time);

/** Date, weekday and minutes since midnight at the restaurant, wherever the visitor is. */
function restaurantNow() {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
    timeZone: data.timeZone, year: 'numeric', month: '2-digit', day: '2-digit', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(new Date()).map((p) => [p.type, p.value]));
  return { date: `${parts.year}-${parts.month}-${parts.day}`, day: parts.weekday.toLowerCase(), minute: minutes(`${parts.hour}:${parts.minute}`) };
}

/* Open or closed */
{
  const now = restaurantNow();
  const today = data.hours[now.day];
  let text;
  if (today && now.minute >= minutes(today[0]) && now.minute < minutes(today[1])) text = fill(data.open.until, { time: shown(today[1]) });
  else if (today && now.minute < minutes(today[0])) text = fill(data.open.later, { time: today[0] });
  else {
    const start = DAYS.indexOf(now.day);
    const next = DAYS.map((_, i) => DAYS[(start + 1 + i) % 7]).find((d) => data.hours[d]);
    if (next) text = fill(data.open.next, { day: document.documentElement.lang === 'fr' ? data.days[next].toLowerCase() : data.days[next], time: data.hours[next][0] });
  }
  if (text) for (const status of document.querySelectorAll('.status')) { status.textContent = text; status.hidden = false; }
}

/* The bar: solid once the first screen is behind it, with the flame under the part being read */
{
  const top = $('.top');
  const flame = $('.flame');
  const seen = new Set();
  const place = () => {
    const link = $('.sections [aria-current]');
    flame.toggleAttribute('data-lit', !!link);
    if (link) flame.style.left = `${link.offsetLeft + link.offsetWidth / 2}px`;
  };
  new IntersectionObserver(([hero]) => top.toggleAttribute('data-solid', !hero.isIntersecting), { rootMargin: '-90px 0px 0px' }).observe($('.hero-text'));
  const watcher = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) seen[isIntersecting ? 'add' : 'delete'](target.id);
    for (const link of document.querySelectorAll('.sections a')) {
      if (seen.has(link.hash.slice(1))) link.setAttribute('aria-current', 'location'); else link.removeAttribute('aria-current');
    }
    place();
  }, { rootMargin: '-45% 0px -54% 0px' });
  for (const link of document.querySelectorAll('.sections a')) watcher.observe($(link.hash));
  addEventListener('resize', place);
}

/* The visitor carries the candle */
{
  const hero = $('.hero');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  hero.addEventListener('pointermove', (event) => {
    if (calm.matches || event.pointerType === 'touch') return;
    const box = hero.getBoundingClientRect();
    hero.style.setProperty('--x', `${((event.clientX - box.left) / box.width) * 100}%`);
    hero.style.setProperty('--y', `${((event.clientY - box.top) / box.height) * 100}%`);
  });
  hero.addEventListener('pointerleave', () => { hero.style.removeProperty('--x'); hero.style.removeProperty('--y'); });
}

/* Dialogs: the browser handles focus and the Escape key */
for (const button of document.querySelectorAll('[data-open]')) button.addEventListener('click', () => document.getElementById(button.dataset.open).showModal());
for (const dialog of document.querySelectorAll('dialog')) dialog.addEventListener('click', (event) => {
  if (event.target === dialog || event.target.closest('[data-close], a')) dialog.close();
});
for (const button of document.querySelectorAll('.dish-photo')) button.addEventListener('click', () => {
  const viewer = $('#viewer');
  $('img', viewer).src = button.dataset.photo;
  $('img', viewer).alt = button.dataset.name;
  $('figcaption', viewer).textContent = button.dataset.name;
  viewer.showModal();
});

/* Menu */
$('#veg-only').addEventListener('change', (event) => {
  for (const course of document.querySelectorAll('.course')) {
    const dishes = [...course.querySelectorAll('.dish')];
    for (const dish of dishes) dish.hidden = event.target.checked && !('veg' in dish.dataset);
    $('.none', course).hidden = dishes.some((dish) => !dish.hidden);
  }
});
$('#print-menu').addEventListener('click', () => print());

/* Map, only after a click */
$('.map button').addEventListener('click', () => {
  const box = $('.map');
  const frame = Object.assign(document.createElement('iframe'), { src: box.dataset.map, title: box.dataset.title, referrerPolicy: 'no-referrer' });
  box.replaceChildren(frame);
  frame.focus();
});

/* Booking */
{
  const form = $('#booking');
  const { date, time } = form.elements;
  const answer = $('.answer', form);
  const button = $('button', form);
  const text = data.book;
  form.noValidate = true;
  date.min = restaurantNow().date;

  const option = (label, value = label) => new Option(label, value);
  function freeTimes(day) {
    const now = restaurantNow();
    const [y, m, d] = day.split('-').map(Number);
    const name = DAYS[(new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7];
    return data.slots[name].filter((s) => day > now.date || (day === now.date && minutes(s) > now.minute));
  }
  /** Starts on the first day that still has a free time. */
  function firstDay() {
    const start = Date.parse(`${date.min}T12:00:00Z`);
    for (let i = 0; i < 14; i++) {
      const day = new Date(start + i * 864e5).toISOString().slice(0, 10);
      if (freeTimes(day).length) return day;
    }
    return '';
  }
  function showTimes() {
    const before = time.value;
    if (!date.value) { time.replaceChildren(option('–', '')); time.disabled = true; return; }
    const free = freeTimes(date.value);
    time.replaceChildren(...(free.length ? free.map((s) => option(s)) : [option(data.closed, '')]));
    time.disabled = !free.length;
    if (free.includes(before)) time.value = before;
  }
  date.addEventListener('change', showTimes);
  date.value = firstDay();
  showTimes();

  function say(message, field) {
    answer.textContent = message;
    for (const control of form.elements) control.removeAttribute('aria-invalid');
    if (field) { field.setAttribute('aria-invalid', 'true'); (field.disabled ? date : field).focus(); }
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (form.elements._gotcha.value) return;
    for (const name of ['date', 'time', 'guests', 'name', 'phone']) {
      const control = form.elements[name];
      if (!control.value.trim()) return say(name === 'time' && date.value ? text.closed : fill(text.required, { field: text[name] }), control);
    }
    if (form.elements.phone.value.replace(/\D/g, '').length < 8) return say(text.badPhone, form.elements.phone);

    if (data.whatsapp) {
      const values = Object.fromEntries(new FormData(form));
      const day = new Date(`${values.date}T12:00:00Z`).toLocaleDateString(data.locale, { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
      const message = fill(text.whatsapp, { ...values, restaurant: data.name, date: day }) + (values.note ? `\n${values.note}` : '');
      open(`https://wa.me/${data.whatsapp}?text=${encodeURIComponent(message)}`, '_blank', 'noopener');
      return say('');
    }
    if (!data.endpoint) return say(data.demo ? text.demo : fill(text.fail, { phone: data.phone }));

    button.disabled = true;
    say(text.sending);
    try {
      const response = await fetch(data.endpoint, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
      if (!response.ok) throw new Error(response.status);
      form.reset();
      date.value = firstDay();
      showTimes();
      say(text.ok);
    } catch {
      say(fill(text.fail, { phone: data.phone }));
    }
    button.disabled = false;
  });
}
