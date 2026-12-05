const fs = require('fs');
const path = require('path');
const assert = require('assert');

const repoRoot = fs.existsSync(path.resolve(__dirname, '../src/game.js'))
  ? path.resolve(__dirname, '..')
  : path.resolve(__dirname, 'repo_work');

const requiredFiles = [
  'src/game.js',
  'index.html',
  'docs/progress.md',
  'tests/run_all.js',
  'tests/fixtures/cesp_metadata_fixture.json',
  'tests/fixtures/marine_metadata_fixture.json',
  'tests/test_0703f67_edge.js',
  'tests/test_local350_sprite_dir32_preview.js',
  'tests/test_local351_export_suite.js'
];

for (const rel of requiredFiles) {
  const full = path.join(repoRoot, rel);
  assert(fs.existsSync(full), `Missing exported file in repo/ZIP: ${rel}`);
}

// Verify zero forbidden binary audio/sprite files in the source package tree.
// User-owned local audio packs are deliberately ignored by Git and the ZIP
// packer; leave them untouched and exclude only those documented local-only
// directories from this source-package check.
function walk(dir, out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      const rel = path.relative(repoRoot, p).split(path.sep).join('/');
      if (rel === '.git' || rel === 'assets/community-voices' || rel === 'assets/original-audio') continue;
      walk(p, out);
    }
    else out.push(p);
  }
  return out;
}
const allFiles = walk(repoRoot);
const forbidden = allFiles.filter(f => /\.(mp3|wav|ogg|grp|smk)$/i.test(f));
assert.strictEqual(forbidden.length, 0, `Forbidden binary media found in packaged source tree: ${forbidden.join(', ')}`);

// Verify fixture JSONs are explicitly marked non-original metadata-only test fixtures
for (const fx of ['tests/fixtures/cesp_metadata_fixture.json', 'tests/fixtures/marine_metadata_fixture.json']) {
  const data = JSON.parse(fs.readFileSync(path.join(repoRoot, fx), 'utf8'));
  assert.strictEqual(data.isMetadataOnlyTestFixture, true, `${fx} must set isMetadataOnlyTestFixture=true`);
}

// Verify no hardcoded sandbox paths inside exported tests/
for (const tf of allFiles.filter(f => f.includes(path.sep + 'tests' + path.sep) && f.endsWith('.js'))) {
  const txt = fs.readFileSync(tf, 'utf8');
  assert(!txt.includes('/' + 'working_dir/'), `Hardcoded sandbox path leaked into ${path.basename(tf)}`);
}

// Verify local-355 version string & Codex local-350 real Chrome note in docs/progress.md
const gameJs = fs.readFileSync(path.join(repoRoot, 'src/game.js'), 'utf8');
assert(gameJs.includes("version: 'local-355'"), 'src/game.js must carry version local-355');
const prog = fs.readFileSync(path.join(repoRoot, 'docs/progress.md'), 'utf8');
assert(prog.includes('Ixchelt') && prog.includes('local-350') && prog.includes('8/18'), 'docs/progress.md must preserve local-350 real Ixchelt Chrome evidence');

console.log('LOCAL_351_EXPORT_SUITE_TEST=PASS');
