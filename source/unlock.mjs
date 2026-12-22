// node unlock.mjs <file.bin> <out>   (asks for the passcode)
import fs from 'fs'; import crypto from 'crypto'; import readline from 'readline';
const [, , f, out] = process.argv, rl = readline.createInterface({ input: process.stdin, output: process.stdout });
rl.question('Passcode: ', (p) => { rl.close(); const k = crypto.pbkdf2Sync(p.trim(), 'subledger/f1/2026-12', 600000, 32, 'sha256'), b = fs.readFileSync(f), d = crypto.createDecipheriv('aes-256-gcm', k, b.subarray(0, 12)); d.setAuthTag(b.subarray(-16)); fs.writeFileSync(out, Buffer.concat([d.update(b.subarray(12, -16)), d.final()])); });
