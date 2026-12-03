/* Chargement des images copiées depuis la banque (public/assets/, voir scripts/sprites.mjs) :
   personnages (une image par pose), objets de décor et animaux. */

const BASE = './assets';

export interface CharacterInfo {
  id: string;
  name: string;
  color: string;
  files: Record<string, string>;
  adjust?: Record<string, { s: number; dx: number; dy: number }>;
}

export interface Pose {
  img: HTMLImageElement;
  adj: { s: number; dx: number; dy: number };
}

export interface CharacterAssets {
  info: CharacterInfo;
  poses: Map<string, Pose>;
}

const images = new Map<string, Promise<HTMLImageElement | null>>();

/** Une image ; null si elle manque (le jeu dessine alors une forme de repli). */
export function loadImage(url: string): Promise<HTMLImageElement | null> {
  let p = images.get(url);
  if (!p) {
    p = new Promise((resolve) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = url;
    });
    images.set(url, p);
  }
  return p;
}

async function json<T>(url: string): Promise<T | null> {
  try {
    const r = await fetch(url);
    return r.ok ? ((await r.json()) as T) : null;
  } catch {
    return null;
  }
}

let index: Promise<string[]> | null = null;
const infos = new Map<string, Promise<CharacterInfo | null>>();

export const characterIds = (): Promise<string[]> =>
  (index ??= json<string[]>(`${BASE}/characters/index.json`).then((x) => x ?? []));

export function characterInfo(id: string): Promise<CharacterInfo | null> {
  let p = infos.get(id);
  if (!p) infos.set(id, (p = json<CharacterInfo>(`${BASE}/characters/${id}/character.json`)));
  return p;
}

export const poseUrl = (info: CharacterInfo, pose: string): string | null =>
  info.files[pose] ? `${BASE}/characters/${info.id}/${info.files[pose]}` : null;

const characters = new Map<string, Promise<CharacterAssets | null>>();

export function loadCharacter(id: string): Promise<CharacterAssets | null> {
  let p = characters.get(id);
  if (!p) {
    p = (async () => {
      const info = await characterInfo(id);
      if (!info) return null;
      const poses = new Map<string, Pose>();
      await Promise.all(
        Object.keys(info.files).map(async (pose) => {
          const img = await loadImage(poseUrl(info, pose)!);
          if (img) poses.set(pose, { img, adj: info.adjust?.[pose] ?? { s: 1, dx: 0, dy: 0 } });
        }),
      );
      return { info, poses };
    })();
    characters.set(id, p);
  }
  return p;
}

interface PropCard {
  name: string;
  files: string[];
}

interface NpcCard {
  name: string;
  variants: { image: string }[];
}

/** Toutes les variantes d'un objet de décor (props/) ou d'un animal (npcs/). */
async function family(dir: 'props' | 'npcs', id: string): Promise<HTMLImageElement[]> {
  const card =
    dir === 'props'
      ? await json<PropCard>(`${BASE}/props/${id}/prop.json`)
      : await json<NpcCard>(`${BASE}/npcs/${id}/npc.json`);
  if (!card) return [];
  const files = 'files' in card ? card.files : card.variants.map((v) => v.image);
  const imgs = await Promise.all(files.map((f) => loadImage(`${BASE}/${dir}/${id}/${f}`)));
  return imgs.filter((i): i is HTMLImageElement => !!i);
}

const families = new Map<string, Promise<HTMLImageElement[]>>();
let propIndex: Promise<Set<string>> | null = null;

/** Les objets de décor copiés depuis la banque (une arme demandée peut ne pas y être encore). */
export function availableProps(): Promise<Set<string>> {
  propIndex ??= json<string[]>(`${BASE}/props/index.json`).then((ids) => new Set(ids ?? []));
  return propIndex;
}

export function loadFamily(dir: 'props' | 'npcs', id: string): Promise<HTMLImageElement[]> {
  const key = `${dir}/${id}`;
  let p = families.get(key);
  if (!p) families.set(key, (p = family(dir, id)));
  return p;
}
