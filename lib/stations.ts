import { Topic, ChallengeKind } from "./types";
export const STATIONS: { topic: Topic; name: string; badge: string; color: string; houses: number[] }[] = [
  { topic: "fundamentos", name: "Observatório Cristal", badge: "Cristal dos objetos", color: "#69f5de", houses: [3, 4, 5] },
  { topic: "encapsulamento", name: "Domo da Água", badge: "Gota de proteção", color: "#8ab6ff", houses: [9, 10, 11] },
  { topic: "construtores", name: "Oficina Estelar", badge: "Engrenagem criadora", color: "#ffdb84", houses: [15, 16, 17] },
  { topic: "relacoes", name: "Central de Conexões", badge: "Elos da conexão", color: "#d2a7ff", houses: [21, 22, 23] },
  { topic: "heranca", name: "Antena Evolução", badge: "Estrela da evolução", color: "#ff9ec0", houses: [27, 28, 29] },
];
export const ROUTE_PROFILES = [
  "Cristal: impulsos no início, meteoros no trecho final; cartas de conceitos e ordenação.",
  "Lunar: obstáculos no início, impulsos depois do domo; cartas de associação e conceitos.",
  "Aurora: mais obstáculos no trecho central; cartas de depuração e ordenação.",
];
export const JUNCTIONS = [6, 12, 18, 24];
const EFFECTS: Record<number,number>[] = [
  {1:2,7:3,20:-2,25:-2},
  {2:-2,8:-1,13:3,19:2},
  {1:2,7:-2,14:-2,20:-3,26:3},
];
export function stationAt(position:number) { return STATIONS.find(s=>s.houses.includes(position)); }
export function shortcutRoute(_topic:Topic,route=0) { return route; }
export function spaceEffect(position:number,route=0) { return EFFECTS[route%3][position]; }
export type SpaceKind = "base"|"station"|"powerup"|"powerdown"|"junction"|"mini"|"card";
export function spaceKind(position:number,route=0):SpaceKind {
  if(position===0||position>=30)return "base";
  if(stationAt(position))return "station";
  if(JUNCTIONS.includes(position))return "junction";
  const effect=spaceEffect(position,route);
  if(effect)return effect>0?"powerup":"powerdown";
  return (position+route)%3===0?"mini":"card";
}
export function challengeKinds(route:number,position:number,mini:boolean):ChallengeKind[] {
  if(JUNCTIONS.includes(position))return [["order"],["match"],["debug"]][route%3] as ChallengeKind[];
  if(stationAt(position))return [["quiz","order"],["match","quiz"],["debug","order"]][route%3] as ChallengeKind[];
  return mini ? [["order"],["match"],["debug"]][route%3] as ChallengeKind[] : ["quiz"];
}
