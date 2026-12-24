const fs=require('fs'), vm=require('vm'), path=require('path'), Module=require('module');
const code=fs.readFileSync(path.join(__dirname,'drpy.bundle.cjs'),'utf8');
const ctx0=vm.createContext({});
const names=vm.runInContext('Object.getOwnPropertyNames(globalThis)', ctx0);
const target={};
for(const n of names){ try{ target[n]=vm.runInContext(n, ctx0); }catch(e){} }
target.console=console; target.require=(id)=>Module.createRequire(path.join(__dirname,'x.cjs'))(id);
target.module={exports:{}}; target.exports=target.module.exports; target.global=target; target.globalThis=target;
const missing=new Set();
function makeProxy(){ return new Proxy(function(){}, { get(t,p){ if(p===Symbol.toPrimitive) return ()=>''; if(p==='then') return undefined; return makeProxy(); }, apply(){ return makeProxy(); }, construct(){ return makeProxy(); }, has(){return true;} }); }
const proxy=new Proxy(target,{
  has(t,p){ return true; },
  get(t,p){ if(p in t) return t[p]; if(typeof p==='string') missing.add(p); return makeProxy(); },
  set(t,p,v){ t[p]=v; return true; }
});
try{
  vm.createContext(proxy);
  const fn=vm.runInContext('(function(module,exports,require,global){'+code+'\n})', proxy, {filename:'drpy.bundle.cjs'});
  fn.call(target.module.exports, target.module, target.exports, target.require, target);
  console.log('LOADED', Object.keys(target.module.exports));
}catch(e){ console.log('ERR', e.name, e.message); console.log((e.stack||'').split('\n').slice(0,4).join('\n')); }
console.log('missing:', [...missing].join(', '));
