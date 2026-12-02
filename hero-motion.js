/* Continuous original-art sway: no cutouts, removed paint, pixel reads or noise. */
(() => {
  const scene=document.querySelector('.hero-scene');
  const image=scene?.querySelector('.hero-art');
  const canvas=scene?.querySelector('.hero-motion');
  if(!scene||!image||!canvas)return;
  const ctx=canvas.getContext('2d');if(!ctx)return;
  let W=1774,H=887,renderScale=1;
  const mobileQuery=matchMedia('(max-width:800px)');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const desktopFields=[
    // Interiors turn together. The falloff reaches zero outside the painted feature.
    {box:[686,312,242,206],pivot:[806,485],angle:2.4,period:7.0,phase:.4,edge:30},
    {box:[890,375,298,287],pivot:[1014,616],angle:.45,period:9.5,phase:1.5,edge:36},
    {box:[110,0,240,165],pivot:[240,15],angle:2.3,period:8.0,phase:.5,edge:26},
    {box:[340,0,340,174],pivot:[460,25],angle:2.1,period:9.0,phase:1.1,edge:30},
    {box:[700,0,340,197],pivot:[813,25],angle:2.3,period:8.5,phase:1.8,edge:30},
    {box:[0,412,278,475],pivot:[95,887],angle:1.7,period:8.2,phase:.7,edge:36},
    {box:[1430,448,344,439],pivot:[1680,887],angle:1.7,period:9.2,phase:1.6,edge:38},
    {box:[670,100,104,158],pivot:[717,113],angle:1.2,period:8.5,phase:1.8,edge:14}
  ];
  // Patches have stationary outer edges and share every interior mesh vertex.
  const desktopRegions=[[680,305,518,365],[100,0,950,272],[0,402,290,485],[1420,438,354,449]];
  // Mobile keeps the supplied artwork still; only the waterfall and sky effects animate.
  const mobileFields=[];
  /*
    {box:[298,1022,163,161],pivot:[386,1170],angle:.85,period:8.5,phase:.4,edge:29},
    {box:[445,1072,216,243],pivot:[550,1290],angle:.3,period:10,phase:1.5,edge:34},
    {box:[0,908,139,211],pivot:[18,1105],angle:.75,period:9,phase:.5,edge:26},
    {box:[0,1198,293,474],pivot:[88,1660],angle:.7,period:9.5,phase:1.1,edge:38},
    {box:[763,1175,178,497],pivot:[908,1660],angle:.7,period:10.5,phase:1.8,edge:32}
  ];
  */
  const mobileRegions=[];
  let fields=desktopFields,regions=desktopRegions,meshes=[],isMobile=false;
  const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
  // Lock the woody structure; only leaves beyond these attachment corridors sway.
  const branchLines=[
    [[75,146],[145,92],[206,61],[275,33],[320,28],[385,38],[440,55],[489,65],[545,71],[598,91],[650,107],[706,113],[750,100],[788,76],[820,52],[879,20],[929,4]],
    [[255,34],[357,3],[460,0],[548,10],[618,28],[690,10],[735,0]]
  ];
  function distanceToBranch(x,y){
    let closest=Infinity;
    for(const line of branchLines)for(let i=1;i<line.length;i++){
      const [ax,ay]=line[i-1],[bx,by]=line[i],dx=bx-ax,dy=by-ay;
      const t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)));
      closest=Math.min(closest,Math.hypot(x-ax-t*dx,y-ay-t*dy));
    }
    return closest;
  }
  function makeMeshes(){return regions.map(([x,y,w,h])=>{
    const step=y===0?20:40;
    const cols=Math.ceil(w/step),rows=Math.ceil(h/step),points=[],triangles=[];
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const px=x+w*i/cols,py=y+h*j/rows;
      const influences=[];
      fields.forEach((field,index)=>{
        const [fx,fy,fw,fh]=field.box;
        const distance=Math.min(px-fx,fx+fw-px,py-fy,fy+fh-py);
        let weight=smooth(distance/field.edge);
        if(!isMobile){
          if(index>=2&&index<=4)weight*=smooth((distanceToBranch(px,py)-50)/26);
          if(index===7)weight*=smooth((py-120)/24);
          if(index===6)weight*=Math.max(smooth((px-1665)/65),smooth((py-500)/80));
        }
        if(weight>0)influences.push({index,weight});
      });
      points.push({x:px,y:py,influences});
    }
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const a=j*(cols+1)+i,b=a+1,c=a+cols+1,d=c+1;
      triangles.push([a,b,d],[a,d,c]);
    }
    return {points,triangles:triangles.filter(indices=>indices.some(i=>points[i].influences.length>0))};
  });}
  function triangle(source,dest){
    const [s0,s1,s2]=source,[d0,d1,d2]=dest;
    const sx1=s1.x-s0.x,sy1=s1.y-s0.y,sx2=s2.x-s0.x,sy2=s2.y-s0.y;
    const dx1=d1.x-d0.x,dy1=d1.y-d0.y,dx2=d2.x-d0.x,dy2=d2.y-d0.y;
    const det=sx1*sy2-sx2*sy1;
    const a=(dx1*sy2-dx2*sy1)/det,c=(dx2*sx1-dx1*sx2)/det;
    const b=(dy1*sy2-dy2*sy1)/det,d=(dy2*sx1-dy1*sx2)/det;
    const e=d0.x-a*s0.x-c*s0.y,f=d0.y-b*s0.x-d*s0.y;
    ctx.save();
    // Half-pixel overlap prevents antialiased hairlines between adjacent triangles.
    const cx=(d0.x+d1.x+d2.x)/3,cy=(d0.y+d1.y+d2.y)/3;
    ctx.beginPath();dest.forEach((p,i)=>{const dx=p.x-cx,dy=p.y-cy,length=Math.hypot(dx,dy);const x=p.x+dx/length*.65,y=p.y+dy/length*.65;if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);});ctx.closePath();ctx.clip();
    ctx.setTransform(a*renderScale,b*renderScale,c*renderScale,d*renderScale,e*renderScale,f*renderScale);
    const sx=Math.max(0,Math.min(s0.x,s1.x,s2.x)-2),sy=Math.max(0,Math.min(s0.y,s1.y,s2.y)-2);
    const sw=Math.min(W,Math.max(s0.x,s1.x,s2.x)+2)-sx,sh=Math.min(H,Math.max(s0.y,s1.y,s2.y)+2)-sy;
    ctx.drawImage(image,sx,sy,sw,sh,sx,sy,sw,sh);ctx.restore();
  }
  function breeze(time){
    const rotations=fields.map(field=>{
      const wave=time*2*Math.PI/field.period;
      const angle=field.angle*(.94*Math.sin(wave+field.phase)+.06*Math.sin(wave*1.5+field.phase))*Math.PI/180;
      return {cos:Math.cos(angle),sin:Math.sin(angle)};
    });
    for(const mesh of meshes){
      const moved=mesh.points.map(point=>{
        let dx=0,dy=0;
        for(const {index,weight} of point.influences){
          const field=fields[index],rotation=rotations[index];
          const x=point.x-field.pivot[0],y=point.y-field.pivot[1];
          dx+=(x*(rotation.cos-1)-y*rotation.sin)*weight;
          dy+=(x*rotation.sin+y*(rotation.cos-1))*weight;
        }
        return {x:point.x+dx,y:point.y+dy};
      });
      for(const indices of mesh.triangles)triangle(indices.map(i=>mesh.points[i]),indices.map(i=>moved[i]));
    }
  }
  const desktopStreams=[
    [[1735,302],[1683,306],[1688,395],[1660,478],.7],
    [[1725,303],[1676,312],[1676,398],[1650,484],1],
    [[1713,307],[1668,326],[1667,412],[1639,486],.8],
    [[1701,310],[1662,336],[1664,430],[1631,490],.55],
    [[1742,301],[1707,313],[1721,364],[1703,409],.7],
    [[1735,303],[1704,323],[1711,373],[1698,421],.4]
  ];
  const desktopChannel='M1680 310 Q1658 330 1650 391 Q1646 452 1615 496 L1655 486 Q1691 452 1694 381 Q1697 324 1747 299 L1738 318 Q1722 337 1721 400 L1697 424 Q1699 346 1711 325 Z';
  const mobileStreams=[
    [[870,971],[827,978],[837,1053],[802,1108],.8],
    [[858,975],[816,984],[823,1052],[789,1109],.9],
    [[846,978],[809,1001],[813,1066],[779,1110],.6],
    [[879,976],[861,1010],[868,1063],[842,1095],.5]
  ];
  const mobileChannel='M820 983 Q804 1014 803 1066 L775 1115 L821 1112 Q843 1076 846 1030 Q850 990 883 973 L890 981 Q873 1012 877 1042 L851 1104 L832 1108 Q851 1054 851 1017 Z';
  let streams=desktopStreams,channel=new Path2D(desktopChannel);
  function bezier(s,t){const m=1-t;return [m*m*m*s[0][0]+3*m*m*t*s[1][0]+3*m*t*t*s[2][0]+t*t*t*s[3][0],m*m*m*s[0][1]+3*m*m*t*s[1][1]+3*m*t*t*s[2][1]+t*t*t*s[3][1]];}
  function water(time){
    ctx.save();ctx.clip(channel);ctx.globalCompositeOperation='screen';
    for(let j=0;j<streams.length;j++){
      const s=streams[j];
      for(let k=0;k<14;k++){
        const phase=(time*(.27+j*.015)+k/14+j*.173)%1;
        const t=phase*phase, length=.035+(k%4)*.022;
        const p=bezier(s,t),q=bezier(s,Math.min(1,t+length));
        const gradient=ctx.createLinearGradient(p[0],p[1],q[0],q[1]);
        gradient.addColorStop(0,'rgba(203,228,255,0)');
        gradient.addColorStop(.45,`rgba(225,244,255,${(.12+(k%3)*.065)*s[4]})`);
        gradient.addColorStop(1,'rgba(235,248,255,0)');
        ctx.strokeStyle=gradient;ctx.lineWidth=1.4+(k%3)*1.5;ctx.lineCap='round';
        ctx.beginPath();ctx.moveTo(p[0],p[1]);
        for(let step=1;step<=6;step++){const v=bezier(s,Math.min(1,t+length*step/6));ctx.lineTo(v[0],v[1]);}ctx.stroke();
      }
    }
    ctx.restore();
    ctx.save();ctx.globalCompositeOperation='screen';
    for(let k=0;k<12;k++){
      const life=(time*.20+k/12)%1,fade=Math.sin(life*Math.PI)*.085;
      const x=(isMobile?804:1644)+Math.sin(k*2.4+life)*18+life*8,y=(isMobile?1106:480)-life*(12+k%4*3),r=3+life*6;
      const glow=ctx.createRadialGradient(x,y,0,x,y,r);glow.addColorStop(0,`rgba(230,239,255,${fade})`);glow.addColorStop(1,'rgba(230,239,255,0)');ctx.fillStyle=glow;ctx.fillRect(x-r,y-r,r*2,r*2);
    }
    ctx.restore();
  }



  // Two open-sky lanes avoid the castle, moon, dragon, leaves and text.
  const desktopMeteorLanes=[[[1000,180],[1180,240]],[[1550,40],[1720,140]]];
  const mobileMeteorLanes=[[[80,180],[330,290]],[[545,490],[795,590]]];
  let meteorLanes=desktopMeteorLanes;
  let meteor=null,nextMeteorAt=8,meteorCount=0;
  function shootingStar(time){
    if(!meteor&&time>=nextMeteorAt){
      const lane=meteorLanes[meteorCount%meteorLanes.length];
      meteor={start:time,duration:1.15,from:lane[0],to:lane[1]};meteorCount++;
      canvas.dataset.shootingStar='visible';canvas.dataset.shootingStarsPlayed=String(meteorCount);
    }
    if(!meteor)return;
    const progress=(time-meteor.start)/meteor.duration;
    if(progress>=1){meteor=null;nextMeteorAt=time+22+(meteorCount*7%13);canvas.dataset.shootingStar='waiting';return;}
    const [ax,ay]=meteor.from,[bx,by]=meteor.to,dx=bx-ax,dy=by-ay,length=Math.hypot(dx,dy);
    const x=ax+dx*progress,y=ay+dy*progress,tail=Math.min(95,length*progress);
    const tx=x-dx/length*tail,ty=y-dy/length*tail;
    const opacity=Math.min(1,progress/.12,(1-progress)/.22);
    ctx.save();ctx.globalCompositeOperation='screen';ctx.globalAlpha=Math.max(0,opacity);
    const trail=ctx.createLinearGradient(tx,ty,x,y);
    trail.addColorStop(0,'rgba(255,221,155,0)');trail.addColorStop(.65,'rgba(255,230,177,.4)');trail.addColorStop(1,'rgba(255,252,232,.95)');
    ctx.strokeStyle=trail;ctx.lineWidth=1.8;ctx.lineCap='round';ctx.shadowColor='#ffe5ac';ctx.shadowBlur=7;
    ctx.beginPath();ctx.moveTo(tx,ty);ctx.lineTo(x,y);ctx.stroke();
    ctx.fillStyle='#fffbea';ctx.beginPath();ctx.arc(x,y,1.9,0,Math.PI*2);ctx.fill();ctx.restore();
  }

  const desktopStars=scene.querySelector('.stars').innerHTML;
  function configure(){
    isMobile=mobileQuery.matches;
    W=isMobile?941:1774;H=isMobile?1672:887;
    renderScale=isMobile?Math.min(1,scene.clientWidth*Math.min(devicePixelRatio||1,1.5)/W):1;
    canvas.width=Math.round(W*renderScale);canvas.height=Math.round(H*renderScale);
    fields=isMobile?mobileFields:desktopFields;regions=isMobile?mobileRegions:desktopRegions;
    meshes=makeMeshes();streams=isMobile?mobileStreams:desktopStreams;
    channel=new Path2D(isMobile?mobileChannel:desktopChannel);
    meteorLanes=isMobile?mobileMeteorLanes:desktopMeteorLanes;
    meteor=null;nextMeteorAt=8;meteorCount=0;
    const stars=scene.querySelector('.stars');
    if(!isMobile)stars.innerHTML=desktopStars;
    else{
      stars.replaceChildren();
      // Stay in the open sky, above the castle, dragon, and children.
      const points=[[7,8],[24,15],[68,6],[91,10],[13,38],[84,42],[4,60],[94,64],[7,84],[88,87],[17,96],[73,94],[35,19],[61,34],[46,90],[51,4],[29,76],[76,59]];
      points.forEach(([x,y],i)=>{
        const star=document.createElement('span');star.className='sky-star';
        star.style.cssText=`--x:${x}%;--y:${y}%;--size:${i%4===0?2.2:1.2}px;--delay:-${i*.71}s;--duration:${3+i%4}s`;
        stars.append(star);
      });
    }
    canvas.dataset.artwork=isMobile?'mobile':'desktop';
  }
  let generation=0,inView=true,wake=()=>{};
  if('IntersectionObserver' in window)new IntersectionObserver(entries=>{
    inView=entries[0].isIntersecting;
    scene.classList.toggle('motion-paused',!inView);
    wake();
  }).observe(scene);
  document.addEventListener('visibilitychange',()=>wake());
  reduced.addEventListener('change',()=>wake());
  new MutationObserver(()=>wake()).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
  async function start(){
    const run=++generation;
    scene.classList.remove('motion-ready');
    try{await image.decode();}catch(error){canvas.dataset.animationState='error';return;}
    if(run!==generation)return;
    configure();
    let clock=0,last=performance.now(),lastDraw=0,drawn=false,lastSecond=-1,request=0;
    const isPaused=()=>!inView||scene.classList.contains('motion-paused')||reduced.matches||document.hidden||document.documentElement.classList.contains('mobile-menu-open');
    wake=()=>{
      if(run!==generation)return;
      if(isPaused()){
        cancelAnimationFrame(request);request=0;
        canvas.dataset.animationState='paused';
      }else if(!request){last=performance.now();request=requestAnimationFrame(frame);}
    };
    function frame(now){
      if(run!==generation)return;
      request=0;
      const paused=isPaused();
      const dt=Math.min(.1,Math.max(0,(now-last)/1000));last=now;
      const state=reduced.matches?'reduced-motion':paused?'paused':'running';
      if(canvas.dataset.animationState!==state)canvas.dataset.animationState=state;
      if(!paused)clock+=dt;
      const second=Math.floor(clock);
      if(second!==lastSecond){canvas.dataset.motionSeconds=String(second);lastSecond=second;}
      if((!paused&&now-lastDraw>=1000/(isMobile?24:30))||!drawn){
        ctx.setTransform(renderScale,0,0,renderScale,0,0);ctx.clearRect(0,0,W,H);ctx.drawImage(image,0,0,W,H);
        breeze(clock);water(clock);shootingStar(clock);drawn=true;lastDraw=now;canvas.dataset.frameMilliseconds=String(Math.round(performance.now()-now));
      }
      if(!paused)request=requestAnimationFrame(frame);
    }
    canvas.dataset.renderer='continuous-anchored-sway';canvas.dataset.shootingStar='waiting';scene.classList.add('motion-ready');frame(performance.now());
  }
  image.addEventListener('load',start);
  mobileQuery.addEventListener('change',start);
  start();
})();
