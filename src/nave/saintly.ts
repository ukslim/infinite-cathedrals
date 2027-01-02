/** Saints, and what each is known by. `statue.ts` carves them, and the history says which a building has. */
import type { Kind } from '../people/face';

export type Grip = 'keys' | 'sword' | 'staff' | 'crozier' | 'knife' | 'arrows' | 'cross' | 'palm' | 'sceptre' | 'scythe' | 'blessing';
export type Carry = 'book' | 'church' | 'tower' | 'jar' | 'chalice' | 'orb' | 'child';
export interface Looks { kind: Kind; hair: 'curls' | 'locks' | 'bald' | 'tonsure' | 'loose' | 'veil' | /** A child's. */ 'soft' | /** All under a cap. */ 'none'; beard?: 'short' | 'long' | 'forked'; hat?: 'crown' | 'mitre' | 'brim'; dress: 'wrapped' | 'open' | 'chasuble'; grip: Grip; carry: Carry; by?: 'saltire' | 'wheel' }
/** Who they are, by what they hold. */
export const SAINTS = {
  Peter: { kind: 'old man', hair: 'curls', beard: 'short', dress: 'wrapped', grip: 'keys', carry: 'book' },
  Paul: { kind: 'old man', hair: 'bald', beard: 'long', dress: 'wrapped', grip: 'sword', carry: 'book' },
  Andrew: { kind: 'old man', hair: 'locks', beard: 'forked', dress: 'wrapped', grip: 'blessing', carry: 'book', by: 'saltire' },
  John: { kind: 'man', hair: 'locks', dress: 'wrapped', grip: 'blessing', carry: 'chalice' },
  James: { kind: 'man', hair: 'locks', beard: 'short', hat: 'brim', dress: 'wrapped', grip: 'staff', carry: 'book' },
  Bartholomew: { kind: 'man', hair: 'curls', beard: 'long', dress: 'wrapped', grip: 'knife', carry: 'book' },
  Catherine: { kind: 'woman', hair: 'loose', hat: 'crown', dress: 'open', grip: 'sword', carry: 'book', by: 'wheel' },
  Barbara: { kind: 'woman', hair: 'loose', hat: 'crown', dress: 'open', grip: 'palm', carry: 'tower' },
  Mary: { kind: 'woman', hair: 'loose', dress: 'wrapped', grip: 'blessing', carry: 'jar' },
  Virgin: { kind: 'woman', hair: 'loose', hat: 'crown', dress: 'wrapped', grip: 'sceptre', carry: 'child' },
  Helena: { kind: 'old woman', hair: 'veil', hat: 'crown', dress: 'open', grip: 'cross', carry: 'book' },
  Edmund: { kind: 'man', hair: 'locks', beard: 'short', hat: 'crown', dress: 'open', grip: 'arrows', carry: 'orb' },
  Edward: { kind: 'old man', hair: 'locks', beard: 'forked', hat: 'crown', dress: 'open', grip: 'sceptre', carry: 'orb' },
  bishop: { kind: 'old man', hair: 'locks', hat: 'mitre', dress: 'chasuble', grip: 'crozier', carry: 'church' },
  abbess: { kind: 'woman', hair: 'veil', dress: 'open', grip: 'crozier', carry: 'church' },
  abbot: { kind: 'man', hair: 'tonsure', dress: 'open', grip: 'crozier', carry: 'church' },
  Sidwell: { kind: 'woman', hair: 'loose', dress: 'open', grip: 'scythe', carry: 'book' },
  Christopher: { kind: 'man', hair: 'locks', beard: 'forked', dress: 'wrapped', grip: 'staff', carry: 'child' },
} satisfies Record<string, Looks>;
export type Saint = keyof typeof SAINTS;
/** What the saint of the place was: most were abbesses, whose fathers were kings. */
export const localSaint = (name: string): Saint => (['Birinus', 'Aldhelm', 'Wulfram', 'Egwin'].includes(name) ? 'bishop' : name === 'Botolph' ? 'abbot' : name === 'Sidwell' ? 'Sidwell' : 'abbess');
