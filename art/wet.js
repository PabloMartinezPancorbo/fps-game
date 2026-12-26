/* ArenaWet: damp streets with puddles that mirror the city.
   patch(material)  makes a MeshStandardMaterial ground surface react to water (only faces that look up, near y=0)
   render(renderer, scene, camera, preset)  draws the mirrored view once per frame, before the main view
   Only objects on layer 3 are mirrored, unless the preset asks for everything. show(object) puts a tree on that layer.
   Without this file the ground stays dry. */
(function(root){
'use strict';
const W={level:0,layer:3},Y=.055,U={wR:{value:null},wM:{value:new THREE.Matrix4()},wet:{value:0},wK:{value:0},wT:{value:0},wRain:{value:0}};
W.uniforms=U;
W.show=o=>o&&o.traverse(m=>m.layers.enable(W.layer));
W.patch=m=>{
    if(!m||m.userData.wet||!m.isMeshStandardMaterial)return m;m.userData.wet=true;const old=m.onBeforeCompile;
    m.onBeforeCompile=(s,r)=>{if(old)old(s,r);Object.assign(s.uniforms,U);
        s.vertexShader='varying vec3 wP;varying float wUp;varying vec4 wC;uniform mat4 wM;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vec4 wW=modelMatrix*vec4(transformed,1.);wP=wW.xyz;wUp=normalize(mat3(modelMatrix)*objectNormal).y;wC=wM*wW;');
        s.fragmentShader=`varying vec3 wP;varying float wUp;varying vec4 wC;uniform sampler2D wR;uniform float wet,wK,wT,wRain;float wPud,wFilm;vec2 wRip;
            float wh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
            float wn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(wh(i),wh(i+vec2(1.,0.)),f.x),mix(wh(i+vec2(0.,1.)),wh(i+vec2(1.,1.)),f.x),f.y);}
            vec2 wDrop(vec2 p){vec2 c=floor(p),f=fract(p)-.5;float h=wh(c+7.),t=fract(wT*(.7+.6*h)+h*9.);vec2 o=(vec2(wh(c+1.3),wh(c+4.7))-.5)*.5,d=f-o;float l=length(d);return d/max(l,.001)*sin((l-t*.5)*46.)*smoothstep(.07,.0,abs(l-t*.5))*(1.-t);}\n`+s.fragmentShader
            .replace('#include <map_fragment>',`#include <map_fragment>
            float wG=step(.9,wUp)*step(wP.y,.30);float wN=wn(wP.xz*.13)*.62+wn(wP.xz*.41+9.)*.27+wn(wP.xz*1.9)*.11;
            wPud=wG*wet*smoothstep(.62-.20*wet,.66-.17*wet,wN);wFilm=wG*wet*(.35+.65*smoothstep(.30,.58,wN));wRip=wRain*wPud*(wDrop(wP.xz*1.6)+wDrop(wP.xz*2.3+3.7));
            diffuseColor.rgb*=mix(1.,.62,wFilm)*mix(1.,.55,wPud);`)
            .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=mix(mix(roughnessFactor,roughnessFactor*.55,wFilm),.07,wPud);')
            .replace('#include <normal_fragment_maps>','vec3 wFlat=normal;\n#include <normal_fragment_maps>\n normal=normalize(mix(normal,wFlat,wPud*.96)+vec3(wRip.x,0.,wRip.y)*.10);')
            .replace('#include <aomap_fragment>',`#include <aomap_fragment>
            if(wK>0.&&wG>0.){float cs=clamp(dot(normalize(cameraPosition-wP),vec3(0.,1.,0.)),0.,1.),fr=.07+.93*pow(1.-cs,3.2);
                vec2 q=wC.xy/wC.w+(normal.xy-wFlat.xy)*vec2(.05,.09)*(1.-wPud*.6)+wRip*.012;float rough=mix(3.6,.4,wPud);
                vec3 R=texture2D(wR,q,rough).rgb*.5+texture2D(wR,q+vec2(0.,.012*rough),rough).rgb*.3+texture2D(wR,q-vec2(0.,.016*rough),rough+.6).rgb*.2;
                float e=smoothstep(0.,.03,q.y)*smoothstep(1.,.97,q.y);totalEmissiveRadiance+=R*1.55*fr*wK*e*max(wPud,wFilm*.42);}`);};
    const key=m.customProgramCacheKey?m.customProgramCacheKey():'';m.customProgramCacheKey=()=>'wet'+(old?key:'');m.needsUpdate=true;return m;
};
let T=null,cam=null;const n=new THREE.Vector3(0,1,0),a=new THREE.Vector3(),v=new THREE.Vector3(),look=new THREE.Vector3(),rot=new THREE.Matrix4(),pl=new THREE.Plane(),cp=new THREE.Vector4(),q=new THREE.Vector4(),sz=new THREE.Vector2();
W.set=(level,rain)=>{W.level=level;U.wet.value=level;U.wRain.value=rain||0;};
W.off=()=>{U.wK.value=0;};
W.render=(r,scene,camera,preset,dt,encoding)=>{
    U.wT.value+=dt||0;if(!preset||!preset.reflect||W.level<.05){W.off();return false;}
    r.getDrawingBufferSize(sz);const w=Math.max(2,Math.min(preset.full?1024:640,Math.round(sz.x*preset.reflect))),h=Math.max(2,Math.round(w*sz.y/sz.x));
    if(!T){T=new THREE.WebGLRenderTarget(w,h,{minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:true,format:THREE.RGBAFormat,stencilBuffer:true/* 24-bit depth */});U.wR.value=T.texture;cam=new THREE.PerspectiveCamera();}
    if(T.width!==w||T.height!==h)T.setSize(w,h);
    camera.updateMatrixWorld();a.setFromMatrixPosition(camera.matrixWorld);if(a.y<Y+.02){W.off();return false;}
    rot.extractRotation(camera.matrixWorld);look.set(0,0,-1).applyMatrix4(rot).add(a);v.copy(a);v.y=2*Y-a.y;look.y=2*Y-look.y;
    cam.position.copy(v);cam.up.set(0,1,0).applyMatrix4(rot).reflect(n);cam.lookAt(look);cam.near=camera.near;cam.far=camera.far;cam.updateMatrixWorld();cam.projectionMatrix.copy(camera.projectionMatrix);cam.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    U.wM.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    // clip at the ground so nothing under it is mirrored
    pl.setFromNormalAndCoplanarPoint(n,a.set(0,Y,0)).applyMatrix4(cam.matrixWorldInverse);cp.set(pl.normal.x,pl.normal.y,pl.normal.z,pl.constant);const P=cam.projectionMatrix.elements;
    q.set((Math.sign(cp.x)+P[8])/P[0],(Math.sign(cp.y)+P[9])/P[5],-1,(1+P[10])/P[14]);cp.multiplyScalar(2/cp.dot(q));P[2]=cp.x;P[6]=cp.y;P[10]=cp.z+1;P[14]=cp.w;
    cam.layers.set(W.layer);if(preset.full)cam.layers.enable(0);
    const old=r.getRenderTarget(),auto=r.shadowMap.autoUpdate;U.wK.value=0;U.wR.value=null;r.shadowMap.autoUpdate=false;
    try{r.setRenderTarget(T);r.clear();r.render(scene,cam);}finally{r.setRenderTarget(old);r.shadowMap.autoUpdate=auto;U.wR.value=T.texture;}
    U.wK.value=1;return true;
};
/* Falling rain round the camera, as short streaks. */
W.rain=(count,time)=>{
    const P=new Float32Array(count*6),E=new Float32Array(count*2);for(let i=0;i<count;i++){const x=Math.random()*30,y=Math.random()*18,z=Math.random()*30,s=.7+Math.random()*.6;P.set([x,y,z,x,y,z],i*6);E[i*2]=s;E[i*2+1]=-s;}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('e',new THREE.BufferAttribute(E,1));
    const m=new THREE.ShaderMaterial({uniforms:{t:time,ph:{value:1},c:{value:new THREE.Color(0xa9bde6)}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:'attribute float e;uniform float t;varying float b;void main(){vec3 B=vec3(30.,18.,30.);float s=abs(e);vec3 v=vec3(-1.6,-21.,.9)*s;vec3 o=position+v*t;o=cameraPosition+mod(o-cameraPosition,B)-B*.5;o.y+=4.;if(e<0.)o-=v*.026;vec4 p=viewMatrix*vec4(o,1.);float d=-p.z;b=(e>0.?1.:.0)*smoothstep(16.,6.,d)*smoothstep(.8,2.5,d)*step(0.,o.y);gl_Position=projectionMatrix*p;}',fragmentShader:'uniform vec3 c;varying float b;void main(){gl_FragColor=vec4(c,b*.42);}'});
    const o=new THREE.LineSegments(g,m);o.frustumCulled=false;o.raycast=()=>{};o.renderOrder=5;return o;
};
root.ArenaWet=W;
})(typeof window==='undefined'?globalThis:window);
