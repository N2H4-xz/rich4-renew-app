import { describe, expect, it } from 'vitest';
import { PawnTrack, eventPose, S, RELEASE, WALK, footRows, releasePoint, walkFrames, FOOT_COLS, type MotionInput } from './motion';
import { CHARACTERS } from '../../core/characters';
import { Construction } from './construction';
import { arrivalPose } from './arrival';
import joints from './figures/joints.json';

const start: MotionInput = { x:0, y:0, character:9, dir:0, rot:0, vehicle:0, pace:1, now:0 };

describe('motion in the ground plane', () => {
  it('samples the shared loader bucket on the actual five or six demolition ticks', () => {
    for (const frames of [5,6]) for(let dir=0;dir<8;dir++) for(let rot=0;rot<8;rot++){
      const track = new PawnTrack(), facing = (dir-rot)&7;
      const base = {...start, vehicle:4 as const, dir, rot};
      const cells = Array.from({length:frames}, (_,frame) =>
        track.sample({...base,now:frame*60,demolition:{frame,frames}}).body);
      expect(cells[0]).toBe(168+facing);
      expect(cells[frames-1]).toBe(208+facing);
      expect(cells.every((cell,i) => (cell&7)===facing && (i===0 || cell>cells[i-1]))).toBe(true);
      expect(track.sample({...base,now:frames*60}).body).toBeLessThan(64);
    }
  });
  it('keeps the same wheel, shoulder, and throw projection as the roadster', () => {
    for(let dir=0;dir<8;dir++) for(const beat of [6,7,8]) {
      expect(releasePoint(11,4,dir,beat)).toEqual(releasePoint(11,2,dir,beat));
    }
  });
  it('uses the same rig in all eight views of every injury, hospital and detention still', () => {
    for (let character=0; character<12; character++) {
      const pawn = new PawnTrack();
      for (let dir=0;dir<8;dir++) {
        for (const slot of [18,19,20]) {
          const pose = pawn.sample({...start, character, dir, rot:3, event:eventPose(slot)});
          expect(pose.eventCell).toBe(8*(slot-18)+((dir-3)&7));
          expect(pose.step!.head.every(Number.isFinite)).toBe(true);
          if (character === 11) {
            expect(pose.step!.head[2]).toBeLessThan(40);
            expect(pose.step!.contacts).toHaveLength(4);
          }
        }
        expect(pawn.sample({...start,character,dir}).eventCell).toBeUndefined();
      }
    }
    expect([0,1,2,12,16,17,21].every(slot => !eventPose(slot))).toBe(true);
  });
  it('steps exactly once per game tick for each character and all eight views', () => {
    const counts = [9,9,5,9,9,5,9,10,4,10,9,10];
    expect(joints.walk.map(poses => poses.length)).toEqual(counts);
    for (const [character,frames] of counts.entries()) {
      const track = new PawnTrack();
      expect(walkFrames(character)).toBe(frames);
      for (let dir=0;dir<8;dir++) for (let frame=0;frame<frames;frame++) {
        const input = {...start,character,rot:3,dir,walk:{frame,frames},now:frame*60};
        const facing = (dir + 8 - 3) & 7;
        const a = track.sample(input);
        // A second paint between ticks, even on a diagonal and as the actor
        // crosses a square, must never advance the gait.
        const b = track.sample({...input,now:input.now+51,x:6.1,y:4.5});
        expect(a).toEqual(b);
        expect(a.step).toBe(joints.walk[character][frame]);
        expect(a.body).toBe(WALK + frame*8 + facing);
        expect(a.body).toBeLessThan(footRows(character)*FOOT_COLS);
        expect(a.head).toBe(facing*4 + 2);
        expect(a.roll + a.heave + a.lean + a.turn).toBe(0);
      }
    }
  });

  it('turns on the same beat, stops immediately, and never walks from position changes alone', () => {
    const track = new PawnTrack();
    const mid = {...start, walk:{frame:3,frames:10}};
    expect(track.sample(mid).body).toBe(WALK + 24);
    const turned = track.sample({...mid, dir:6, now:1});
    expect(turned.body).toBe(WALK + 24 + 6);
    expect(turned.head).toBe(26);
    const stopped = track.sample({...start, dir:6, x:4, now:2});
    expect(stopped.step).toBeUndefined();
    expect(stopped.body).toBe(26);
    expect(stopped.speed + stopped.braking).toBe(0);
    expect(track.sample({...start, y:400, now:230}).step).toBeUndefined();
  });

  it('keeps crawling and resting on hands and knees exclusive to 金貝貝', () => {
    const track = new PawnTrack();
    for (const {id:character,name} of CHARACTERS) {
      const baby = name === '金貝貝';
      const frames = walkFrames(character);
      for (let dir=0;dir<8;dir++) {
        const input = {...start,character,dir};
        for(let frame=0;frame<frames;frame++) {
          const pose = track.sample({...input,walk:{frame,frames}});
          expect(pose.step?.contacts.length).toBe(baby ? 4 : 2);
          if (baby) expect(pose.step!.head[2]).toBeLessThan(41);
        }
        const idle = track.sample(input);
        expect(idle.step).toBe(baby ? joints.walk[character][0] : undefined);
        expect(idle.body).toBe(baby ? WALK+dir : dir*4+2);
        expect(track.sample({...input,vehicle:1}).step).toBeUndefined();
        expect(track.sample({...input,toss:1}).body).toBe(RELEASE+dir);
      }
    }
  });

  it('throws from the crawling pose and returns to the same palm and knee contacts', () => {
    const track = new PawnTrack();
    const rest = joints.walk[11][0];
    expect(joints.infant).toHaveLength(WALK);
    for (let dir=0;dir<8;dir++) {
      const input = {...start,character:11,dir};
      const first = track.sample({...input,toss:0}).floorToss!;
      expect(first.contacts).toEqual(rest.contacts);
      const fixed = first.contacts.filter((_,j) => joints.infant[RELEASE+dir].contacts[j][2] >= .8);
      expect(fixed).toHaveLength(3);
      for (let beat=0;beat<=12;beat++) {
        const pose = track.sample({...input,toss:Math.min(beat/8,1.499)});
        expect(pose.body).toBe(RELEASE + (beat-8)*8 + dir);
        const {contacts,anchor} = pose.floorToss!;
        expect(contacts).toEqual(expect.arrayContaining(fixed));
        expect(Math.abs(anchor[1]-first.anchor[1])).toBeLessThan(3);
        if (beat === 12) {
          expect(contacts).toEqual(first.contacts);
          // Projected wrist coordinates are rounded to thousandths at export.
          anchor.forEach((v,i) => expect(v).toBeCloseTo(first.anchor[i],2));
        }
      }
      expect(track.sample({...input,toss:1.5}).step).toBe(rest);
    }
  });

  it('keeps the hand on the facing side through camera rotations and vehicle turns', () => {
    for (const vehicle of [0,1,2,3,4] as const) for (const character of [0,11]) {
      const track = new PawnTrack();
      for (let rot=0;rot<8;rot++) for (let dir=0;dir<8;dir++) {
        const input = {...start,character,vehicle,dir,rot};
        const facing = (dir-rot+8)&7;
        track.sample({...input,dir:(dir+1)&7,now:0});
        track.sample({...input,now:10,x:2});
        const pose = track.sample({...input,now:30,x:2,toss:1});
        expect(pose.body).toBe((vehicle ? 128 : RELEASE)+facing);
        expect(pose.turn).toBe(0);
        expect(pose.ride).toBe(0);
        for (const beat of [6,7,8]) {
          const hand = releasePoint(character,vehicle,facing,beat);
          expect(hand.x * (facing<4 ? 1 : -1)).toBeGreaterThan(0);
          expect(Number.isFinite(hand.y)).toBe(true);
        }
      }
    }
  });

  it('uses a separate upright cycle for slot 17, even for the crawler and jumpers', () => {
    const track = new PawnTrack();
    const counts = [9,9,9,9,9,5,9,10,10,5,9,10];
    for (const [character, frames] of counts.entries()) {
      expect(walkFrames(character,true)).toBe(frames);
      for (let dir=0;dir<8;dir++) for (let frame=0;frame<frames;frame++) {
        const pose = track.sample({...start,character,dir,walk:{frame,frames},sleepwalking:true});
        expect(pose.body).toBe(WALK + (walkFrames(character)+frame)*8 + dir);
        expect(pose.body).toBeLessThan(footRows(character)*FOOT_COLS);
        expect(pose.step).toBe(joints.sleep[character][frame]);
        expect(pose.step!.contacts.length).toBe(2);
        expect(pose.step!.head[2]).toBeGreaterThan(48);
        if (dir < 2 || dir > 5) expect(pose.head).toBeGreaterThanOrEqual(32);
      }
    }
  });

  it('maps custom cycle lengths and yields to the throwing hand', () => {
    const track = new PawnTrack();
    const walk = {frame:4,frames:5};
    expect(track.sample({...start,walk}).body).toBe(WALK + 8*8);
    const toss = track.sample({...start,walk,toss:1,dir:7});
    expect(toss.step).toBeUndefined();
    expect(toss.body).toBe(RELEASE + 7);
    expect(track.sample({...start,walk,frozen:true}).step).toBeUndefined();
  });

  it('keeps each new head anchor and each foot or hand contact inside the rig', () => {
    for (const [character,cycle] of joints.walk.entries()) for (const step of cycle) {
      expect(step.head.length).toBe(3);
      expect(step.head.every(Number.isFinite)).toBe(true);
      expect(step.head[2]).toBeGreaterThan(36);
      expect(step.contacts.length).toBe(character===11 ? 4 : 2);
      for (const [x,y,strength] of step.contacts) {
        expect(Math.hypot(x,y)).toBeLessThan(24);
        expect(strength).toBeGreaterThanOrEqual(0);
        expect(strength).toBeLessThanOrEqual(1);
      }
    }
  });

  it('steers through the short arc across zero while wheel angle follows radius', () => {
    const car = new PawnTrack(), base: MotionInput = { ...start, dir:7, vehicle:2 };
    car.sample(base);
    const step = { ...base, dir:0, x:6, now:20 };
    car.sample(step);
    const mid = car.sample({ ...step, y:5, now:64 });
    expect(mid.wheel).toBeCloseTo(11*S/8.25);
    expect(mid.turn).toBeGreaterThan(0);
    expect(Math.cos(mid.yaw)).toBeGreaterThan(.92);
    expect(mid.dx).not.toBe(0);
    const after = car.sample({ ...step, y:5, now:300 });
    expect(after.body).toBe(4);
    expect(after.wheel).toBeCloseTo(mid.wheel);
    expect(after.speed + after.braking + Math.abs(after.dx) + Math.abs(after.dy)).toBe(0);
    expect(car.sample({ ...step, y:5, rot:1, now:316 }).body).toBe(60);
  });

  it('keeps every walk, blink and throw within its corresponding atlas', () => {
    expect(joints.still).toHaveLength(136);
    for (const joint of joints.still) {
      expect(joint.length).toBe(4);
      expect(joint.every(Number.isFinite)).toBe(true);
      expect(joint[1]).toBeLessThan(-32);
    }
    for (const vehicle of [0,1,2,3,4] as const) for(let dir=0;dir<8;dir++) {
      const track = new PawnTrack();
      const input = { ...start, vehicle, dir };
      const head = track.sample(input).head;
      expect(head).toBeGreaterThanOrEqual(0);
      expect(head).toBeLessThan(48);
      for (let i=0;i<25;i++) {
        const pose = track.sample({ ...input, now:20*i+16, toss:i/16 });
        expect(pose.head).toBeLessThan(48);
        expect(pose.body).toBeLessThan(vehicle ? 168 : joints.still.length);
        if (i===16) expect(pose.body).toBe((vehicle ? 128 : RELEASE) + dir);
      }
    }
  });

  it('disables rocking, anticipation and secondary motion when motion is reduced', () => {
    const pose = new PawnTrack().sample({ ...start, reduced:true, toss:.85, now:900 });
    expect(pose.body).toBe(2);
    expect(pose.heave).toBe(0);
    expect(pose.roll).toBe(0);
    expect(pose.lean).toBe(0);
  });
});

