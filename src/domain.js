export const TYPES = Object.freeze(['idea', 'character', 'story', 'world', 'experiment']);
export const VERSION = 1;
export function validateFields(input) {
  if (!input || typeof input !== 'object') throw Error('Seed details are required.');
  if (!TYPES.includes(input.type)) throw Error('Choose a valid seed type.');
  const fields = {};
  for (const [key, max] of [['title', 120], ['description', 2000], ['notes', 20000], ['creator', 120]]) {
    const value = input[key];
    if (typeof value !== 'string' || value.length > max) throw Error(`Invalid ${key} (maximum ${max} characters).`);
    fields[key] = key === 'title' || key === 'creator' ? value.trim() : value;
  }
  if (!fields.title) throw Error('Give your seed a name.');
  if (!fields.creator) throw Error('Add a creator name or a pen name.');
  return {...fields, type: input.type};
}
export function newGarden() { return {schemaVersion: VERSION, seeds: []}; }
export function plant(garden, input, {id = crypto.randomUUID(), now = new Date().toISOString(), parentId = null} = {}) {
  const fields = validateFields(input);
  if (parentId !== null && !garden.seeds.some(s => s.id === parentId)) throw Error('Parent seed not found.');
  if (garden.seeds.some(s => s.id === id)) throw Error('Seed identifier already exists.');
  return {...garden, seeds: [...garden.seeds, {id, schemaVersion: VERSION, ...fields, parentId, tags: [], createdAt: now, updatedAt: now, rights: 'All rights retained by creator'}]};
}
export function edit(garden, id, input, now = new Date().toISOString()) {
  const fields = validateFields(input);
  if (!garden.seeds.some(s => s.id === id)) throw Error('This seed was not found.');
  return {...garden, seeds: garden.seeds.map(s => s.id === id ? {...s, ...fields, updatedAt: now} : s)};
}
