import path from 'node:path';
import {createRequire} from 'node:module';
import base from '../../vite.config.ts';
const require=createRequire(import.meta.url);
const {createInstrumenter}=require('istanbul-lib-instrument');
const files=new Set(['src/main.ts','src/gameState.ts','src/neonHarborApp.ts']);
export default {...base,plugins:[{name:'authored-coverage-local',enforce:'pre',transform(code,id){
const relative=path.relative(process.cwd(),id.split('?')[0]);if(!files.has(relative))return;
return {code:createInstrumenter({esModules:true,parserPlugins:['typescript'],coverageGlobalScope:'globalThis',coverageGlobalScopeFunc:false}).instrumentSync(code,relative),map:null};
}}],test:{...base.test,include:[...base.test.include,'.github/coverage-local/guards.test.ts'],setupFiles:['./.github/coverage-local/coverage-unit-setup.mjs']}};
