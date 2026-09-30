import { Curriculum, GameView, Topic, TOPICS } from "./types";
import { STATIONS } from "./stations";
export const DEFAULT_CURRICULUM:Curriculum={subject:"Programação orientada a objetos",topics:Object.fromEntries(STATIONS.map(s=>[s.topic,{name:TOPICS[s.topic],station:s.name,badge:s.badge}])) as Curriculum["topics"]};
export function topicName(game:Pick<GameView,"curriculum">,topic:Topic){return game.curriculum.topics[topic].name;}
export function gameStations(game:Pick<GameView,"curriculum">){return STATIONS.map(s=>({...s,name:game.curriculum.topics[s.topic].station,badge:game.curriculum.topics[s.topic].badge}));}
