import { MASCOTS } from "@/lib/types";
// Unequal source silhouettes are framed independently, without card backgrounds.
const FRAMES = [[0,375],[375,788],[788,1180],[1180,1568],[1568,1983]];
export default function Pawn({index,className=""}:{index:number;className?:string}) {
  const [left,right]=FRAMES[index];
  return <svg className={`pawn-art ${className}`} viewBox={`${left} 110 ${right-left} 590`} role="img" aria-label={MASCOTS[index]} preserveAspectRatio="xMidYMax meet"><image href="/cometa-pieces.png" width="1983" height="793"/></svg>;
}
