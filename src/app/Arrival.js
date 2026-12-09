// The arrival (the owner's switch `arrival`): how the camera comes to the visitor who walks in. As the game is
// delivered it goes from the view over the mill to the robot's back in two seconds and a half. With the switch on
// it does what the film does when it opens (tools/film3.mjs, the `plunge`: "make an intro more in the same way for
// when one arrives as an ordinary player", the owner, 2026-12-08): the whole oasis in the picture — from high over
// the sea, south of east, where the bay, the valley and the mountains are all in it —, and then down and round,
// by the heart of the valley, onto the robot: it ends where the camera of the walk is, behind it. A key, a click
// or a finger cuts it short: nobody is kept from playing.
//
// The way is worked out picture after picture from where the camera of the walk is at that moment (the visitor
// may turn it meanwhile): how far from what it looks at — the distance shrinks by as much every tenth of a
// second, slower at both ends —, how far round, how high — higher in the middle of the way. It keeps over the
// ground, and over the trees (the first pictures of it went through the crown of a tree by the lane: it is
// lifted over what the forest says its leaves reach, smoothly), until the last of it, where it comes down behind
// the robot — where the camera of the walk has room.
import * as THREE from 'three';

/** Where it begins — the widest view of the film's opening: the lens, and what it looks at. */
export const WIDE = { from: [437, 234, 157], at: [57.6, 8.4, -3.6] };
export const ARRIVAL = {
  seconds: 5.6, // how long it takes — for who comes for the first time
  again: 4.2, // …and for who has been here
  turn: 0.75, // how far round it goes, in turns: the nearest to that which ends behind the robot
  slide: 0.6, // by that much of the way, what it looks at has gone from the heart of the oasis to the robot
  bump: 0.26, // rad: how much higher it looks from in the middle of the way
  over: 26, // m over the ground, at the most, that it keeps (less as it nears the robot: a metre and a half, and a third of how far it is)
  leaves: 12, // m over the leaves, at the most (two metres, and nearly half of how far it is)
  lift: [10, 2.2], // how fast it is lifted over what comes under it, and let down again (1/s)
  join: 0.8, // from that much of the way on, it eases into the camera of the walk
};

const ease = (v) => { v = Math.min(1, Math.max(0, v)); return v * v * (3 - 2 * v); };
const TAU = Math.PI * 2;

export class Arrival {
  /**
   * @param camera the game's own @param floorAt (x, z) → how high the ground, and what stands on it, is there
   * @param leavesAt (x, z) → how high the leaves of the trees reach there (world/vegetation/Forest.js: canopyAt) — none: no trees
   */
  constructor(camera, floorAt, leavesAt = null) {
    this.camera = camera; this.floorAt = floorAt; this.leavesAt = leavesAt;
    this.on = false; this.t = 0; this.T = ARRIVAL.seconds; this.turns = 0; this.raise = 0;
    this.shown = false; this.lastAt = new THREE.Vector3(); this.lastQuat = new THREE.Quaternion(); // (where it last put the camera: who cuts it short eases home from there)
    this._at = new THREE.Vector3(); this._pos = new THREE.Vector3(); this._quat = new THREE.Quaternion(); this._c = new THREE.Vector3(); this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion();
  }
  /** It begins. `seconds`: how long it is to take. */
  begin(seconds = ARRIVAL.seconds) { this.on = true; this.t = 0; this.T = seconds; this.turns = null; this.shown = false; this.raise = 0; }
  /** It is cut short. The camera is the walk's again: who cuts it eases it home from where the way had it (`shown`: it had put it somewhere — `lastAt`, `lastQuat`). */
  end() { this.on = false; }
  /** How far along it is, 0 to 1. */
  get progress() { return this.on ? Math.min(1, this.t / this.T) : 1; }

  /**
   * A picture of it — asked once the camera of the walk has been put where it would be (`focus`: what that one
   * looks at, { x, y, z }): the camera is put on the way instead. → false when it is over: the camera is the walk's.
   */
  update(dt, focus) {
    if (!this.on) return false;
    this.t += dt;
    const A = ARRIVAL, s = Math.min(1, this.t / this.T), cam = this.camera;
    if (s >= 1) { this.on = false; return false; }
    const home = this._pos.copy(cam.position), homeQ = this._quat.copy(cam.quaternion);
    // where the walk's camera is, round the robot: how far, how far round, how high
    const hx = home.x - focus.x, hy = home.y - focus.y, hz = home.z - focus.z, d1 = Math.max(1.5, Math.hypot(hx, hy, hz)), a1 = Math.atan2(hz, hx), up1 = Math.asin(Math.max(-1, Math.min(1, hy / d1)));
    const wx = WIDE.from[0] - WIDE.at[0], wy = WIDE.from[1] - WIDE.at[1], wz = WIDE.from[2] - WIDE.at[2], d0 = Math.hypot(wx, wy, wz), a0 = Math.atan2(wz, wx), up0 = Math.asin(wy / d0);
    // (how far round, in all: the nearest to `turn` turns that ends there — said once, so that it does not jump if the visitor turns the camera)
    if (this.turns === null) this.turns = Math.round((A.turn * TAU - (a1 - a0)) / TAU);
    const a = a0 + (a1 + this.turns * TAU - a0) * ease(s);
    const d = d0 * (d1 / d0) ** ease(s), up = up0 + (up1 - up0) * ease((s - 0.7) / 0.3) + A.bump * Math.sin(Math.PI * s);
    const k = ease(s / A.slide), c = this._c.set(WIDE.at[0] + (focus.x - WIDE.at[0]) * k, WIDE.at[1] + (focus.y - WIDE.at[1]) * k, WIDE.at[2] + (focus.z - WIDE.at[2]) * k);
    const at = this._at.set(c.x + d * Math.cos(up) * Math.cos(a), c.y + d * Math.sin(up), c.z + d * Math.cos(up) * Math.sin(a));
    // (over the ground and over the leaves: lifted by as much as it lacks — quickly, and let down slowly: no jolt where a tree begins)
    const ground = this.floorAt(at.x, at.z), leaves = this.leavesAt ? this.leavesAt(at.x, at.z) : -1e9;
    const lacks = Math.max(0, Math.max(ground + Math.min(A.over, 1.5 + d * 0.33), leaves + Math.min(A.leaves, 2 + d * 0.45)) - at.y);
    this.raise += (lacks - this.raise) * (1 - Math.exp(-dt * (lacks > this.raise ? A.lift[0] : A.lift[1])));
    at.y = Math.max(at.y + this.raise, ground + 1.2);
    this._m.lookAt(at, c, cam.up);
    const j = ease((s - A.join) / (1 - A.join));
    cam.position.copy(at).lerp(home, j);
    cam.quaternion.copy(this._q.setFromRotationMatrix(this._m)).slerp(homeQ, j);
    this.lastAt.copy(cam.position); this.lastQuat.copy(cam.quaternion); this.shown = true;
    return true;
  }
}
