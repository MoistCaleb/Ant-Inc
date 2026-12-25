import type { Person } from './sim/story';

const HATS: Record<Person['hat'], string> = {
  none: '',
  visor: '<path d="M27 34c4-14 38-14 42 0z" fill="#2f8f6b"/><path d="M22 33h52l-4 6H26z" fill="#1f6b4f" opacity=".85"/>',
  top: '<path d="M33 30V6h30v24z" fill="#1a1613"/><path d="M33 22h30v5H33z" fill="#d8324a"/><path d="M22 29h52v5H22z" fill="#1a1613"/>',
  tie: '<path d="M31 33c0-20 34-20 34 0-9-8-22-9-34 0z" fill="#2a2320"/><path d="M43 80h10l4 16H39z" fill="#fff"/><path d="m46 82 4 0 3 14h-10z" fill="#1f4e8c"/>',
  medic: '<path d="M27 33c2-24 40-24 42 0z" fill="#fff"/><path d="M45 14h6v5h5v6h-5v5h-6v-5h-5v-6h5z" fill="#d8324a"/>',
  fuse: '<path d="M48 27c0-10 10-6 9-16" fill="none" stroke="#6a5a4a" stroke-width="4" stroke-linecap="round"/><path d="m57 1 3 6 7-1-4 6 4 6-7-1-3 5-3-5-7 1 4-6-4-6 7 1z" fill="#e2551d"/>',
  big: '<path d="M18 40C16 10 80 10 78 40c-8-16-52-16-60 0z" fill="#26221f"/><path d="M36 17h24v8H36z" fill="#fff"/><path d="M39 21h18" stroke="#26221f" stroke-width="2.5"/>',
  crown: '<path d="M30 29 27 9l12 9 9-13 9 13 12-9-3 20z" fill="#ffc81f"/><circle cx="48" cy="22" r="3" fill="#d8324a"/>',
  letter: '<g transform="rotate(-6 48 80)"><rect x="24" y="66" width="48" height="28" fill="#fff"/><path d="m24 66 24 17 24-17" fill="none" stroke="#b9a98f" stroke-width="2.5"/></g><path d="M31 31c0-17 34-17 34 0z" fill="#7d5a94"/><circle cx="63" cy="23" r="5" fill="#e6b8d8"/>',
  hardhat: '<path d="M27 32a21 21 0 0 1 42 0z" fill="#ffc81f"/><path d="M22 30h52v5H22z" fill="#e0a800"/><path d="M45 11h6v20h-6z" fill="#e0a800"/>',
  shades: '<path d="M26 42h44v5c0 12-18 12-20 1h-4c-2 11-20 11-20-1z" fill="#15110e"/><path d="m31 45 6 0-4 7z" fill="#6f7f92"/>',
  chef: '<path d="M33 31V20c-11-3-5-18 6-14 5-8 15-6 18 0 11-3 16 11 6 14v11z" fill="#fff"/><path d="M33 26h30v5H33z" fill="#dcd4c8"/>',
  helmet: '<path d="M26 34c-1-31 45-31 44 0z" fill="#59663a"/><path d="M23 31h50v5H23z" fill="#454f2c"/>',
  cap: '<path d="M29 32c0-24 38-24 38 0z" fill="#1f7a8c"/><path d="M60 28h22v5H60z" fill="#155765"/>',
  bandana: '<path d="M28 33c2-22 38-22 40 0z" fill="#d8324a"/><path d="m67 31 14-3-4 7 4 6-14-5z" fill="#b32238"/><circle cx="40" cy="25" r="2" fill="#fff"/><circle cx="50" cy="21" r="2" fill="#fff"/><circle cx="58" cy="27" r="2" fill="#fff"/>',
  scarf: '<path d="M28 72h40l5 11H23z" fill="#2f8f6b"/><path d="m59 78 13 16-12 1-8-15z" fill="#23704f"/>',
  leaf: '<path d="M24 34C22 12 52 0 76 10 72 34 46 40 24 34z" fill="#5f9a3c"/><path d="M26 33c14-4 32-12 46-21M40 28l-3-12M52 22l-2-12M44 26l10 6" fill="none" stroke="#3f7027" stroke-width="2.500" stroke-linecap="round"/>',
  robot: '<path d="M0 0h96v96H0z" fill="#c9d8f2"/><circle cx="48" cy="54" r="38" fill="#30353d"/><path d="M12 64a38 38 0 0 0 72 0l-7-2a30 30 0 0 1-58 0z" fill="#c4262e"/><circle cx="48" cy="54" r="29" fill="#59626f"/><circle cx="48" cy="38" r="9" fill="#21252b"/><g fill="#7dffb0"><circle cx="37" cy="58" r="4.500"/><circle cx="59" cy="58" r="4.500"/><path d="M40 69h16v3H40z"/></g>',
  sweatband: '<path d="M25 37c4-10 42-10 46 0l-1-8c-6-9-38-9-44 0z" fill="#ffc81f"/><path d="M26 32c5-9 39-9 44 0" fill="none" stroke="#e23b30" stroke-width="3"/>',
  straw: '<path d="M12 36c10-8 62-8 72 0-10 5-62 5-72 0z" fill="#d9b04c"/><path d="M30 33c0-24 36-24 36 0z" fill="#ecc866"/><path d="M30 29h36v5H30z" fill="#5f9a3c"/>',
  cat: '<path d="M0 0h96v96H0z" fill="#c9d8f2"/><path d="M18 96c0-18 60-18 60 0z" fill="#d98a3a"/><path d="m42 78h12l3 18H39z" fill="#fff"/><path d="m45 79h6l3 17H42z" fill="#1f3b73"/><path d="M18 44 20 12l19 12h18l19-12 2 32c4 26-12 38-30 38S14 70 18 44z" fill="#d98a3a"/><path d="m24 20 1 14 9-8zM72 20l-1 14-9-8z" fill="#e8a59a"/><path d="M45 24h6v14h-6zM35 26h4v9h-4zM57 26h4v9h-4z" fill="#b2622a"/><ellipse cx="48" cy="65" rx="17" ry="12" fill="#fff0dc"/><path d="M25 47q9-9 17 1-9 6-17-1zM71 47q-9-9-17 1 9 6 17-1z" fill="#d9e86a"/><path d="M32 43h3v9h-3zM61 43h3v9h-3z" fill="#15110e"/><path d="M44 57h8l-4 5z" fill="#c4605c"/><path d="M48 62v4m0 0q-5 6-10 1m10-1q5 6 10 1M30 63 10 59M30 67l-19 3M66 63l20-4M66 67l19 3" fill="none" stroke="#5a3216" stroke-width="1.800" stroke-linecap="round"/>',
  beret: '<path d="M24 31C22 10 66 4 78 20c5 8-10 12-24 12z" fill="#4a5a2c"/><path d="M26 28h42v5H26z" fill="#2f3a1c"/><path d="m34 15 3 5 6 1-4 4 1 6-6-3-5 3 1-6-4-4 6-1z" fill="#ffc81f"/>',
  raft: '<path d="M16 94c0-26 64-26 64 0z" fill="#e2551d"/><path d="M36 74h24l6 22H30z" fill="#ffd34d"/><path d="M34 82h28v4H34z" fill="#1b1512"/><path d="M28 32c2-22 38-22 40 0z" fill="#e2551d"/><path d="M26 29h44v5H26z" fill="#ffd34d"/>',
  megaphone: '<path d="M31 32c0-18 34-18 34 0z" fill="#26221f"/><g transform="rotate(-14 70 78)"><path d="M58 70v14l-6 1V69zM58 68l26-10v38L58 86z" fill="#fff"/><path d="M84 56h4v42h-4z" fill="#c4262e"/></g>',
  gasmask: '<path d="M0 0h96v96H0z" fill="#c9d8f2"/><path d="M14 96c0-22 68-22 68 0z" fill="#e8c51f"/><path d="M48 10c26 0 33 20 31 38-2 20-14 32-31 32S19 68 17 48C15 30 22 10 48 10z" fill="#e8c51f"/><path d="M26 36c10-7 34-7 44 0l-2 18c-6 6-34 6-40 0z" fill="#1b1f24"/><path d="M31 39c8-4 14-4 15 0v11c-6 3-12 2-14-1zM65 39c-8-4-14-4-15 0v11c6 3 12 2 14-1z" fill="#7fb2c6"/><circle cx="48" cy="68" r="11" fill="#4b525a"/><circle cx="48" cy="68" r="6" fill="#1b1f24"/><circle cx="29" cy="70" r="7" fill="#6a6f75"/><circle cx="67" cy="70" r="7" fill="#6a6f75"/>',
  crane: '<path d="M26 32C26 8 70 8 70 32z" fill="#ffc81f"/><path d="M20 29h56v6H20z" fill="#e0a81f"/><path d="M44 11h8v18h-8z" fill="#fff3c0"/><path d="M14 96c0-24 68-24 68 0z" fill="#f0681f"/><path d="M34 78h7v18h-7zM55 78h7v18h-7z" fill="#fff3a0"/>',
  keys: '<path d="M30 30c2-16 34-16 36 0z" fill="#fff"/><path d="M28 27h40v6H28z" fill="#c4262e"/><g stroke="#e0a81f" stroke-width="4" fill="none"><circle cx="66" cy="72" r="7"/><path d="m70 78 10 14m-4-6 5-3m-1 8 5-3"/></g>',
  goggles: '<path d="M27 32c0-20 42-20 42 0z" fill="#3f7fa3"/><path d="M22 28h52v5H22z" fill="#17181b"/><circle cx="37" cy="24" r="8" fill="#bfeaf5" stroke="#17181b" stroke-width="3"/><circle cx="59" cy="24" r="8" fill="#bfeaf5" stroke="#17181b" stroke-width="3"/>',
  bolt: '<path d="M22 30 28 8l8 13 6-17 8 16 9-15 3 16 11-9-2 20z" fill="#2a211c"/><path d="M52 66 40 82h9l-5 14 17-19H51z" fill="#ffc81f" stroke="#17181b" stroke-width="2"/>',
  sash: '<path d="M0 0h96v96H0z" fill="#d6dde3"/><path d="M12 96c2-24 70-24 72 0z" fill="#26364f"/><path d="M40 72h16v14H40z" fill="#fff"/><path d="m46 74 4 0 3 22H43z" fill="#c4262e"/><path d="m20 80 12-6 34 22H44z" fill="#ffc81f"/><path d="M27 42c0-34 42-34 42 0 0 40-42 40-42 0z" fill="#efc3a4"/><path d="M25 40C20 6 74 4 71 40c-4-16-38-18-46 0z" fill="#e9ecee"/><circle cx="40" cy="44" r="3" fill="#17181b"/><circle cx="56" cy="44" r="3" fill="#17181b"/><path d="M38 57c6 6 14 6 20 0v3c-6 6-14 6-20 0z" fill="#fff" stroke="#8a4a3a"/>',
  stetson: '<path d="M8 32c10 6 70 6 80 0-6 12-74 12-80 0z" fill="#8a5c3a"/><path d="M28 32c0-32 14-26 20-20 6-6 20-12 20 20z" fill="#a8743f"/><path d="M29 27h38v5H29z" fill="#3a1f10"/>',
  poll: '<path d="M22 40a26 26 0 0 1 52 0" fill="none" stroke="#26221f" stroke-width="5"/><path d="M17 38h9v16h-9zM70 38h9v16h-9z" fill="#c4262e"/><path d="M21 54c0 14 8 16 16 16" fill="none" stroke="#26221f" stroke-width="3"/><path d="M56 74h26v22H56z" fill="#fff"/><path d="M60 92v-6h4v6zM67 92V80h4v12zM74 92V84h4v8z" fill="#1f4e8c"/>',
  rosette: '<path d="M30 30V14h36v16z" fill="#f4efe4"/><path d="M22 29h52v5H22z" fill="#f4efe4"/><path d="M30 22h36v7H30z" fill="#1b3876"/><path d="m66 86-5 10h6l3-6 3 6h6l-5-10z" fill="#c4262e"/><circle cx="70" cy="80" r="10" fill="#1b3876"/><circle cx="70" cy="80" r="6" fill="#fff"/><path d="m70 75 1.500 3.300 3.500.4-2.600 2.300.7 3.500-3.100-1.800-3.100 1.800.7-3.500-2.600-2.300 3.500-.4z" fill="#c4262e"/>',
  thimble: '<path d="M34 30 37 8h22l3 22z" fill="#c5ced4"/><path d="M31 27h34v6H31z" fill="#9aa3aa"/><g fill="#8b9197"><circle cx="42" cy="15" r="1.500"/><circle cx="48" cy="15" r="1.500"/><circle cx="54" cy="15" r="1.500"/><circle cx="41" cy="21" r="1.500"/><circle cx="48" cy="21" r="1.500"/><circle cx="55" cy="21" r="1.500"/></g><path d="M20 90c20-14 36 10 58-8" fill="none" stroke="#fff" stroke-width="3"/><path d="m76 84 12-10" stroke="#d9dee2" stroke-width="3"/>',
  jar: '<circle cx="48" cy="92" r="34" fill="#f0a81f"/><path d="M22 84c4-14 16-20 26-20" fill="none" stroke="#ffe08a" stroke-width="5" stroke-linecap="round"/><path d="M34 31V17h28v14z" fill="#e9b34a"/><path d="M31 12h34v7H31z" fill="#c4262e"/>',
  flagtie: '<path d="M0 0h96v96H0z" fill="#c9d8f2"/><path d="M12 96c2-24 70-24 72 0z" fill="#1b2435"/><path d="M40 72h16v14H40z" fill="#fff"/><path d="M45 75h6l4 21H41z" fill="#c4262e"/><path d="M27 42c0-34 42-34 42 0 0 40-42 40-42 0z" fill="#e8b48e"/><path d="M24 40C16 8 40 2 56 6c18 0 20 18 17 32-3-12-12-18-22-18-12 0-22 6-27 20z" fill="#d8d2c8"/><circle cx="40" cy="44" r="3" fill="#17181b"/><circle cx="56" cy="44" r="3" fill="#17181b"/><path d="M34 38l9 2M62 38l-9 2" stroke="#8b8378" stroke-width="3"/><path d="M40 61h16" stroke="#8a4a3a" stroke-width="3" stroke-linecap="round"/><path d="M22 84h7v6h-7z" fill="#1b3876" stroke="#fff"/>',
};

