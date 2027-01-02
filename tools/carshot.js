// 차 한 대를 스튜디오 조명으로 크게 그려 PNG로 남기는 개발용 도구. 사이트에는 들어가지 않는다
// node tools/carshot.js 그림.png 차id [- 또는 carshapes를 대신할 폴더] [각도,각도 (기본 40,140. 0=앞, 90=옆, 180=뒤)] [도장색 #rrggbb]
const fs=require('fs'),http=require('http'),path=require('path'),{chromium}=require('playwright'),R=path.join(__dirname,'..');
const [png,id,dir,angs,paint]=process.argv.slice(2),A=(angs||'40,140').split(',').map(Number);
const srv=http.createServer((q,r)=>{let u=decodeURI(q.url.split('?')[0]);if(u==='/p.html'){r.setHeader('content-type','text/html');return r.end(`<body style="margin:0;background:#dfe3e8"><script src="vendor/three-r128.min.js"></script>${['carmodel','fit','carform','carshapes','carwheel','carlamp','cartrim','carshell','carbody'].map(f=>`<script src="${f}.js"></script>`).join('')}</body>`);}let f=dir&&dir!=='-'&&u.startsWith('/carshapes/')&&fs.existsSync(dir+u.slice(10))?dir+u.slice(10):path.join(R,u);if(!fs.existsSync(f)){r.statusCode=404;return r.end();}r.setHeader('content-type',f.endsWith('.js')?'text/javascript':'application/json');r.end(fs.readFileSync(f));}).listen(0,async()=>{
 const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']}),p=await b.newPage({viewport:{width:1400,height:700*A.length}});p.on('pageerror',e=>console.log('err',e.message));p.on('console',m=>m.type()==='error'&&console.log(m.text()));
 await p.goto('http://localhost:'+srv.address().port+'/p.html');
 await p.evaluate(async([id,A,P])=>{const T=THREE;
  await new Promise(r=>{const s=document.createElement('script');s.src='carshapes/'+id+'.js';s.onload=r;s.onerror=r;document.head.appendChild(s);});
  const v=CarModel.complete(await(await fetch('data/vehicles/'+id+'.json')).json()),sp=Fit.space(v,1);
  const ren=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});ren.setSize(1400,700);ren.localClippingEnabled=true;ren.outputEncoding=T.sRGBEncoding;ren.toneMapping=T.ACESFilmicToneMapping;ren.shadowMap.enabled=true;
  const sc=new T.Scene();sc.background=new T.Color(0xdfe3e8);const st=new T.Scene();st.background=new T.Color(0x9aa3ad);const mk=(w,h,x,y,z,c)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:c,side:2}));m.position.set(x,y,z);m.lookAt(0,0,0);st.add(m);};mk(8,3,0,6,0,0xffffff);mk(8,3,0,3,7,0xffffff);mk(8,3,0,3,-7,0xffffff);mk(20,20,0,-4,0,0x50555c);const pm=new T.PMREMGenerator(ren);sc.environment=pm.fromScene(st,.02).texture;const l=new T.DirectionalLight(0xffffff,1.2);l.position.set(3,6,5);sc.add(l);
  const car=CarBody.build(T,v,sp,{paint:P||'#c9ced4'});sc.add(car.root);const L=car.plan.L;
  for(const a of A){const c=new T.PerspectiveCamera(17,2,.1,50),t=a*Math.PI/180;c.position.set(L/2+11.5*Math.cos(t),1.25,11.5*Math.sin(t));c.lookAt(L/2-.1,.6,0);ren.render(sc,c);const i=new Image();i.src=ren.domElement.toDataURL();i.width=1400;await i.decode();document.body.appendChild(i);}
 },[id,A,paint]);
 await p.screenshot({path:png});await b.close();srv.close();});
