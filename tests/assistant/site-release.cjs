// Prepare a fresh tree for review. No working tree copy, git checkout, credentials or deployment.
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
// Last common local base before the two unapproved claims changes. No remote access.
const prior='da7ca38c53839d5b67057eedb2b9e9d065ad16a0';
const claimsHistory=['b18dedcc57ea175331f570894c4613b07ff71597','54fa711385587c8dbe401c9a8fa41d76a155d19b'];
if(git('rev-parse',claimsHistory[1]+'^')!==claimsHistory[0]||git('rev-parse',claimsHistory[0]+'^')!==prior)
 throw Error('Unexpected claims ancestry');
// Build a candidate for comparison only. Never publish from the working tree.
const base=claimsHistory[1];
const excluded=[];
if(process.argv.includes('--funded'))throw Error('Documentation-only pilot has no paid build');
fs.mkdirSync('tmp',{recursive:true});
const folder=fs.mkdtempSync('tmp/smart-ai-');
git('archive','--format=zip','--output='+folder+'/base.zip',base,'src','public','angular.json','ngsw-config.json','package.json','package-lock.json','tsconfig.json','tsconfig.app.json','.firebaserc','functions/src','functions/tsconfig.json');
execFileSync('tar.exe',['-xf','base.zip'],{cwd:folder});
fs.unlinkSync(folder+'/base.zip');
const ui=['src/app/layout/layout.html','src/app/layout/layout.ts','src/app/pages/schedule/schedule-host.ts',
 ...['host.ts','assistant.service.ts','panel.ts','panel.html','panel.scss'].map(n=>'src/app/assistant/'+n)];
const server=['functions/package.json','functions/package-lock.json','functions/src/index.ts','functions/src/tenant-access.ts',
 ...['access','billing','budget','business','claims','contracts','endpoint','guidance','knowledge','lessons','orchestrator','payroll','people','privacy','provider','referrals','registry','sessions','settings','site','site-control'].map(n=>'functions/src/assistant/'+n+'.ts'),'functions/src/assistant/controls.json'];
for(const file of ['firebase.json',...ui,...server]){
 if(file==='functions/src/index.ts')continue;
 const target=path.join(folder,file);
 fs.mkdirSync(path.dirname(target),{recursive:true});
 fs.copyFileSync(file,target);
}
// Angular imports shared modules from the original tree. Limit server compilation to the single entry graph.
const tsconfig=JSON.parse(fs.readFileSync(folder+'/functions/tsconfig.json','utf8'));
tsconfig.include=['src/index.ts'];
fs.writeFileSync(folder+'/functions/tsconfig.json',JSON.stringify(tsconfig,null,2));
// The release has one export and no other trigger modules or startup routines.
fs.writeFileSync(folder+'/functions/src/index.ts',"export {bereshitAssistant} from './assistant/endpoint';\n");
server.push('functions/src/payroll-engine.ts','functions/src/automation/clalit-stage.ts','functions/tsconfig.json');
const config=JSON.parse(fs.readFileSync(folder+'/firebase.json','utf8'));
const baseline=JSON.parse(git('show',base+':firebase.json'));
baseline.hosting.rewrites.unshift({source:'/assistant',function:{functionId:'bereshitAssistant',region:'us-central1'}});
require('node:assert/strict').deepEqual(config,baseline);
config.functions.ignore.push('src','**/*.spec.js','**/*.test.js','.env*','**/*.map');
fs.writeFileSync(folder+'/firebase.json',JSON.stringify(config,null,2));
execFileSync(process.execPath,[path.resolve('tests/assistant/catalog.mjs')],{cwd:folder});
if(process.argv.includes('--local-dependencies'))
 fs.symlinkSync(path.resolve('functions/node_modules'),folder+'/functions/node_modules','junction');
const claims='src/app/pages/claims-page';
for(const file of git('ls-tree','-r','--name-only',base,claims).split('\n')){
 const bytes=fs.readFileSync(path.join(folder,file));
 const gitBytes=execFileSync('git',['show',base+':'+file],{maxBuffer:8*1024*1024});
 if(bytes.toString().replaceAll('\r\n','\n')!==gitBytes.toString().replaceAll('\r\n','\n'))
  throw Error('Unexpected claims page change');
}
const sha256=Object.fromEntries([...ui,...server,'firebase.json'].map(file=>[file,
 require('node:crypto').createHash('sha256').update(fs.readFileSync(folder+'/'+file)).digest('hex')]));
fs.writeFileSync(folder+'/manifest.json',JSON.stringify({base,excluded,claimsHistory,productionVerified:false,ui,server,sha256,funded:false,hosting:'firebase.json'},null,2));
console.log(folder);