describe('opening parachute', () => {
  it('descends to the stop and settles with the canopy furled for either sway direction', () => {
    for (const side of [-1,1]) {
      let last = Infinity;
      for (let i=0;i<=72;i++) {
        const p = arrivalPose(i/100,180,side);
        expect(p.lift).toBeLessThanOrEqual(last);
        expect(p.lift).toBeGreaterThanOrEqual(0);
        expect(p.span).toBeGreaterThan(0);
        last = p.lift;
      }
      expect(arrivalPose(.72,180,side).lift).toBe(0);
      expect(arrivalPose(.8,180,side).lift).toBeGreaterThan(0);
      const landed = arrivalPose(1,180,side);
      expect(landed.fold).toBe(1);
      expect(landed.contact).toBe(1);
      expect(Math.abs(landed.tilt)+Math.abs(landed.drift)+landed.lift).toBe(0);
    }
  });
});

describe('construction only observes visible state', () => {
  it('never replays a save, transfer or downgrade, and separates plots by id', () => {
    const c = new Construction();
    const vacant = Object.freeze({owner:0,level:0});
    const owned = Object.freeze({owner:2,level:0});
    const first = Object.freeze({owner:2,level:1});
    const large = Object.freeze({owner:2,level:1,type:1});
    c.update(1, undefined, first, 0, 1, false);
    expect(c.progress(1,1)).toBe(1);
    c.update(1,vacant,owned,100,1,false);
    c.update(4001,vacant,large,100,1,false);
    expect(c.progress(1,340)).toBeCloseTo(.5);
    expect(c.progress(4001,675)).toBeCloseTo(.5);
    c.update(1,owned,first,705,.5,false);
    c.update(1,first,first,800,.5,false);
    expect(c.progress(1,992.5)).toBeCloseTo(.5);
    c.update(1,first,{...first,owner:1},995,1,false);
    expect(c.progress(1,995)).toBe(1);
    c.update(4001,large,owned,1000,1,false);
    expect(c.progress(4001,1000)).toBe(1);
    c.update(1,owned,first,1000,1,true);
    expect(c.progress(1,1000)).toBe(1);
  });
});
