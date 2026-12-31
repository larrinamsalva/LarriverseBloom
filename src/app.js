import {plant, edit} from './domain.js';
import {restore, persist} from './persistence.js';
const $ = id => document.getElementById(id);
const form = $('seed-form');
let garden, storage, editing = null;
const icons = {idea:'✦',character:'☘',story:'✎',world:'◉',experiment:'✧'};
function node(tag, content, cls) {
  const el = document.createElement(tag);
  if (content != null) el.textContent = content;
  if (cls) el.className = cls;
  return el;
}
function render() {
  $('seeds').replaceChildren();
  $('count').textContent = `${garden.seeds.length} ${garden.seeds.length === 1 ? 'seed' : 'seeds'}`;
  if (!garden.seeds.length) {
    $('seeds').append(node('p', 'Your garden is waiting for its first seed. What would you love to create?', 'empty'));
  }
  for (const seed of garden.seeds) {
    const card = node('article', null, 'seed');
    card.append(node('span', `${icons[seed.type]}  ${seed.type}`, 'type'), node('h3', seed.title), node('p', seed.description || 'No description yet.'), node('small', `Created by ${seed.creator}`));
    const btn = node('button', 'Edit seed', 'secondary');
    btn.setAttribute('aria-label', `Edit ${seed.title}`);
    btn.addEventListener('click', () => open(seed));
    card.append(btn);
    $('seeds').append(card);
  }
}
function open(seed = null) {
  editing = seed?.id ?? null;
  form.reset();
  for (const k of ['title','type','creator','description','notes']) if (seed) form.elements[k].value = seed[k];
  $('editor-heading').textContent = seed ? 'Develop your seed' : 'Plant a seed';
  $('form-error').textContent = '';
  $('editor').hidden = false;
  form.elements.title.focus();
}
function close() {
  $('editor').hidden = true;
  $('plant').focus();
}
$('plant').addEventListener('click', () => open());
$('cancel').addEventListener('click', close);
form.addEventListener('submit', event => {
  event.preventDefault();
  try {
    const fields = Object.fromEntries(new FormData(form));
    const next = editing ? edit(garden, editing, fields) : plant(garden, fields);
    garden = persist(storage, next);
    $('notice').textContent = 'Your seed is saved in this browser.';
    render();
    close();
  } catch (error) {
    $('form-error').textContent = `Unable to save: ${error.message}. Your previously saved garden is unchanged; keep a separate copy of these notes.`;
  }
});
try {
  storage = window.localStorage;
  garden = restore(storage);
  render();
} catch {
  $('notice').textContent = 'Your saved garden could not be opened. Existing browser data has not been changed. Try reopening this site in the original browser; do not clear browser data if you need recovery.';
  $('plant').disabled = true;
}
