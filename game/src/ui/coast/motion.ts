import type { Vehicle } from './figures';
import joints from './figures/joints.json';

const TAU = 2 * Math.PI;
export const K = Math.SQRT1_2;
export const S = 1.2175;
// Each row holds two groups of eight directions. Idle and throw frames
// precede the character's normal and sleepwalking cycles.
const THROW = 32;
export const RELEASE = THROW + 8 * 8;
export const WALK = joints.still.length;
export const FOOT_COLS = 16;
export const walkFrames = (character: number, sleepwalking = false) =>
  (sleepwalking ? joints.sleep : joints.walk)[character].length;
export const footRows = (character: number) =>
  Math.ceil((WALK + 8 * (walkFrames(character) + walkFrames(character, true))) / FOOT_COLS);
const CRAWLER = 11;

// Use the release frame, even when the last wind-up paint was skipped.
// The rider shoulders and reach correspond to rider_arm in render.py.
export function releasePoint(character: number, vehicle: Vehicle, dir: number, beat = 8) {
  const column = dir & 7;
  if (!vehicle) {
    const i = THROW + beat*8 + column;
    const [,,x,y] = character === CRAWLER ? joints.infant[i].anchor : joints.still[i];
    return {x,y};
  }
  const yaw = (column+.5)*TAU/8, c = Math.cos(yaw), s = Math.sin(yaw);
  const [radius,fore,z] = vehicle===3 ? [7.19,4.7,30.68] : (vehicle===2 || vehicle===4) ? [7.28,1.66,31.33] : [7.23,3.83,34.84];
  const facing = Math.sign(s);
  const x = (c>.7 ? facing : -facing)*radius;
  // The final three wrist poses are fully extended on every vehicle.
  const extension = beat===6 ? 15 : 17;
  const height = beat===6 ? 2 : beat===7 ? 3.1 : 8.6;
  const reach = c>0 && c<.7 ? extension*1.24 : extension;
  const depth = c>.7 ? 9.5 : 4.4;
  return {x:c*x-s*fore+facing*reach, y:-K*(s*x+c*fore-depth+1.12*(z+height))};
}
const wrap = (v: number, n = TAU) => v - Math.floor(v / n) * n;
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (t: number) => t * t * (3 - 2 * t);
const frame = (yaw: number, count: number) => wrap(Math.round(yaw * count / TAU), count);

export type EventPose = 18 | 19 | 20;
export function eventPose(slot: number): EventPose | undefined {
  return slot === 18 || slot === 19 || slot === 20 ? slot : undefined;
}

export interface MotionInput {
  /** Knocked down, recovering or detained. No change to the movement clock. */
  event?: EventPose;
  now: number;
  x: number;
  y: number;
  dir: number;
  rot: number;
  vehicle: Vehicle;
  character: number;
  /** BoardView's phase 1 counter and the current sprite's frames per direction. */
  walk?: { frame: number; frames: number };
  /** Phase 3 uses each player's original demolition tick count. */
  demolition?: { frame: number; frames: number };
  sleepwalking?: boolean;
  /** 0..1 wind-up, 1..1.5 follow-through. */
  toss?: number;
  reduced?: boolean;
  frozen?: boolean;
  pace: number;
}

export interface Pose {
  body: number;
  head: number;
  eventCell?: number;
  yaw: number;
  wheel: number;
  step?: { head: number[]; contacts: number[][] };
  floorToss?: { anchor: number[]; contacts: number[][] };
  ride: number;
  heave: number;
  lean: number;
  roll: number;
  speed: number;
  turn: number;
  braking: number;
  dx: number;
  dy: number;
}

function face(head: number, time: number, character: number, blink: boolean) {
  const closed = blink && (head < 8 || head >= 24) && wrap(time, 3.27 + (character % 4) * .43) < .108;
  return closed ? 40 + (head >= 24 ? head - 32 : head) : head;
}

/** BoardView.tick advances a.anim once per game tick. Interpolating the world
 * position is independent of that counter. Turning swaps the direction column
 * immediately, and stopping returns directly to the same facing's idle pose. */
function onFoot(input: MotionInput): Pose {
  const { now, character, walk } = input;
  const dir = (input.dir + 8 - input.rot) & 7;
  const heading = 4 * dir + 2;
  const rest = input.frozen || input.reduced;
  const toss = !rest && input.toss !== undefined && input.toss >= 0 && input.toss < 1.5
    ? input.toss : undefined;
  const time = now / 1000 + character * .53;
  const pose: Pose = {
    body: heading, head: heading, yaw: heading * TAU / 32,
    wheel: 0, ride: 0, turn: 0, lean: 0, speed: 0, braking: 0,
    dx: 0, dy: 0, heave: 0, roll: 0,
  };
  if (input.event !== undefined) {
    pose.eventCell = (input.event - 18) * 8 + dir;
    const fallen = input.event === 18;
    const low = character === CRAWLER;
    pose.step = {
      head: low ? [0, -9.4, fallen ? 35.6 : 38.7] : fallen ? [0, 4.1, 42] : [0, -.25, 53],
      contacts: low ? joints.infant[dir].contacts
        : fallen ? [[0,0,1],[-9,-16,.85],[9,-16,.85],[-15,4,.65],[15,4,.65]]
          : [[-5.57,1.5,.9],[5.57,-1.5,.9]],
    };
    pose.roll = fallen ? -.16 : 0;
    pose.head = face(heading, fallen ? 0 : time, character, fallen || !rest);
    return pose;
  }
  if (toss !== undefined) {
    pose.body = THROW + Math.round(toss * 8) * 8 + dir;
    if (character === CRAWLER) pose.floorToss = joints.infant[pose.body];
    pose.roll = .014 * Math.sin(time * 2.6) + .056 * Math.sin(Math.PI * toss / 1.5);
  } else if (walk && !input.frozen) {
    const sequence = (input.sleepwalking ? joints.sleep : joints.walk)[character];
    const cycle = walk.frames || sequence.length;
    const tick = Math.min(cycle - 1, Math.max(0, walk.frame));
    const row = Math.floor(tick * sequence.length / cycle);
    pose.step = sequence[row];
    pose.body = WALK + (row + (input.sleepwalking ? walkFrames(character) : 0)) * 8 + dir;
  } else {
    // The infant is on hands and knees at rest, including between squares.
    if (character === CRAWLER) {
      pose.body = WALK + dir;
      pose.step = joints.walk[character][0];
    }
    if (!rest) {
      pose.head = face(heading,time,character,true);
      pose.heave = Math.sin(time * 3.2) * .68;
      pose.roll = .014 * Math.sin(time * 2.6);
    }
  }
  // The front half of the head sheet also has closed-eye views.
  if (input.sleepwalking && (heading < 8 || heading >= 24)) {
    pose.head = 40 + (heading >= 24 ? heading - 32 : heading);
  }
  return pose;
}

