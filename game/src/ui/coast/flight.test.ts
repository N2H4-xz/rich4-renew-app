import { describe, expect, it } from 'vitest';
import { flight, layout, liftAt, trajectory } from './flight';

describe('thrown dice', () => {
  it('releases the centre die from the projected glove, even in close-up', () => {
    for (const zoom of [.65,1.5,3.1]) for (const count of [1,3,5]) {
      const l=layout(count,{x:640,y:360},{x:23,y:-28},1280,720,zoom,1);
      const i=(count-1)/2;
      const p=trajectory(l,i,0,5,flight(i,1));
      expect(p.x).toBeCloseTo(640+23*zoom);
      expect(p.y).toBeCloseTo(360-28*zoom);
      expect(p.growth).toBeLessThan(.25);
    }
  });

  it('keeps the front-facing driver’s eyes clear during the close part of a throw', () => {
    let worst = Infinity;
    // Projected release and eye positions of the car, scooter and launch.
    for (const hand of [{x:-24.33,y:-27.63},{x:-25.16,y:-31.83},{x:15.43,y:-21.99}]) {
      for (const z of [.85,1.7,3.3]) for (let n=1;n<=5;n++) for (const serial of [1,5,14,22]) {
        const l = layout(n,{x:640,y:360},hand,1280,720,z,serial);
        for (let i=0;i<n;i++) for (let k=0;k<=32;k++) {
          const p = trajectory(l,i,k/60,(serial+i)%6+1,flight(i,serial));
          const {n:normal,u,v} = p.faces[0];
          const rx = (.112+.388*(Math.abs(normal[0])+Math.abs(u[0])+Math.abs(v[0])))*l.size*p.growth;
          worst = Math.min(worst,Math.max(Math.abs(p.x-640)-rx-9*z,p.y-p.radius-(360-37*z)));
        }
      }
    }
    expect(worst).toBeGreaterThan(0);
  });

  it('lands at three successive contacts and rests on the chosen face', () => {
    const l = layout(5,{x:380,y:242},undefined,760,484,1.2,4);
    const contacts = new Set<number>();
    for (let i=0;i<5;i++) {
      const f=flight(i,4);
      contacts.add(f.first);
      expect(f.first).toBeLessThan(f.second);
      expect(f.second).toBeLessThan(f.end);
      for (const t of [f.first,f.second,f.end,1]) {
        const p = trajectory(l,i,t,i+1,f);
        expect(liftAt(t,f)).toBe(0);
        expect(p.y + p.radius).toBeCloseTo(p.floorY);
        if (t >= f.end) expect(p.faces[p.faces.length-1].value).toBe(i+1);
      }
    }
    expect(contacts.size).toBe(5);
  });

  it('keeps the whole bevel inside the viewport and separates every pair even at an edge', () => {
    let edge=Infinity, gap=Infinity, below=0;
    for (const [w,h] of [[240,240],[480,215],[980,645],[1920,1080]]) {
      for (const [x,y] of [[w/2,h/2],[3,4],[w-2,h-1]]) {
        for(let count=1;count<=5;count++) for(const serial of [1,4,7]) {
          const l=layout(count,{x,y},{x:-16,y:-23},w,h,h/430,serial);
          for(let step=0;step<=60;step++){
            let right=-Infinity;
            for (let i=0;i<count;i++) {
              const p=trajectory(l,i,step/60,(i+serial)%6+1,flight(i,serial));
              const {n,u,v}=p.faces[0];
              const radius=(.112+.388*(Math.abs(n[0])+Math.abs(u[0])+Math.abs(v[0])))*l.size*p.growth;
              edge=Math.min(edge,p.x-radius,w-p.x-radius,p.y-p.radius,h-p.y-p.radius);
              gap=Math.min(gap,p.x-radius-right);
              below=Math.max(below,p.y+p.radius-p.floorY);
              right=p.x+radius;
            }
          }
        }
      }
    }
    expect(edge).toBeGreaterThan(0);
    expect(gap).toBeGreaterThan(0);
    expect(below).toBeLessThan(1e-6);
  });
});
