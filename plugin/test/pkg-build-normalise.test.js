// pkg_build.sh turns CRLF into LF in the package tree, since Unraid's PageBuilder and the shell
// shebangs break on a CR. The same pass must leave binary files byte for byte as they are: the
// fonts are woff2, and a CR LF pair inside one is data. The test runs the script's own step on a
// copy of a shipped font and of a text file written with CRLF.
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

let pass = 0, fail = 0;
const ok = (name, cond, extra) => { cond ? (pass++, console.log('  PASS  ' + name)) : (fail++, console.log('  FAIL  ' + name + (extra ? '  -> ' + extra : ''))); };

const ROOT = path.join(__dirname, '..');
const script = fs.readFileSync(path.join(ROOT, 'pkg_build.sh'), 'utf8');
const step = (/^find "\$PKGROOT"[^\n]*\n[^\n]*done\n/m.exec(script) || [])[0];
ok('the normalising step is found in pkg_build.sh', !!step);

const FONTS = path.join(ROOT, 'src', 'towertorch', 'usr', 'local', 'emhttp', 'plugins', 'towertorch', 'fonts');
const font = fs.readdirSync(FONTS).find((f) => f.endsWith('.woff2') && fs.readFileSync(path.join(FONTS, f)).includes(Buffer.from('\r\n')));
ok('a shipped font holds a CR LF pair, so the step has something to get wrong', !!font);

if (step && font) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tt-norm-'));
  fs.copyFileSync(path.join(FONTS, font), path.join(dir, font));
  fs.writeFileSync(path.join(dir, 'TowerTorch.Test.page'), 'Menu="Buttons:99"\r\nTitle="Test"\r\n---\r\n');
  const hash = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
  const before = hash(path.join(FONTS, font));
  execFileSync('bash', ['-c', 'PKGROOT="$1"; ' + step, 'normalise', dir.replace(/\\/g, '/')]);
  ok('a font comes out byte for byte as it went in', hash(path.join(dir, font)) === before);
  ok('a .page comes out with LF line ends', fs.readFileSync(path.join(dir, 'TowerTorch.Test.page'), 'utf8') === 'Menu="Buttons:99"\nTitle="Test"\n---\n');
  fs.rmSync(dir, { recursive: true, force: true });
}

console.log('\n' + (fail ? `FAILED  ${pass} passed, ${fail} failed` : `OK  ${pass} passed`));
process.exit(fail ? 1 : 0);
