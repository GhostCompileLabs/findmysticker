export type Point = [number, number];
export type Rect = {x:number;z:number;w:number;d:number;loss:number};
export const START:Point=[4,3.2];
export const HALLWAY:Point=[4,12];
export const obstacles:Rect[]=[
 {x:-2.9,z:-2.75,w:3.8,d:1.65,loss:13}, // sofa
 {x:0,z:-.45,w:2.15,d:1.25,loss:7}, // coffee table
 {x:3.2,z:-2.8,w:2.15,d:1.35,loss:9}, // console
 {x:-3.55,z:1.5,w:1.35,d:1.7,loss:11}, // reading chair
];
export const spots = [
 {name:'Sofa cushions',position:[-2.9,-2.75] as Point,approach:[-2.9,-1.5] as Point,height: .85, clue:'Check near the sofa.'},
 {name:'Coffee table',position:[0,-.45] as Point,approach:[0,.65] as Point,height:.78,clue:'Check around the coffee table.'},
 {name:'Media console',position:[3.2,-2.8] as Point,approach:[3.2,-1.7] as Point,height:.95,clue:'Check near the media console.'},
 {name:'Reading chair',position:[-3.55,1.5] as Point,approach:[-2.45,1.5] as Point,height:.85,clue:'Check the reading chair.'},
];
export const distance=(a:Point,b:Point)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
export function inside(p:Point,r:Rect,margin=0){return Math.abs(p[0]-r.x)<r.w/2+margin&&Math.abs(p[1]-r.z)<r.d/2+margin}
export function canWalk(p:Point){return Math.abs(p[0])<=4.8&&Math.abs(p[1])<=3.8&&!obstacles.some(r=>inside(p,r,.14))}
export function movePlayer(p:Point,dx:number,dz:number):Point{
 const x:Point=[Math.max(-4.8,Math.min(4.8,p[0]+dx)),p[1]];const z:Point=[canWalk(x)?x[0]:p[0],Math.max(-3.8,Math.min(3.8,p[1]+dz))];
 return canWalk(z)?z:canWalk(x)?x:p;
}
export function reading(p:Point,target:Point,battery:number){
 const meters=distance(p,target);let loss=p[1]>4?28:0;
 for(const r of obstacles){for(let i=1;i<=30;i++){const t=i/30;if(inside([p[0]+(target[0]-p[0])*t,p[1]+(target[1]-p[1])*t],r)){loss+=r.loss;break}}}
 // Conceptual indoor path-loss model, intentionally not a physical BLE ranging claim.
 const rssi=Math.round(-40-22*Math.log10(Math.max(.5,meters))-loss);
 const connected=battery>0&&rssi>=-82;
 return {meters,loss,rssi,connected,bars:connected?Math.max(1,Math.min(5,Math.round((rssi+87)/9))):0};
}
export const canRecover=(p:Point,spot:number)=>distance(p,spots[spot].position)<=1.8;
export function chooseSpot(previous=-1,random=Math.random){const choices=spots.map((_,i)=>i).filter(i=>i!==previous);return choices[Math.min(choices.length-1,Math.floor(random()*choices.length))]}
export function route(from:Point,to:Point):Point[]{
 // Half-meter grid path around furniture. Nearest legal grid cell to either end.
 const cells:Point[]=[];for(let x=-4.5;x<=4.5;x+=.5)for(let z=-3.5;z<=3.5;z+=.5)if(canWalk([x,z]))cells.push([x,z]);
 const nearest=(p:Point)=>cells.reduce((a,b)=>distance(a,p)<distance(b,p)?a:b);
 const start=nearest(from),end=nearest(to),key=(p:Point)=>p.join(','),queue=[start],parents=new Map<string,Point|null>([[key(start),null]]);
 while(queue.length){const p=queue.shift()!;if(key(p)===key(end)){const path:Point[]=[];let c:Point|null=p;while(c){path.unshift(c);c=parents.get(key(c))??null}return path}
 for(const q of cells){if(distance(p,q)===.5&&!parents.has(key(q))){parents.set(key(q),p);queue.push(q)}}}return [];
}
