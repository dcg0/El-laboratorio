const fs=require('fs'),vm=require('vm'),assert=require('assert');
const rect=(l,t,w,h)=>({left:l,top:t,right:l+w,bottom:t+h,width:w,height:h});
let now=0, callback=null, reduce=false;
const img={};
const robot={style:{},offsetWidth:80,offsetHeight:61.7,querySelector:()=>img};
const ctx={setTransform(){},clearRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},arc(){},fill(){},createRadialGradient(){return {addColorStop(){}}}};
const canvas={style:{},width:0,height:0,getContext:()=>ctx};
const layer={style:{},setAttribute(){},querySelector:s=>s.includes('canvas')?canvas:robot};
const cards=Array.from({length:26},(_,i)=>({i,getBoundingClientRect:()=>rect(20+(i%3)*220,120+Math.floor(i/3)*180,200,160)}));
const section={querySelectorAll:()=>cards,appendChild(){},getBoundingClientRect:()=>rect(0,0,700,3000)};
const header={getBoundingClientRect:()=>rect(0,0,700,80)};
const windowObj={innerHeight:200,devicePixelRatio:2,matchMedia:()=>({get matches(){return reduce},addEventListener(){}}),getComputedStyle:()=>({borderTopLeftRadius:'18px'}),requestAnimationFrame(cb){callback=cb;return 1},cancelAnimationFrame(){callback=null}};
const document={hidden:false,documentElement:{clientHeight:200},getElementById:()=>section,querySelector:()=>header,createElement:()=>layer,addEventListener(){}};
const sandbox={window:windowObj,document,performance:{now:()=>now},Set,Math,console};
let src=fs.readFileSync(require('path').join(__dirname, '../assets/js/welding-robot-cards.js'),'utf8');
src=src.replace(/\}\)\(\);\s*$/, 'window.__test = {state:()=>({phase,completed:completed.size,current,next,progress,phaseStart}),point,geometry,findNext,start,stop};})();');
vm.runInNewContext(src,sandbox);
const test=windowObj.__test;
assert(test,'test instrumentation');
// Avanza un poco, pausa la sección y comprueba que no se salta la tarjeta.
for(now=0;now<=2500;now+=100){let cb=callback;callback=null;cb(now)}
const beforePause=test.state(); test.stop(); now+=5000; test.start();
{let cb=callback;callback=null;cb(now)}
const afterPause=test.state();
assert.equal(afterPause.current,beforePause.current);
assert(Math.abs(afterPause.progress-beforePause.progress)<0.03,'resume must preserve progress');
let last=-1, finished=[]; let cooldownAt=null;
for(now+=100;now<400000;now+=100){assert(callback,'RAF should be scheduled');let cb=callback;callback=null;cb(now);let s=test.state();if(s.completed!==last){if(s.completed>0)finished.push(s.current);last=s.completed;}if(s.phase==='cooldown'){cooldownAt=now;break}}
assert.equal(test.state().completed,26);assert.deepEqual(finished,Array.from({length:26},(_,i)=>i));
assert.equal(test.state().phase,'cooldown');assert.equal(robot.style.transform,'translate3d(-1000px,-1000px,0)');
const before=cooldownAt+9900; now=before; {let cb=callback;callback=null;cb(now)};assert.equal(test.state().phase,'cooldown');
now=cooldownAt+10000; {let cb=callback;callback=null;cb(now)};assert.equal(test.state().phase,'await');assert.equal(test.state().completed,0);
const g={x:10,y:20,w:340,h:460,r:18};
const p0=test.point(g,0), p1=test.point(g,1);assert(Math.abs(p0.x-p1.x)<1e-8&&Math.abs(p0.y-p1.y)<1e-8);
let prev=p0;for(let i=1;i<=10000;i++){let p=test.point(g,i/10000);assert(p.x>=g.x-1e-7&&p.x<=g.x+g.w+1e-7&&p.y>=g.y-1e-7&&p.y<=g.y+g.h+1e-7);assert(Math.hypot(p.x-prev.x,p.y-prev.y)<1,'continuous rounded contour');prev=p;}
console.log('PASS: 26 cards in DOM order, exit, exactly 10s cooldown, closed continuous contour, small canvas',canvas.width,canvas.height);
