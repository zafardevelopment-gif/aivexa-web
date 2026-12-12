// Licence ke liye ECDSA P-256 key ka joda banata hai.
// Private key -> server ki .env.local (FS_LICENCE_PRIVATE_KEY). Public key -> extension build (FS_LICENCE_PUBLIC_JWK).
import { generateKeyPairSync } from 'node:crypto';

const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
const pem = privateKey.export({ type: 'pkcs8', format: 'pem' }).toString().trim();
const jwk = publicKey.export({ format: 'jwk' });

console.log('\n# 1) Server: .env.local mein yeh line daalein (ek hi line, \\n ke saath):');
console.log(`FS_LICENCE_PRIVATE_KEY="${pem.replace(/\n/g, '\\n')}"`);
console.log('\n# 2) Extension build ke waqt yeh env do (public key, chhupana zaroori nahi):');
console.log(`FS_LICENCE_PUBLIC_JWK='${JSON.stringify({ kty: jwk.kty, crv: jwk.crv, x: jwk.x, y: jwk.y })}'`);
console.log('\nPrivate key kisi ko na dein, git mein na daalein. Key badli to extension dobara build karna hoga.\n');