/** Only wheels and wakes track travelled distance. Their steering eases
 * between headings while the actor stays on the game's original path. */
export class PawnTrack {
  private position?: MotionInput;
  private yaw = 0;
  private target = 0;
  private from = 0;
  private turnStart = 0;
  private turnMs = 1;
  private contact = -Infinity;
  private travel = 0;
  private velocity = 0;

  sample(input: MotionInput): Pose {
    const { now, x, y, dir, rot, vehicle, character, pace, reduced, frozen } = input;
    if (!vehicle) {
      this.position = undefined;
      return onFoot(input);
    }
    const last = this.position;
    const dt = last ? now - last.now : 0;
    const d = last ? Math.hypot(x - last.x, y - last.y) : 0;
    const target = TAU * ((dir - rot + .5) / 8);
    const reset = !last || dt > 320 || dt < 0 || d > 80 || last.character !== character || last.vehicle !== vehicle;
    this.position = input;
    if (reset) {
      this.travel = 0;
      this.contact = -Infinity;
      this.velocity = 0;
    } else if (d > .001 && dt > 0) {
      this.travel += d * S;
      this.velocity = Math.min(1, d * S / (dt * .22));
      this.contact = now;
    }

    // The throw sheet has exactly eight headings. A lingering turn would
    // project the rider's wrist from a different angle than the vehicle.
    const rest = reduced || frozen;
    const toss = input.toss ?? -1;
    const throwing = !rest && toss >= 0 && toss < 1.5;
    const dig = !rest && vehicle === 4 ? input.demolition : undefined;
    if (reset || last?.rot !== rot || reduced || frozen || throwing || dig) {
      this.from = this.yaw = this.target = target;
    } else if (this.target !== target) {
      this.from = this.yaw;
      const delta = wrap(target - this.yaw + Math.PI) - Math.PI;
      this.target = target;
      this.turnMs = Math.min(210, 57 + Math.abs(delta) * 58) * Math.sqrt(pace);
      this.turnStart = now;
    }
    const diff = wrap(this.target - this.from + Math.PI) - Math.PI;
    const turnTime = clamp((now - this.turnStart) / this.turnMs);
    this.yaw = this.from + diff * (1 - (1-turnTime)**1.65);
    const turn = turnTime === 1 ? 0 : Math.sin(turnTime * Math.PI) * Math.min(1, Math.abs(diff) / 1.35) * Math.sign(diff);
    const stop = Math.max(0, now - this.contact - 25);
    const settle = clamp(stop / (120 * Math.sqrt(pace)));
    const speed = (1 - smooth(settle)) * this.velocity;
    const braking = settle === 1 ? 0 : Math.sin(settle * Math.PI) * this.velocity;
    const compass = frame(this.yaw - TAU / 16, 8);
    const angle = frame(this.yaw, 64);
    const head = frame(this.yaw + turn * .27, 32);
    const time = now / 1000 + character * .53;
    const bob = rest ? 0 : Math.sin(time * 3.2) * .68;
    const lean = rest ? 0 : -turn * speed * (vehicle === 1 ? .137 : .032);
    const wind = throwing ? Math.sin(Math.PI * toss / 1.5) : 0;
    // Carry a little of the incoming velocity through a turn. This cubic
    // starts and ends exactly on the route, with zero residual at the exit.
    const bend = !rest ? speed * this.turnMs * .18 * turnTime * (1-turnTime)**2 : 0;
    const ride = !rest && !throwing ? speed * (.37 * Math.sin(this.travel * .14) + .22 * Math.sin(this.travel * .32))
      + braking * .68 : 0;
    return {
      body: dig ? 168 + Math.round(5 * clamp(dig.frame / Math.max(1, dig.frames - 1))) * 8 + compass
        : throwing ? 64 + Math.round(toss * 8) * 8 + compass : angle,
      head: face(head,time,character,!rest && !throwing),
      yaw: angle * TAU / 64,
      wheel: wrap(this.travel / 8.25), ride, lean, speed, turn, braking,
      dx: bend * (Math.sin(this.from) - Math.sin(this.target)),
      dy: bend * K * (Math.cos(this.from) - Math.cos(this.target)),
      heave: rest ? 0 : bob - .62 * braking + ride * .47,
      roll: rest ? 0 : .014 * Math.sin(time * 2.6) - .047 * turn + .056 * wind,
    };
  }
}
