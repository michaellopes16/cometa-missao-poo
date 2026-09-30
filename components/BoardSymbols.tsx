import { Layers, Puzzle, Rocket, Zap, TriangleAlert, GitFork, LucideProps } from "lucide-react";
import { Topic } from "@/lib/types";
import { SpaceKind } from "@/lib/stations";
const indexes:Record<Topic,number>={fundamentos:0,encapsulamento:1,construtores:2,relacoes:3,heranca:4};
export function TopicIcon({topic,size=32,x=0,y=0,width,height,className}:{topic:Topic;size?:number|string;x?:number;y?:number;width?:number|string;height?:number|string;className?:string;color?:string;strokeWidth?:number}) {
 const left=[0,434,869,1303,1738][indexes[topic]],w=[434,435,434,435,434][indexes[topic]];
 return <svg className={className} x={x} y={y} width={width??size} height={height??size} viewBox={`${left} 115 ${w} 505`} aria-hidden="true"><image href="/cometa-badges.png" width="2172" height="724"/></svg>;
}
export function SpaceIcon({kind,...props}:{kind:Exclude<SpaceKind,"station">}&LucideProps) {
 const Icon={card:Layers,mini:Puzzle,powerup:Zap,powerdown:TriangleAlert,junction:GitFork,base:Rocket}[kind];
 return <Icon {...props}/>;
}
