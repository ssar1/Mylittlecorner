'use strict';
const $ = id => document.getElementById(id);
function estimate(v) {
  const positive=['cpu','memory','podCpu','podMem','count','maxPods'];
  if(positive.some(k=>!Number.isFinite(v[k])||v[k]<=0)||!Number.isSafeInteger(v.count)||!Number.isSafeInteger(v.maxPods)) throw Error('Enter positive numbers. Pod counts must be whole numbers.');
  if(['usedCpu','usedMem','usedPods'].some(k=>!Number.isFinite(v[k])||v[k]<0)||!Number.isSafeInteger(v.usedPods)) throw Error('Existing requests must be zero or more, and existing pods must be a whole number.');
  if(v.mode==='estimate'&&(!Number.isFinite(v.reserve)||v.reserve<0||v.reserve>=100)) throw Error('System reserve must be between 0% and 99%.');
  const cpu=v.mode==='actual'?v.allocCpu:v.cpu*1000*(1-v.reserve/100);
  const mem=v.mode==='actual'?v.allocMem:v.memory*1024*(1-v.reserve/100);
  if(!Number.isFinite(cpu)||!Number.isFinite(mem)||cpu<=0||mem<=0) throw Error('Enter positive allocatable CPU and memory.');
  if(cpu>v.cpu*1000||mem>v.memory*1024) throw Error('Allocatable resources cannot exceed the node’s total size.');
  if(v.usedCpu>cpu||v.usedMem>mem||v.usedPods>v.maxPods) throw Error('Existing requests or pods exceed this node’s available capacity. Check the extra settings.');
  const freeCpu=cpu-v.usedCpu,freeMem=mem-v.usedMem;
  const fits=[Math.floor(freeCpu/v.podCpu),Math.floor(freeMem/v.podMem),v.maxPods-v.usedPods];
  const fit=Math.min(...fits);
  return {fit,fits,freeCpu,freeMem,nodes:fit?Math.ceil(v.count/fit):null,reason:['CPU','Memory','Pod slots'].filter((_,i)=>fits[i]===fit).join(' + ')};
}
const numeric=['cpu','memory','podCpu','podMem','count','reserve','allocCpu','allocMem','maxPods','usedCpu','usedMem','usedPods'];
function render(){
 const actual=$('mode').value==='actual'; $('actual').hidden=!actual; $('estimate').hidden=actual;
 const v=Object.fromEntries(numeric.map(id=>[id,$(id).value.trim()===''?NaN:Number($(id).value)]));v.mode=$('mode').value;
 try{const r=estimate(v);$('error').textContent='';$('results').hidden=false;$('fit').textContent=r.fit.toLocaleString();$('reason').textContent=r.fit?`${r.reason} limits how many fit on one node.`:`One pod does not fit: check ${r.reason.toLowerCase()}.`;$('nodes').textContent=r.nodes===null?'—':r.nodes.toLocaleString();$('nodeText').textContent=r.nodes===null?'Choose a larger node or reduce the pod request.':`node${r.nodes===1?'':'s'} needed for ${v.count.toLocaleString()} new pods`;$('breakdown').replaceChildren(...r.fits.map((n,i)=>{const row=document.createElement('div');row.className='row';const label=document.createElement('span');label.textContent=['CPU allows','Memory allows','Available pod slots'][i];const b=document.createElement('b');b.textContent=n.toLocaleString()+(i<2?' pods':'');row.append(label,b);return row;}));$('available').textContent=`Available for new pods: ${Math.floor(r.freeCpu).toLocaleString()}m CPU and ${Math.floor(r.freeMem).toLocaleString()} MiB memory.`;
 }catch(e){$('results').hidden=true;$('error').textContent=e.message;}
}
let catalog=[];
$('instance').addEventListener('change',()=>{const item=catalog.find(x=>x.instanceType===$('instance').value);if(item){$('cpu').value=item.vcpus;$('memory').value=item.memoryMiB/1024;}render();});
['cpu','memory'].forEach(id=>$(id).addEventListener('input',()=>{$('instance').value='custom';}));
$('planner').addEventListener('input',render);$('planner').addEventListener('change',render);$('planner').addEventListener('submit',e=>e.preventDefault());$('planner').addEventListener('reset',()=>setTimeout(render,0));
render();
fetch('./instances.json').then(r=>{if(!r.ok)throw Error();return r.json();}).then(items=>{catalog=items.filter(x=>typeof x.instanceType==='string'&&Number.isFinite(x.vcpus)&&x.vcpus>0&&Number.isFinite(x.memoryMiB)&&x.memoryMiB>0);catalog.forEach(x=>$('instance').add(new Option(`${x.instanceType} · ${x.vcpus} cores / ${x.memoryMiB/1024} GiB`,x.instanceType)));$('catalogStatus').textContent='Choose an EC2 example or enter a custom node size. Confirm specifications for your node.';}).catch(()=>{$('catalogStatus').textContent='EC2 examples could not load. Custom node sizes still work.';});
