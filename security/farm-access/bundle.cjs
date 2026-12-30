// Local release candidate only. Compose reviewed SQL into one transaction, never connect.
const fs=require('node:fs'),path=require('node:path');
function block(name){
  const s=fs.readFileSync(path.join(__dirname,name+'.sql'),'utf8').replace(/\r/g,'');
  if((s.match(/^begin;[ \t]*$/gim)||[]).length!==1 ||
     (s.match(/^commit;[ \t]*$/gim)||[]).length!==1 || !/^commit;\s*$/im.test(s) ||
     !/\ncommit;\s*$/i.test(s))throw Error('Check transaction boundaries in '+name);
  return s.replace(/^begin;[ \t]*$/im,'').replace(/\ncommit;\s*$/i,'');
}
const bundle=undo=>['-- Development candidate. Do not apply without approval.','begin;',
  ...(undo?['slots-rollback','rollback']:['install','slots-install']).map(block),'commit;',''].join('\n');
if(require.main===module){
  const dir=path.join(__dirname,'../../sql/local/farm-audit');
  const up=bundle(false),down=bundle(true);
  fs.mkdirSync(dir,{recursive:true});
  fs.writeFileSync(path.join(dir,'candidate-install.sql'),up);
  fs.writeFileSync(path.join(dir,'candidate-rollback.sql'),down);
}
module.exports={bundle};
