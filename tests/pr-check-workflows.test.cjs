const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{spawnSync}=require('node:child_process');

const root=path.resolve(__dirname,'..');
const trailer=fs.readFileSync(path.join(root,'.github/workflows/forbidden-commit-trailers.yml'),'utf8');
const readiness=fs.readFileSync(path.join(root,'.github/workflows/pr-readiness.yml'),'utf8');
const publisher=fs.readFileSync(path.join(root,'scripts/consumer_trailer_ci.mts'),'utf8');
const verdict=fs.readFileSync(path.join(root,'scripts/readiness_ci_verdict.mts'),'utf8');

function triggerBlock(yaml){
 const match=yaml.match(/\non:\n([\s\S]*?)\n(?:permissions|concurrency):/);
 assert.ok(match,'workflow declares an on: block before permissions or concurrency');
 return match[1];
}

test('PR checks trigger on pull_request rather than pull_request_target',()=>{
 const trailerOn=triggerBlock(trailer);
 const readinessOn=triggerBlock(readiness);
 assert.match(trailerOn,/^  pull_request:\s*$/m);
 assert.doesNotMatch(trailerOn,/^  pull_request_target:\s*$/m);
 assert.match(trailerOn,/types: \[opened, synchronize, reopened, ready_for_review, edited\]/);
 assert.match(readinessOn,/^  pull_request:\s*$/m);
 assert.doesNotMatch(readinessOn,/^  pull_request_target:\s*$/m);
 assert.match(readinessOn,/types: \[opened, synchronize, reopened, review_requested, review_request_removed, ready_for_review\]/);
 assert.match(readinessOn,/^  pull_request_review:\s*$/m);
 assert.match(readinessOn,/types: \[submitted, edited, dismissed\]/);
});

test('trusted publishers still load policy from the base SHA and refuse forks',()=>{
 assert.match(trailer,/ref: \$\{\{ github\.event\.pull_request\.base\.sha \}\}/);
 assert.match(trailer,/path: \.base/);
 assert.match(trailer,/persist-credentials: false/);
 assert.match(trailer,/node "\$publisher" "\$PWD"/);
 assert.match(trailer,/pull_request_target:/);
 assert.match(trailer,/\.head\/scripts\/consumer_trailer_ci\.mts/);
 assert.match(trailer,/Fork pull requests cannot run the trusted trailer publisher/);
 assert.match(trailer,/checks: write/);
 assert.doesNotMatch(trailer,/pull-requests: write/);
 assert.match(readiness,/ref: \$\{\{ github\.event\.pull_request\.base\.sha \}\}/);
 assert.match(readiness,/path: \.trusted/);
 assert.match(readiness,/node \.trusted\/scripts\/readiness_ci_verdict\.mts/);
 assert.match(readiness,/Fork pull requests cannot run the trusted readiness publisher/);
 assert.match(readiness,/always\(\) && github\.event\.pull_request\.head\.repo\.full_name == github\.repository/);
 assert.match(publisher,/refs\\\/pull\\\//);
 assert.match(publisher,/join\(root, '\.base'\)/);
 assert.match(publisher,/HEAD:nen\/workflow\.json/);
 assert.match(verdict,/must run from the trusted base checkout/);
 assert.match(verdict,/resolve\("\.trusted\/nen\/gates\.json"\)/);
});

test('readiness verdict refuses to execute outside the trusted base checkout',()=>{
 const output=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'ztyle-readiness-')),'out');
 const run=spawnSync(process.execPath,[path.join(root,'scripts/readiness_ci_verdict.mts')],{
  encoding:'utf8',
  env:{...process.env,NEN:'/bin/false',REPO:'fixture/wardrobe',PR:'1',RUN_ID:'1',EVENT_HEAD:'a'.repeat(40),GITHUB_OUTPUT:output},
  timeout:10000,
 });
 assert.notEqual(run.status,0);
 assert.match(run.stderr,/trusted base checkout/);
});
