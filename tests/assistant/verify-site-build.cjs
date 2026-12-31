// Run in the isolated release directory. Never connect to a Firebase project.
const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {resolve}=require('node:path');
const read=file=>fs.readFileSync(file);
const json=file=>JSON.parse(read(file));
const manifest=json('manifest.json');
const hash=file=>crypto.createHash('sha256').update(read(file)).digest('hex');
const walk=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(entry=>{
 assert.ok(!entry.isSymbolicLink());
 return entry.isDirectory()?walk(dir+'/'+entry.name):[dir+'/'+entry.name];
}).sort();
for(const [file,expected] of Object.entries(manifest.sha256))assert.equal(hash(file),expected,file);
const api=require(resolve('functions/lib/index.js'));
assert.deepEqual(Object.keys(api),['bereshitAssistant']);
assert.deepEqual(api.bereshitAssistant.__endpoint.secretEnvironmentVariables.map(s=>s.key).sort(),
 ['SUPABASE_JWT_SECRET','SUPABASE_URL']);
assert.equal(manifest.funded,false);
const policy=require(resolve('functions/lib/assistant/site-control.js'));
assert.equal(policy.allocated,false);
const tools=Object.keys(JSON.parse(fs.readFileSync(require('node:path').join(__dirname,'../../docs/smart-ai-pilot/config.example.json'))).tools);
assert.equal(tools.length,10);
const flag={settingsVerified:true,tools:Object.fromEntries(tools.map(t=>[t,true]))};
assert.deepEqual(tools.filter(t=>policy.allowed(flag,t)),['searchSystemDocumentation']);
const cfg=json('firebase.json');
assert.equal(cfg.hosting.site,'bereshit-ac5d8');
assert.equal(cfg.hosting.rewrites[0].source,'/assistant');
assert.equal(cfg.hosting.rewrites[0].function.functionId,'bereshitAssistant');
assert.equal(cfg.hosting.public,'dist/chavat-bereshit/browser');
const lib=walk('functions/lib');
assert.deepEqual(lib,manifest.server.filter(f=>f.startsWith('functions/src/')).map(f=>f.replace('/src/','/lib/').replace(/\.ts$/,'.js')).sort());
const hosting=walk(cfg.hosting.public);
assert.ok(hosting.includes(cfg.hosting.public+'/index.html'));
let branding=0;
for(const file of hosting){
 assert.ok(!/\.map$|\.env$|\/assistant$/.test(file),file);
 if(!/\.(js|json|html|css)$/.test(file))continue;
 const text=read(file).toString();
 assert.ok(!/OPENAI_API_KEY|SUPABASE_JWT_SECRET|sk-(?:proj-)?[A-Za-z0-9_-]{40,}|api\.openai\.com/.test(text),file);
 if(text.includes('Smart AI'))branding++;
}
assert.ok(branding>0);
const server=[...lib,'functions/package.json','functions/package-lock.json','functions/tsconfig.json'];
const artifactHashes=Object.fromEntries([...server,...hosting].map(f=>[f,hash(f)]));
fs.writeFileSync('artifacts.json',JSON.stringify({server,hosting,artifactHashes},null,2));
console.log({hosting:hosting.length,server:server.length,branding,funded:manifest.funded});