/** A head-on portrait. Every value comes from our own story data. */
export function portrait(p: Person): string {
  return `<svg viewBox="0 0 96 96" aria-hidden="true"><rect width="96" height="96" fill="#c9d8f2"/>
<g fill="none" stroke="${p.color}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M38 32 25 24 14 31M58 32l13-8 11 7"/></g>
<path d="M20 96c0-15 56-15 56 0z" fill="${p.color}"/><path d="M20 96c0-15 56-15 56 0z" fill="#000" opacity=".25"/>
<path d="M36 70c-6 8 0 14 9 13-4-3-5-7-3-11zM60 70c6 8 0 14-9 13 4-3 5-7 3-11z" fill="#1d1712"/>
<path d="M48 27c20 0 28 13 26 27-2 13-12 22-26 22s-24-9-26-22c-2-14 6-27 26-27z" fill="${p.color}"/>
<path d="M48 27c20 0 28 13 26 27-2 13-12 22-26 22 14-12 16-34 0-49z" fill="#000" opacity=".14"/>
<g fill="#15110e"><ellipse cx="32" cy="48" rx="6.5" ry="8.5"/><ellipse cx="64" cy="48" rx="6.5" ry="8.5"/></g>
<g fill="#fff"><circle cx="30" cy="45" r="2.2"/><circle cx="62" cy="45" r="2.2"/></g>${HATS[p.hat]}</svg>`;
}
