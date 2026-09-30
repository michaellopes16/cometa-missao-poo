import { STATIONS, spaceKind } from "./stations";
export type Point = { x: number; y: number };
export const WIDTH = 3400, HEIGHT = 2400;
export const COLORS = ["#69f5de", "#c0a0ff", "#ffdb84"];
export const BASE: Point = { x: 1700, y: 2260 };
export const STATION_POINTS: Point[] = [{x:650,y:1600},{x:700,y:850},{x:1700,y:720},{x:2700,y:1060},{x:2600,y:1820}];
// Independent approaches to each facility; no station landing space is shared.
const stationSpaces=COLORS.map((_,route)=>STATION_POINTS.map((p,i)=>{
  const before=i===0?BASE:STATION_POINTS[i-1],after=i===4?BASE:STATION_POINTS[i+1];
  const d=Math.hypot(after.x-before.x,after.y-before.y),dx=(after.x-before.x)/d,dy=(after.y-before.y)/d;
  const offsets=[{x:-180,y:-20},{x:170,y:30},{x:0,y:215}];
  return [-90,0,90].map(n=>({x:p.x+offsets[route].x+dx*n,y:p.y+offsets[route].y+dy*n}));
}));
const corridors:Point[][][] = [
  [[{x:720,y:2190},{x:250,y:1930}],[{x:220,y:1300},{x:240,y:1100},{x:320,y:950}],[{x:850,y:310},{x:1180,y:300},{x:1460,y:350}],[{x:2150,y:380},{x:2650,y:480},{x:3020,y:750}],[{x:3230,y:1370},{x:3140,y:1610},{x:2930,y:1770}]],
  [[{x:1390,y:1990},{x:1100,y:1820}],[{x:1140,y:1530},{x:1320,y:1180},{x:1080,y:1000}],[{x:1190,y:840},{x:1390,y:960},{x:1590,y:930}],[{x:2080,y:940},{x:2350,y:1290},{x:2570,y:1310}],[{x:2880,y:1300},{x:2460,y:1450},{x:2350,y:1620}]],
  [[{x:1770,y:1940},{x:1160,y:2120}],[{x:500,y:1410},{x:520,y:1220},{x:560,y:1140}],[{x:960,y:1160},{x:1120,y:620},{x:1480,y:590}],[{x:1900,y:1260},{x:2200,y:1510},{x:2840,y:1520}],[{x:3020,y:1560},{x:3090,y:1990},{x:2850,y:2090}]],
];
export const SPACES=COLORS.map((_,route)=>{
 const spaces:Point[]=[BASE];
 for(let i=0;i<5;i++)spaces.push(...corridors[route][i],...stationSpaces[route][i]);
 spaces.push(BASE);return spaces;
});
// Smooth terrain paths retain the independent route geometry.
export const PATHS = SPACES.map(spaces => spaces.flatMap((a,i) => {
  if(i===30)return [a];
  const b=spaces[i+1], prev=spaces[Math.max(0,i-1)],next=spaces[Math.min(30,i+2)];
  return Array.from({length:16},(_,n)=>{
    const t=n/16,t2=t*t,t3=t2*t;
    const v=(k:"x"|"y")=>.5*(2*a[k]+(-prev[k]+b[k])*t+(2*prev[k]-5*a[k]+4*b[k]-next[k])*t2+(-prev[k]+3*a[k]-3*b[k]+next[k])*t3);
    return {x:v("x"),y:v("y")};
  });
}));
export function location(route:number,position:number) { return SPACES[route][Math.max(0,Math.min(30,position))]; }
export const kind = spaceKind;
export function travelPoint(route:number,position:number) {
  const index=Math.max(0,Math.min(480,position*16)),a=Math.floor(index),b=Math.min(480,a+1),t=index-a;
  const p=PATHS[route][a],q=PATHS[route][b];
  return {x:p.x+(q.x-p.x)*t,y:p.y+(q.y-p.y)*t};
}
export const PATH_STRINGS = PATHS.map(path=>path.map(p=>`${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" "));
export const STATION_SPACES = COLORS.flatMap((_,route)=>STATIONS.flatMap(s => s.houses.map(position => ({position,route,station:s,point:SPACES[route][position]}))));
