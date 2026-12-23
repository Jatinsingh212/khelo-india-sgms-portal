import { randomBytes, scrypt as scryptCb, timingSafeEqual } from 'node:crypto';

/* passwords of official accounts: only a scrambled copy (scrypt) is kept */
const scrypt = (p: string, salt: Buffer) => new Promise<Buffer>((res, rej) => scryptCb(p, salt, 64, (e, k) => (e ? rej(e) : res(k))));

export async function hashPassword(p: string) {
  const salt = randomBytes(16);
  return `scrypt$${salt.toString('base64')}$${(await scrypt(p, salt)).toString('base64')}`;
}
export async function checkPassword(p: string, stored: string | null | undefined) {
  if (!stored || !stored.startsWith('scrypt$')) return false;
  const [, s, h] = stored.split('$');
  const got = await scrypt(p, Buffer.from(s, 'base64')), want = Buffer.from(h, 'base64');
  return got.length === want.length && timingSafeEqual(got, want);
}
