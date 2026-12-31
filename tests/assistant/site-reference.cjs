// Build an unmodified reference for Hosting comparison. This tree has no firebase.json.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),zlib=require('node:zlib');
const {execFileSync}=require('node:child_process');
const current=process.argv.includes('--claims-reference');
const base=current?'54fa711385587c8dbe401c9a8fa41d76a155d19b':'da7ca38c53839d5b67057eedb2b9e9d065ad16a0';
const root=fs.mkdtempSync('tmp/smart-reference-');
execFileSync('git',['archive','--format=zip','--output='+root+'/base.zip',base,'src','public','functions/src','angular.json',
 'package.json','package-lock.json','ngsw-config.json','tsconfig.json','tsconfig.app.json']);
execFileSync('tar.exe',['-xf','base.zip'],{cwd:root});
fs.unlinkSync(root+'/base.zip');
console.log(root);
execFileSync(process.execPath,[path.resolve('node_modules/@angular/cli/bin/ng.js'),'build','--configuration','production','--progress=false'],
 {cwd:root,stdio:'inherit',windowsHide:true});
const browser=path.join(root,'dist/chavat-bereshit/browser');
const files={};
for(const rel of fs.readdirSync(browser,{recursive:true})){
 const file=path.join(browser,rel);
 if(!fs.statSync(file).isFile()||rel.split(path.sep).some(p=>p.startsWith('.')))continue;
 const name='/'+rel.replaceAll('\\','/');
 files[name]=crypto.createHash('sha256').update(zlib.gzipSync(fs.readFileSync(file),{level:9})).digest('hex');
}
const cache='.firebase/hosting.ZGlzdFxjaGF2YXQtYmVyZXNoaXRcYnJvd3Nlcg.cache';
let cachedMatches=null;
if(fs.existsSync(cache)){
 const rows=fs.readFileSync(cache,'utf8').trim().split(/\r?\n/).map(row=>row.split(','));
 cachedMatches={total:rows.length,same:rows.filter(([k,,hash])=>files['/'+k.replaceAll('\\','/')]===hash).length};
}
fs.writeFileSync(current?'tmp/claims-reference.json':'docs/smart-ai-pilot/reference.json',JSON.stringify({base,cachedMatches,files},null,2)+'\n');
console.log('Local reference',Object.keys(files).length,cachedMatches);
