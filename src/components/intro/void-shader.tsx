"use client";

import { useEffect, useRef } from "react";
import type { MotionValue } from "framer-motion";

const vertex = `
attribute vec2 position;
void main() { gl_Position = vec4(position, 0., 1.); }
`;

const fragment = `
precision mediump float;
uniform vec2 resolution;
uniform float progress;
float hash(vec2 p) { return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float noise(vec2 p) {
  vec2 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
void main() {
  vec2 p=(gl_FragCoord.xy-.5*resolution)/resolution.y;
  float radius=length(p);
  float activation=smoothstep(.51,.78,progress);
  float exit=smoothstep(.83,.99,progress);
  float angle=atan(p.y,p.x+0.0001);
  float ring=.17+activation*.48;
  float lens=exp(-abs(radius-ring)*25.);
  vec2 warped=p+normalize(p+vec2(.0001))*lens*activation*.11;
  float fog=noise(warped*5.+vec2(progress*.3,0.))*.65+noise(warped*12.)*.35;
  float rays=pow(max(0.,sin(angle*21.+fog*8.)),9.)*exp(-abs(radius-ring)*5.);
  float halo=exp(-abs(radius-ring)*9.)*.27;
  vec3 blue=vec3(.10,.24,.48);
  vec3 light=vec3(.43,.64,1.);
  vec3 col=blue*(fog*.12+halo)+light*(lens*.12+rays*.065)*activation;
  col*=smoothstep(.04,.20,radius)*(1.-smoothstep(.48,1.02,radius));
  col*=smoothstep(.07,.32,progress)*(1.-exit*.95);
  gl_FragColor=vec4(col,1.);
}
`;

export default function VoidShader({ progress }: { progress: MotionValue<number> }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", { alpha: false, antialias: false, powerPreference: "low-power" });
    if (!gl) return;
    function compile(type: number, source: string) {
      const shader = gl!.createShader(type);
      if (!shader) return null;
      gl!.shaderSource(shader, source); gl!.compileShader(shader);
      if (!gl!.getShaderParameter(shader, gl!.COMPILE_STATUS)) { gl!.deleteShader(shader); return null; }
      return shader;
    }
    const vs = compile(gl.VERTEX_SHADER, vertex);
    const fs = compile(gl.FRAGMENT_SHADER, fragment);
    const program = gl.createProgram();
    const buffer = gl.createBuffer();
    if (!vs || !fs || !program || !buffer) {
      if (vs) gl.deleteShader(vs); if (fs) gl.deleteShader(fs);
      if (program) gl.deleteProgram(program); if (buffer) gl.deleteBuffer(buffer);
      return;
    }
    gl.attachShader(program,vs); gl.attachShader(program,fs); gl.linkProgram(program);
    const dispose = () => { gl.deleteBuffer(buffer); gl.deleteProgram(program); gl.deleteShader(vs); gl.deleteShader(fs); };
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) { dispose(); return; }
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    const position=gl.getAttribLocation(program,"position");
    if (position < 0) { dispose(); return; }
    gl.enableVertexAttribArray(position); gl.vertexAttribPointer(position,2,gl.FLOAT,false,0,0);
    const resolution=gl.getUniformLocation(program,"resolution"), value=gl.getUniformLocation(program,"progress");
    let frame=0, lost=false;
    const draw=() => {
      if (lost) return;
      gl.uniform2f(resolution,canvas.width,canvas.height);
      gl.uniform1f(value,Math.max(0,Math.min(1,progress.get())));
      gl.drawArrays(gl.TRIANGLES,0,3);
      canvas.style.opacity="1";
    };
    const queue=() => { cancelAnimationFrame(frame); frame=requestAnimationFrame(draw); };
    const resize=() => {
      const rect=canvas.getBoundingClientRect();
      const scale=Math.min(0.85,1200/Math.max(1,rect.width,rect.height));
      canvas.width=Math.max(1,Math.round(rect.width*scale)); canvas.height=Math.max(1,Math.round(rect.height*scale));
      gl.viewport(0,0,canvas.width,canvas.height); queue();
    };
    const onLost=(event: Event) => { event.preventDefault(); lost=true; canvas.style.opacity="0"; };
    canvas.addEventListener("webglcontextlost",onLost);
    const observer=new ResizeObserver(resize);
    observer.observe(canvas);
    const stop=progress.on("change",queue);
    resize();
    return () => {
      stop(); observer.disconnect(); cancelAnimationFrame(frame);
      canvas.removeEventListener("webglcontextlost",onLost); dispose();
    };
  },[progress]);
  return <canvas ref={ref} aria-hidden="true" style={{opacity:0}} />;
}
