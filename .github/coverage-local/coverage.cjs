const assert=require('node:assert/strict');
const {mkdtempSync,readdirSync,readFileSync,rmSync}=require('node:fs');
const {spawnSync}=require('node:child_process');
const path=require('node:path');
const {tmpdir}=require('node:os');
const {createCoverageMap}=require('istanbul-lib-coverage');
const dir=mkdtempSync(path.join(tmpdir(),'neon-harbor-coverage-'));
const root=path.resolve(__dirname,'../..');
const env={...process.env,KATA_COVERAGE_DIR:dir};
function run(entry,args){
  const result=spawnSync(process.execPath,[path.join(root,'node_modules',entry),...args],{cwd:root,env,stdio:'inherit'});
  if(result.error)throw result.error;
  assert.equal(result.status,0);
}
try {
  run('vitest/vitest.mjs',['run','--config','.github/coverage-local/vite.config.mjs']);
  run('@playwright/test/cli.js',['test','--config','.github/coverage-local/playwright.config.ts']);
  const map=createCoverageMap({});
  for(const f of readdirSync(dir).filter(x=>/^(unit|browser)-.+\.json$/.test(x))) {
    map.merge(JSON.parse(readFileSync(path.join(dir,f),'utf8')));
  }
  assert.deepEqual(map.files().sort(),['src/gameState.ts','src/main.ts','src/neonHarborApp.ts']);
  console.log(JSON.stringify(map.getCoverageSummary().data,null,2));
} finally { rmSync(dir,{recursive:true,force:true}); }
