// An original pocket landscape. Static geometry is batched by material for mobile GPUs.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

window.createChapel = function(host) {
  const canvas=document.createElement('canvas');
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:"low-power"});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.65));
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-4,4,3,-3,0.1,80);
  camera.position.set(0,5.6,13);camera.lookAt(0,.85,0);
  const land=new T.Group();scene.add(land);
  const materials=new Map();
  function material(hex) {
    if(!materials.has(hex)) materials.set(hex,new T.MeshStandardMaterial({color:hex,roughness:.92,flatShading:true}));
    return materials.get(hex);
  }
  function mesh(geo,color,x,y,z,parent=land){
    let obj=new T.Mesh(geo,material(color));obj.position.set(x,y,z);parent.add(obj);return obj;
  }
  const box=(x,y,z,w,h,d,col)=>mesh(new T.BoxGeometry(w,h,d),col,x,y,z);
  const cyl=(x,y,z,t,b,h,col,n=28)=>mesh(new T.CylinderGeometry(t,b,h,n),col,x,y,z);
  function rock(x,y,z,w,h,d,col,parent=land){
    const o=mesh(new T.DodecahedronGeometry(1,0),col,x,y,z,parent);
    o.scale.set(w,h,d);return o;
  }
  let seed=83;
  const r=()=>((seed=seed*48271%2147483647)/2147483647);
  const spruce=['#254e42','#336956','#468464','#63945b'];
  const sand='#f2cf8f',white='#fff1cf',roof='#bd5732',trim='#91422b',glass='#265256',lit='#ffcc6b';
  material(lit).emissive.set('#ffac3f');material(lit).emissiveIntensity=.36;
  // Beveled island with strata, stone footpath and flowering meadow.
  cyl(0,-.61,0,2.31,1.99,.26,'#865442',40);
  cyl(0,-.36,0,2.42,2.31,.26,'#a6724c',40);
  cyl(0,-.195,0,2.43,2.42,.07,sand,40);
  cyl(0,-.09,0,2.49,2.4,.2,'#63945b',40);
  cyl(0,.055,0,2.4,2.49,.10,'#a0b966',40);
  for(let i=0;i<9;i++){
    let z=.8+i*.183;
    box(.27+Math.sin(i*.32)*.28,.117,z,.54+.05*Math.cos(i),.035,.156,i%2?'#f7e0af':sand).rotation.y=.22*Math.cos(i*.36);
  }
  function pine(x,z,h){
    cyl(x,.1+h*.18,z,.068,.095,h*.38,'#774a34',8);
    for(let i=0;i<3;i++){
      const col=spruce[Math.floor(r()*2)+Math.min(i,1)];
      cyl(x,.1+h*(.39+.2*i),z,0,h*(.265-.036*i),h*.53,col,9).rotation.y=r()*3;
    }
  }
  for(let [x,z,h] of [[-1.78,.15,1.95],[-1.3,1.02,1.34],[-1.26,-1.02,2.6],[-.6,-1.65,1.7],[.75,-1.6,1.88],[1.62,-.85,2.45],[1.92,.22,1.62],[1.38,1.32,1.02],[-2.13,-.53,1.18]])pine(x,z,h);
  // A chapel with a pitched terracotta roof, warm windows and a copper bell tower.
  box(.1,.71,-.24,1.48,1.23,1.85,white);
  box(.1,.18,-.24,1.57,.16,1.94,'#e0ba8c');
  const gable=new T.Shape();
  gable.moveTo(-.74,0);gable.lineTo(.74,0);gable.lineTo(0,.72);gable.closePath();
  mesh(new T.ExtrudeGeometry(gable,{depth:1.85,bevelEnabled:false}),white,.1,1.32,-1.165);
  for(let side of [-1,1]){
    box(.1+side*.41,1.64,-.24,1.245,.115,2.13,roof).rotation.z=-side*.75;
    box(.1+side*.857,1.20,-.24,.08,.105,2.12,trim);
    for(let i=0;i<3;i++){
      let z=.275-i*.545;
      box(.1+side*.75,.76,z,.035,.61,.297,glass);
      box(.1+side*.77,.76,z,.04,.51,.205,lit);
      box(.1+side*.80,.8,z,.028,.035,.245,glass);
    }
    box(.1+side*.52,.75,.698,.19,.42,.05,glass);
    box(.1+side*.52,.75,.726,.125,.345,.026,lit);
  }
  box(.1,2.05,-.014,.49,.96,.5,white);
  box(.1,2.29,.25,.208,.292,.06,glass);
  box(.349,2.29,-.014,.027,.29,.188,glass);
  box(.1,2.52,-.014,.65,.09,.66,trim);
  cyl(.1,2.83,-.014,.018,.477,.59,'#427269',4).rotation.y=Math.PI/4;
  box(.1,3.275,-.014,.068,.53,.068,'#d49643');
  box(.1,3.34,-.014,.346,.065,.066,'#d49643');
  box(.1,.49,.72,.49,.83,.09,trim);
  cyl(.1,.89,.72,.245,.245,.09,trim,20).rotation.x=Math.PI/2;
  box(.1,.49,.775,.021,.78,.03,'#633929');
  rock(.173,.55,.80,.035,.035,.03,lit);
  const round=(size,z,col)=>{cyl(.1,1.477,z,size,size,.05,col,20).rotation.x=Math.PI/2};
  round(.174,.704,glass);round(.127,.734,lit);
  for(let i=0;i<88;i++){
    let a=r()*6.28,dist=1.42+r()*.9,x=Math.sin(a)*dist,z=Math.cos(a)*dist;
    if(z>0&&x>-.18&&x<.98)continue;
    let t=.07+r()*.18;
    rock(x,.145,z,t,t*.9,t*.94,['#609452','#89b15a','#487b56','#a5ab8d'][i%4]);
    if(i%3===0)rock(x,.14+t*.85,z,.07,.068,.07,i%2?'#ffc85d':white);
  }
  // Batch immutable parts. The sky objects move independently.
  const parts=new Map();
  for(const o of [...land.children]){
    o.updateMatrix();const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();
    geo.deleteAttribute('uv');geo.applyMatrix4(o.matrix);
    if(!parts.has(o.material))parts.set(o.material,[]);
    parts.get(o.material).push(geo);o.geometry.dispose();land.remove(o);
  }
  parts.forEach((arr,mat)=>{land.add(new T.Mesh(mergeGeometries(arr),mat));arr.forEach(g=>g.dispose())});
  const clouds=[];
  for(const [x,y,z,size] of [[-2.4,2.27,-.56,.75],[2.46,1.8,-1.25,.54],[-2.7,.54,1,.39]]){
    const group=new T.Group();scene.add(group);group.position.set(x,y,z);clouds.push([group,x,y]);
    for(let i=-1;i<=1;i++)rock(i*.46*size,i===0?.12*size:0,0,.58*size,(i===0?.47:.30)*size,.46*size,'#fff8ea',group);
  }
  const ambient=new T.HemisphereLight('#fff7e8','#c89a70',1.93);
  const sun=new T.DirectionalLight('#fff0cb',2.43);sun.position.set(-4,7,4);
  const rim=new T.DirectionalLight('#fff5ce',1.2);rim.position.set(3,2,-5);
  scene.add(sun,ambient,rim);
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let step=0,raf,prior=0,start=performance.now(),angle=.54,target=.54,stopped=false;
  function size(){
    let w=host.clientWidth,h=host.clientHeight;
    if(!w||!h)return;
    renderer.setSize(w,h,false);
    const scale=Math.max(5.65,7.4*h/w);
    camera.left=-(scale*w/h)/2;camera.right=-camera.left;camera.top=scale/2;camera.bottom=-camera.top;
    camera.updateProjectionMatrix();draw(performance.now(),true);
  }
  const muted=()=>motion.matches||window.Closer?.animationsEnabled?.()===false;
  let still=muted();
  function theme(){
    const night=document.documentElement.dataset.theme==='dark';
    ambient.color.set(night?'#a7c4f0':'#fff7e8');ambient.intensity=night?1.35:1.93;
    sun.color.set(night?'#b2d2ff':'#fff0cb');sun.intensity=night?1.4:2.43;
    rim.color.set(night?'#a3ceff':'#fff5ce');
    material(lit).emissiveIntensity=night?1.65:.36;
    material('#fff8ea').color.set(night?'#76919e':'#fff8ea');refresh();
  }
  function draw(ms,force=false){
    if(stopped||document.hidden)return;
    if(!force&&ms-prior<33)return;
    const delta=Math.min(100,ms-prior);prior=ms;
    const t=still?0:(ms-start)*.001;
    angle=still?target:angle+(target-angle)*(1-Math.exp(-delta*.005));
    land.rotation.y=angle+Math.sin(t*.62)*.045;
    land.position.y=.05*Math.sin(t*1.1);
    clouds.forEach(([o,x,y],i)=>{o.position.x=x+Math.sin(t*.41+i)*.17;o.position.y=y+Math.sin(t*.85+i)*.073;});
    renderer.render(scene,camera);
  }
  function loop(ms){draw(ms);if(!still&&!stopped&&!document.hidden)raf=requestAnimationFrame(loop)}
  function refresh(){
    cancelAnimationFrame(raf);still=muted();
    if(!document.hidden){
      draw(performance.now(),true);
      if(!still&&!stopped)raf=requestAnimationFrame(loop);
    }
  }
  canvas.setAttribute('aria-hidden','true');host.appendChild(canvas);
  const observer=new ResizeObserver(size);observer.observe(host);size();theme();
  document.addEventListener('visibilitychange',refresh);motion.addEventListener('change',refresh);
  window.addEventListener('closer-theme',theme);
  return {
    step(n){step=n;target=[.54,-.32,-.74,.36,.69,.18,-.48,.35,.02][step]??.54;if(still)draw(performance.now(),true)},
    dispose(){
      stopped=true;cancelAnimationFrame(raf);observer.disconnect();
      document.removeEventListener('visibilitychange',refresh);motion.removeEventListener('change',refresh);
      window.removeEventListener('closer-theme',theme);
      scene.traverse(o=>o.geometry?.dispose());materials.forEach(m=>m.dispose());renderer.dispose();renderer.forceContextLoss();canvas.remove();
    }
  };
};
