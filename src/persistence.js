import {VERSION, newGarden, validateFields} from './domain.js';
import {validateRelationships} from './relationships.js';
import {validateStories} from './story-weaver.js';
import {validateAvatars} from './avatar.js';
import {validateCharacterLinks} from './character-grove.js';
export const STORAGE_KEY = 'larriverse-bloom:garden:v1';
export function validateGarden(garden) {
  if (!garden || garden.schemaVersion !== VERSION || !Array.isArray(garden.seeds)) throw Error('Unsupported or invalid garden data.');
  const ids = new Set();
  for (const s of garden.seeds) {
    validateFields(s);
    if (s.schemaVersion !== VERSION || typeof s.id !== 'string' || !s.id || ids.has(s.id) || (s.parentId !== null && typeof s.parentId !== 'string') || !Array.isArray(s.tags) || !s.tags.every(t => typeof t === 'string') || typeof s.rights !== 'string' || !Number.isFinite(Date.parse(s.createdAt)) || !Number.isFinite(Date.parse(s.updatedAt))) throw Error('Invalid seed metadata.');
    ids.add(s.id);
  }
  validateRelationships(garden.seeds);
  validateCharacterLinks(garden.seeds);
  validateAvatars(garden.seeds);
  validateStories(garden.seeds);
  return garden;
}
export function restore(storage) {
  const raw = storage.getItem(STORAGE_KEY);
  return raw === null ? newGarden() : validateGarden(JSON.parse(raw));
}
export function persist(storage, garden, expectedRaw = undefined) {
  validateGarden(garden);
  if (expectedRaw !== undefined && storage.getItem(STORAGE_KEY) !== expectedRaw) throw Error("Garden changed in another tab. Reload before saving.");
  storage.setItem(STORAGE_KEY, JSON.stringify(garden));
  return garden;
}
