import * as THREE from 'three';
import { MapControls } from 'three/examples/jsm/controls/MapControls.js';
import type { Colony } from '../sim/colony';
import { BISCUIT_CHUNKS, type Beat, type Weather } from '../sim/story';
import { State } from '../sim/world';
import { stage } from '../news';
import type { Bug } from '../sim/bugs';
import { Battle, placeRival } from './battle';
import { Beasts } from './beasts';
import { resetMist, updateMist } from './mist';
import { Depot } from './depot';
import { heaps } from './heaps';
import { Stores } from './stores';
import { Unrest } from './trouble';
import { Office } from './office';
import { AntBatch, Ants, bodySize, Chunks, dress, Eggs } from './ants';
import { NestView } from './nest';
import { Biscuit, buildScenery, FoodPiles, Rain } from './scenery';
import { Shoes } from './kitchen';
import { Cars } from './street';
import { Skyline } from './city';
import { Nursery } from './nursery';
import { Atlas } from './country';
import { Globe, paintMap } from './earth';
import { Floor } from './campus';
import { Treats } from './treats';
import { Lunar, RAIL } from './moon';
import { Cosmos, homeward, LOOK, post, retreat } from './space';
import type { Meeting } from '../sim/campus';
import { CITY } from '../sim/config';
import type { Address } from '../sim/city';
import { Creek } from './creek';
import { groundHeight, lay, Terrain } from './terrain';

const SKY = '#bfe3ee';

interface Mood {
  sky: string;
  sun: string;
  sunPower: number;
  fill: number;
  ground: string;
  cover: number;
}
/** Lamplight and warm walls. */
const INDOORS: Mood = { sky: '#f1dfbd', sun: '#ffe9c4', sunPower: 2.2, fill: 2.0, ground: '#ffffff', cover: 0 };
/** One bulb, and the light from the door. */
const DIM: Mood = { sky: '#8a6a48', sun: '#ffd79a', sunPower: 2.5, fill: 1.5, ground: '#ffffff', cover: 0 };
/** No air, so no glow: hard sun, black everything else. */
const AIRLESS: Mood = { sky: '#040509', sun: '#fff4dc', sunPower: 3.5, fill: 1.15, ground: '#ffffff', cover: 0 };
/** The same, with more to look at. */
const STARRY: Mood = { sky: '#05060f', sun: '#fff0d6', sunPower: 3.2, fill: 1.7, ground: '#ffffff', cover: 0 };
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const MOODS: Record<Weather, Mood> = {
  clear: { sky: SKY, sun: '#fff0d0', sunPower: 2.5, fill: 1.9, ground: '#ffffff', cover: 0 },
  cold: { sky: '#dfe9f2', sun: '#dbe8ff', sunPower: 1.9, fill: 2.2, ground: '#e4eef6', cover: 0.5 },
  heat: { sky: '#ffdf9e', sun: '#ffd27a', sunPower: 3.6, fill: 1.8, ground: '#f0b45e', cover: 0.35 },
  rain: { sky: '#8fa3ad', sun: '#c5d3da', sunPower: 1.0, fill: 1.8, ground: '#5d3d25', cover: 0.55 },
  flood: { sky: '#9db0b8', sun: '#d3dde0', sunPower: 1.3, fill: 1.8, ground: '#5d3d25', cover: 0.45 },
};

export class View {
  readonly renderer: THREE.WebGLRenderer;
  readonly camera = new THREE.PerspectiveCamera(48, 1, 0.5, 1800);
  readonly controls: MapControls;
  private readonly scene = new THREE.Scene();
  private readonly ants = new Ants();
  private readonly chunks = new Chunks();
  private readonly brood = new Eggs(80);
  private readonly nursery = new Nursery();
  private readonly nest: NestView;
  private readonly guest = new AntBatch(1);
  private readonly biscuit = new Biscuit();
  private readonly rain = new Rain();
  private readonly battle = new Battle();
  private readonly depot = new Depot();
  private readonly stores = new Stores();
  private readonly unrest = new Unrest();
  private readonly beasts = new Beasts();
  private readonly shoes = new Shoes();
  private readonly paws = new Shoes(true);
  private readonly cars = new Cars();
  private readonly skyline = new Skyline();
  private readonly atlas = new Atlas();
  private readonly globe = new Globe();
  private readonly floor = new Floor();
  private readonly lunar = new Lunar();
  private readonly cosmos = new Cosmos();
  /** Looking back at all of it: seconds in, or undefined. And where the camera was. */
  private look?: { t: number; at: THREE.Vector3; to: THREE.Vector3 };
  private airless = false;
  private readonly suited = new AntBatch(1, true, undefined, true);
  private starry = false;
  private indoors = false;
  private dim = false;
  private office!: Office;
  /** Bugs on screen, with where their name tags go in pixels. */
  readonly tags: { bug: Bug; x: number; y: number }[] = [];
  /** The same for addresses in the City. */
  readonly places: { a: Address; x: number; y: number }[] = [];
  /** And for every meeting. */
  readonly tables: { m: Meeting; x: number; y: number }[] = [];
  private readonly sun = new THREE.DirectionalLight('#fff0d0', 2.5);
  private readonly sky = new THREE.HemisphereLight('#eaf6ff', '#a87f52', 1.9);
  /** Whether the camera is walking in with a visitor. */
  followGuest = false;
  /** Trouble on the move, kept in the middle of the picture until the player drags it away. */
  private mark?: { x: number; y: number };
  private readonly marked = new THREE.Vector3();
  private guestWas?: THREE.Vector3;
  /** Where the visitor's name tag goes, in pixels, if they are on screen. */
  guestAt?: { name: string; x: number; y: number };
  private moundLevel = -1;
  /** Pixels on the left hidden by a panel. Inside the nest, the view slides over to centre on what is left. */
  inset = 0;
  private shift = 0;
  private lastShift = -1;
  /** The latest visitor. They wait by the mound for an answer, then go in. */
  private host?: { beat: Beat; angle: number; far: number };
  /** True while looking inside the nest. */
  inside = false;
  private terrain!: Terrain;
  private food!: FoodPiles;
  private site?: THREE.Group;
  private trailClock = 0;
  private scentOn = true;
  /** Index of the ant the camera is shadowing, or -1. */
  follow = -1;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.shadowMap.enabled = true;
    // Only rocks and food cast real shadows, so the map is redrawn just when food changes.
    this.renderer.shadowMap.autoUpdate = false;
    this.scene.background = new THREE.Color(SKY);
    this.scene.fog = new THREE.Fog(SKY, 230, 1150);
    const { sun } = this;
    sun.position.set(-90, 130, 60);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0008;
    sun.shadow.normalBias = 0.4;
    const sc = sun.shadow.camera;
    sc.left = sc.bottom = -125;
    sc.right = sc.top = 125;
    sc.far = 420;
    this.scene.add(sun, this.sky, this.guest.group, this.biscuit.group, this.rain.lines, this.battle.group, this.depot.group, this.stores.group, this.unrest.group, this.beasts.group, this.shoes.group, this.paws.group, this.cars.group, this.skyline.group, this.atlas.group, this.globe.group, this.floor.group, this.treats.group, this.lunar.group, this.cosmos.group, this.suited.group, this.sun.target, this.ants.group, this.chunks.mesh, this.chunks.bosses, this.brood.mesh, this.nursery.group);
    this.nest = new NestView(canvas);

    this.controls = new MapControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.12;
    this.controls.minDistance = 7;
    this.controls.maxDistance = 330;
    this.controls.maxPolarAngle = 1.36;
    this.controls.zoomToCursor = true;
    // Seen enough? Any tap goes home.
    canvas.addEventListener('pointerdown', () => {
      if (this.look && this.look.t > 1) this.look.t = Math.max(this.look.t, homeward(this.cosmos.pull));
    });
    this.resetCamera();
  }

  setInside(on: boolean): void {
    this.inside = on;
    this.controls.enabled = !on;
    this.nest.controls.enabled = on;
    if (on) this.nest.frame();
  }

  resetCamera(): void {
    this.follow = -1;
    this.followGuest = false;
    this.mark = undefined;
    if (this.inside) {
      this.nest.frame();
      return;
    }
    this.controls.target.set(0, 0, 0);
    // Low enough on the Moon to see what is over the horizon.
    if (this.airless) this.camera.position.set(6, 17, 60);
    else this.camera.position.set(8, 25, 52);
    this.controls.update();
  }

  load(colony: Colony): void {
    const { world } = colony;
    this.nest.reset(colony);
    // Someone was already waiting for an answer.
    this.host = colony.offered && colony.beat?.walksIn ? { beat: colony.beat, angle: 0.9, far: world.traits.moundRadius + 2 } : undefined;
    this.moundLevel = -1;
    if (this.site) {
      this.scene.remove(this.site);
      this.site.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        o.geometry.dispose();
        for (const m of [o.material].flat()) m.dispose();
        if (o instanceof THREE.InstancedMesh) o.dispose();
      });
    }
    this.stopLooking();
    lay(world.banks);
    this.terrain = new Terrain(world.size, world.scentSize, world.region, world.earth && paintMap(world));
    this.ants.stand(!!world.campus || !!world.moon || !!world.space);
    this.indoors = !!world.campus || world.region === 'kitchen' || world.region === 'pantry';
    this.dim = world.region === 'pantry';
    const airless = !!world.moon || !!world.space;
    this.starry = !!world.space;
    if (this.airless !== airless) {
      this.airless = airless;
      // There is nothing in the way up there, right out to the edge.
      const fog = this.scene.fog as THREE.Fog;
      [fog.near, fog.far] = this.airless ? [1500, 4000] : [230, 1150];
      // Night does not fall gently when you get out of a rocket.
      if (this.airless) (this.scene.background as THREE.Color).set(AIRLESS.sky);
      this.controls.maxPolarAngle = this.airless ? 1.47 : 1.36;
      if (!this.inside) this.resetCamera();
    }
    this.sky.color.set(this.airless ? '#c9d4ea' : '#eaf6ff');
    this.sky.groundColor.set(this.airless ? '#5b5a62' : this.indoors ? '#c9a77a' : '#a87f52');
    this.renderer.shadowMap.needsUpdate = true;
    this.terrain.showScent = this.scentOn;
    this.food = new FoodPiles();
    this.stores.forget();
    this.site = buildScenery(world);
    this.office = new Office();
    this.creek = new Creek(world);
    // Closer in where everybody is smaller.
    this.controls.minDistance = world.earth ? 2.5 : airless ? 5 : 7;
    this.office.fit(world.earth ? 0.6 : airless ? 0.8 : 1);
    this.site.add(this.creek.group, this.terrain.mesh, this.food.mesh, this.office.group);
    resetMist();
    this.scene.add(this.site);
    this.follow = -1;
  }

  set showScent(on: boolean) {
    this.scentOn = on;
    this.terrain.showScent = on;
  }

  private creek?: Creek;

  private stepHost(colony: Colony, alpha: number, seconds: number): { beat: Beat; angle: number; far: number } | undefined {
    const v = colony.visitor;
    if (v) this.host = { beat: v.beat, angle: v.angle, far: v.was + (v.far - v.was) * alpha };
    else if (this.host && !(colony.offered && colony.beat === this.host.beat)) {
      this.host.far -= seconds * 4;
      if (this.host.far < 0.5) this.host = undefined;
    }
    return this.host;
  }

  private chase(x: number, z: number, lift: number, seconds: number): void {
    const t = this.controls.target;
    const k = 1 - Math.exp(-seconds * 5);
    const step = new THREE.Vector3(x - t.x, groundHeight(x, z) + lift - t.y, z - t.z).multiplyScalar(k);
    t.add(step);
    this.camera.position.add(step);
  }

  /** Eases light, sky and ground toward the current weather. */
  private setMood(weather: Weather, seconds: number): void {
    const m = this.starry ? STARRY : this.airless ? AIRLESS : this.dim ? DIM : this.indoors ? INDOORS : MOODS[weather];
    const k = 1 - Math.exp(-seconds * 1.2);
    const c = new THREE.Color();
    (this.scene.background as THREE.Color).lerp(c.set(m.sky), k);
    this.scene.fog!.color.copy(this.scene.background as THREE.Color);
    this.sun.color.lerp(c.set(m.sun), k);
    this.sun.intensity += (m.sunPower - this.sun.intensity) * k;
    this.sky.intensity += (m.fill - this.sky.intensity) * k;
    if (m.cover) this.terrain.tint.value.lerp(c.set(m.ground), this.terrain.tinted.value < 0.05 ? 1 : k);
    this.terrain.tinted.value += (m.cover - this.terrain.tinted.value) * k;
  }

  /** Brings the camera close to a visitor and keeps up with them. */
  watchGuest(): void {
    this.follow = -1;
    this.followGuest = true;
    this.camera.position.sub(this.controls.target).setLength(17).add(this.controls.target);
  }

  /** A good seat for the launch. */
  watchPad(): void {
    this.follow = -1;
    this.followGuest = false;
    this.mark = undefined;
    this.controls.target.set(CITY.hall.x, 30, CITY.hall.y + 6);
    this.camera.position.set(CITY.hall.x + 34, 22, CITY.hall.y + 128);
    this.controls.update();
  }

  /** A good seat for the throwing. */
  watchRail(): void {
    this.follow = -1;
    this.followGuest = false;
    this.mark = undefined;
    this.controls.target.set(RAIL.x + 4, 15, RAIL.from + 78);
    this.camera.position.set(RAIL.x + 40, 19, RAIL.from - 24);
    this.controls.update();
  }

  readonly treats = new Treats();
  private knock = 0;
  /** A thump you can feel, for a moment. */
  jolt(power: number): void {
    this.knock = Math.max(this.knock, power);
  }
  /** Where a place on the ground is on screen, if it is. */
  spot(x: number, y: number, lift = 3): { x: number; y: number } | undefined {
    const el = this.renderer.domElement;
    const p = new THREE.Vector3(x, groundHeight(x, y) + lift, y).project(this.camera);
    return p.z < 1 && Math.abs(p.x) < 1 && Math.abs(p.y) < 1 ? { x: ((p.x + 1) / 2) * el.clientWidth, y: ((1 - p.y) / 2) * el.clientHeight } : undefined;
  }

  /** Whether the camera has gone off to see all of it. */
  get looking(): boolean {
    return !!this.look;
  }
  /** Pulls back until the Sun is a dot, and the dot is a crumb. Then comes home. */
  lookBack(bidder = -1): void {
    if (!this.starry || this.look) return;
    this.cosmos.bidder = bidder;
    this.follow = -1;
    this.followGuest = false;
    this.mark = undefined;
    this.look = { t: 0, at: this.camera.position.clone(), to: this.controls.target.clone() };
    this.controls.enabled = false;
  }
  /** Gets down low and looks up at whoever we have just bought. */
  lookUp(k: number): void {
    if (!this.starry) return;
    this.stopLooking();
    this.follow = -1;
    this.followGuest = false;
    this.mark = undefined;
    const a = post(k);
    // From the far side of the nest, so that everybody is in the picture.
    this.controls.target.set(Math.cos(a) * 20, 12, Math.sin(a) * 20);
    this.camera.position.set(Math.cos(a) * -75, 23, Math.sin(a) * -75);
    this.controls.update();
  }
  private stopLooking(): void {
    if (!this.look) return;
    this.camera.position.copy(this.look.at);
    this.controls.target.copy(this.look.to);
    this.look = undefined;
    this.cosmos.pull = 0;
    this.controls.enabled = !this.inside;
    [this.camera.near, this.camera.far] = [0.5, 1800];
    this.camera.updateProjectionMatrix();
    const fog = this.scene.fog as THREE.Fog;
    [fog.near, fog.far] = [1500, 4000];
    this.sky.color.set('#c9d4ea');
    this.sky.groundColor.set('#5b5a62');
  }
  private stepLook(seconds: number): void {
    const k = this.look!;
    k.t += Math.min(seconds, 0.1);
    if (k.t >= LOOK.out + LOOK.hold + LOOK.home) return this.stopLooking();
    const u = retreat(k.t);
    this.cosmos.pull = Math.max(u, 0.0001);
    // Every second takes us so many times farther, so it never seems to slow down.
    const from = new THREE.Spherical().setFromVector3(k.at.clone().sub(k.to));
    const far = Math.exp(THREE.MathUtils.lerp(Math.log(from.radius), Math.log(LOOK.far * Math.max(1, 1.15 / this.camera.aspect)), u));
    const over = Math.sin(Math.min(1, u * 1.35) * Math.PI) * 0.75;
    const phi = THREE.MathUtils.lerp(from.phi, 1.16, u) * (1 - over * 0.55);
    const turn = Math.atan2(Math.sin(0.1 - from.theta), Math.cos(0.1 - from.theta));
    const t = this.controls.target.copy(k.to).multiplyScalar(1 - THREE.MathUtils.smoothstep(u, 0, 0.35));
    t.y += THREE.MathUtils.smoothstep(u, 0.6, 1) * 1800;
    this.camera.position.setFromSpherical(new THREE.Spherical(far, phi, from.theta + turn * u)).add(t);
    this.camera.lookAt(t);
    this.camera.near = Math.max(0.5, far * 0.02);
    this.camera.far = Math.max(1800, far * 14);
    this.camera.updateProjectionMatrix();
    // It is dark, and then it is a nice day.
    const day = THREE.MathUtils.smoothstep(u, 0.4, 0.68);
    const fog = this.scene.fog as THREE.Fog;
    fog.near = Math.max(1500, far * 1.3);
    fog.far = Math.max(4000, far * (2 + day * 7));
    (this.scene.background as THREE.Color).set(STARRY.sky).lerp(new THREE.Color(SKY), day);
    fog.color.copy(this.scene.background as THREE.Color);
    this.sun.intensity = 3.2 - day * 0.6;
    this.sky.intensity = 1.7 + day * 0.4;
    this.sky.color.set('#c9d4ea').lerp(new THREE.Color('#eaf6ff'), day);
    this.sky.groundColor.set('#5b5a62').lerp(new THREE.Color('#a87f52'), day);
  }

  /** Keeps an eye on somebody, from far enough back to see who is winning. */
  watch(at: { x: number; y: number }): void {
    this.visit(at);
    this.mark = at;
    this.controls.target.set(at.x, 4, at.y);
    this.camera.position.set(at.x + 16, 38, at.y + 58);
    this.controls.update();
    this.marked.copy(this.controls.target);
  }
  /** Looks at the rival nest, over the shoulder of anyone marching on it. */
  visit(at: { x: number; y: number }): void {
    this.follow = -1;
    this.followGuest = false;
    this.mark = undefined;
    const k = 1 / Math.max(1, Math.hypot(at.x, at.y));
    this.controls.target.set(at.x, 1, at.y);
    this.camera.position.set(at.x * (1 - 40 * k), 21, at.y * (1 - 40 * k));
    this.controls.update();
  }

  /** Ground position under a point on the canvas. */
  pick(clientX: number, clientY: number): { x: number; y: number } | undefined {
    const r = this.renderer.domElement.getBoundingClientRect();
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, 1 - ((clientY - r.top) / r.height) * 2), this.camera);
    const hit = ray.intersectObject(this.terrain.mesh)[0];
    return hit && { x: hit.point.x, y: hit.point.z };
  }

  /** The building under a point on the canvas. */
  pickAddress(colony: Colony, clientX: number, clientY: number): Address | undefined {
    const { city } = colony.world;
    if (!city) return undefined;
    const r = this.renderer.domElement.getBoundingClientRect();
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, 1 - ((clientY - r.top) / r.height) * 2), this.camera);
    const reach = this.camera.position.distanceTo(this.controls.target) - 27;
    let best: Address | undefined;
    let bestD = Infinity;
    for (const a of city.list) {
      if (!colony.world.isKnown(a.dx, a.dy)) continue;
      const hit = ray.ray.intersectBox(new THREE.Box3(new THREE.Vector3(a.x - city.radius, 0, a.y - city.radius), new THREE.Vector3(a.x + city.radius, a.tall, a.y + city.radius)), new THREE.Vector3());
      const d = hit ? hit.distanceTo(this.camera.position) : Infinity;
      // Not one that has been thinned out so we can see past it.
      if (hit && d < bestD && !(colony.world.region === 'city' && d < reach && ray.ray.distanceToPoint(this.controls.target) < 22)) [best, bestD] = [a, d];
    }
    return best;
  }

  /** Moves the camera the way it was asked to go, and no farther than there is anything to see. */
  private keepIn(world: Colony['world']): void {
    this.controls.update();
    const t = this.controls.target;
    // Keep the view over ground that has been seen.
    const reach = world.knownReach + 12;
    const r = Math.hypot(t.x, t.z);
    const p = world.place;
    if (r > reach || t.z < p.north + 6 || t.z > p.south || t.x < p.west || t.x > p.east) {
      const f = Math.min(1, reach / r);
      const dx = Math.max(p.west, Math.min(p.east, t.x * f)) - t.x;
      const dz = Math.max(p.north + 6, Math.min(p.south, t.z * f)) - t.z;
      t.x += dx;
      t.z += dz;
      this.camera.position.x += dx;
      this.camera.position.z += dz;
    }
    const floor = groundHeight(this.camera.position.x, this.camera.position.z) + (world.earth ? 0.7 : 1.5);
    if (this.camera.position.y < floor) this.camera.position.y = floor;
  }

  render(colony: Colony, alpha: number, frameSeconds: number, running: boolean): void {
    const { world } = colony;
    const el = this.renderer.domElement;
    const w = el.clientWidth;
    const h = el.clientHeight;
    const ratio = Math.min(devicePixelRatio, 2);
    // Outside, a panel just covers the ground: opening one must not move the world.
    const want = this.inside ? this.inset : 0;
    this.shift = Math.abs(want - this.shift) < 1 ? want : this.shift + (want - this.shift) * (1 - Math.exp(-frameSeconds * 12));
    const resized = el.width !== Math.floor(w * ratio) || el.height !== Math.floor(h * ratio);
    if (resized || this.shift !== this.lastShift) {
      this.lastShift = this.shift;
      this.camera.setViewOffset(w, h, 0, 0, w, h);
      this.nest.camera.setViewOffset(w, h, -this.shift / 2, 0, w, h);
    }
    if (resized) {
      this.renderer.setPixelRatio(ratio);
      this.renderer.setSize(w, h, false);
      this.camera.aspect = w / Math.max(1, h);
      this.camera.updateProjectionMatrix();
    }

    if (this.inside) {
      world.effects.length = 0;
      this.nest.render(this.renderer, colony, frameSeconds, w / Math.max(1, h), (w - this.shift) / Math.max(1, h), running);
      return;
    }

    this.setMood(colony.weather, frameSeconds);
    updateMist(world, this.scene.background as THREE.Color, frameSeconds);
    const t = this.controls.target;
    // Shadows follow the camera in big steps, so they are rarely redrawn.
    if (Math.hypot(t.x - this.sun.target.position.x, t.z - this.sun.target.position.z) > 45) {
      this.sun.target.position.set(t.x, 0, t.z);
      this.sun.position.set(t.x - 90, 130, t.z + 60);
      this.sun.target.updateMatrixWorld();
      this.renderer.shadowMap.needsUpdate = true;
    }
    const guest = this.stepHost(colony, alpha, running ? frameSeconds : 0);
    if (!colony.visitor) this.followGuest = false;
    if (guest && this.followGuest) {
      // Move exactly as far as they did, then glide the rest of the way over. Only gliding would trail unevenly.
      const at = new THREE.Vector3(Math.cos(guest.angle) * guest.far, 0, Math.sin(guest.angle) * guest.far);
      at.y = groundHeight(at.x, at.z);
      if (this.guestWas) {
        const moved = at.clone().sub(this.guestWas);
        t.add(moved);
        this.camera.position.add(moved);
      }
      this.guestWas = at;
    } else this.guestWas = undefined;
    if (guest && this.followGuest) this.chase(Math.cos(guest.angle) * guest.far, Math.sin(guest.angle) * guest.far, 0.8, frameSeconds);
    if (this.mark) {
      const beaten = 'hp' in this.mark && (this.mark.hp as number) <= 0;
      if (beaten || this.marked.distanceTo(this.controls.target) > 0.5) this.mark = undefined;
      else this.chase(this.mark.x, this.mark.y, 4, frameSeconds);
      this.marked.copy(this.controls.target);
    }
    if (this.follow >= world.count) this.follow = -1;
    if (this.follow >= 0) {
      const i = this.follow;
      const x = world.px[i] + (world.x[i] - world.px[i]) * alpha;
      const z = world.py[i] + (world.y[i] - world.py[i]) * alpha;
      const inside = world.state[i] === State.Inside;
      this.chase(x, z, (inside ? 0.6 : 0.4) + heaps.at(x, z), frameSeconds);
    }
    if (this.look) this.stepLook(frameSeconds);
    if (!this.look) this.keepIn(world);
    // Name tags are placed with this frame's camera, not the last one's, or they shake.
    this.camera.updateMatrixWorld();

    this.trailClock += frameSeconds;
    if (this.trailClock > 0.1) {
      this.terrain.update(world);
      this.trailClock = 0;
    }
    this.creek?.update(running ? frameSeconds : 0, this.camera.position.distanceTo(t));
    const level = colony.moundLevel;
    if (placeRival(world.war) || this.moundLevel < 0 || level > this.moundLevel + 0.04) {
      this.moundLevel = Math.max(level, this.moundLevel);
      this.nursery.settle(this.terrain.setMound(this.moundLevel * (world.earth ? 0.35 : 1)));
      this.renderer.shadowMap.needsUpdate = true;
    }
    if (this.food.update(world, colony.biscuit ? colony.biscuitLeft / BISCUIT_CHUNKS : 0)) this.renderer.shadowMap.needsUpdate = true;
    this.biscuit.update(colony.biscuit, colony.biscuitLeft, BISCUIT_CHUNKS, 8);
    this.rain.update(colony.weather === 'rain', t.x, t.z, frameSeconds);
    const upright = !!world.campus || !!world.moon || !!world.space;
    const caller = upright ? this.suited : this.guest;
    this.guest.group.visible = this.suited.group.visible = false;
    caller.group.visible = !!guest;
    this.guestAt = undefined;
    if (guest) {
      const x = Math.cos(guest.angle) * guest.far;
      const z = Math.sin(guest.angle) * guest.far;
      const y = groundHeight(x, z) - Math.max(0, 2.6 - guest.far) * 1.1;
      caller.look.coat.value.set(guest.beat.who.color);
      caller.look.coated.value = 0.85;
      caller.t.set([x, y, z, guest.angle + Math.PI]);
      caller.s.set([(-guest.far * 2.6) / bodySize(world), (upright ? 1.7 : 2.3) * bodySize(world), 0, 0]);
      if (upright) caller.space = !world.campus;
      caller.commit(1, true);
      const p = new THREE.Vector3(x, y + (upright ? 3.4 : 2.6) * bodySize(world), z).project(this.camera);
      if (!this.look && guest.far > 3 && p.z < 1 && Math.abs(p.x) < 1 && Math.abs(p.y) < 1) this.guestAt = { name: guest.beat.who.name, x: ((p.x + 1) / 2) * w, y: ((1 - p.y) / 2) * h };
    }
    this.office.update(colony, stage(colony), frameSeconds);
    this.cars.update(world.traffic, alpha, colony.played);
    this.skyline.update(world, alpha, colony.played, t, this.camera.position.distanceTo(t) < 60);
    this.atlas.update(world, alpha, colony.played);
    this.globe.update(world, alpha, colony.played);
    this.floor.update(world, alpha, colony.played, this.camera.position.distanceTo(t) < 60);
    if (this.lunar.update(world, alpha, colony.played, this.camera.position, this.camera.position.distanceTo(t) < 60)) this.renderer.shadowMap.needsUpdate = true;
    if (this.cosmos.update(world, alpha, colony.played, this.camera.position, this.camera.position.distanceTo(t) < 60, colony.bought)) this.renderer.shadowMap.needsUpdate = true;
    this.tables.length = 0;
    for (const m of world.campus?.meetings ?? []) {
      if (!world.isKnown(m.x, m.y)) continue;
      const p = new THREE.Vector3(m.x, 8, m.y).project(this.camera);
      if (p.z < 1 && Math.abs(p.x) < 1 && Math.abs(p.y) < 1) this.tables.push({ m, x: ((p.x + 1) / 2) * w, y: ((1 - p.y) / 2) * h });
    }
    this.places.length = 0;
    for (const a of world.city?.list ?? []) {
      if (this.look || !world.isKnown(a.dx, a.dy) || (a.state === 'ours' && !a.threat && !a.cut)) continue;
      const far = Math.hypot(a.x - t.x, a.y - t.z);
      if (far > 130 && a !== world.city!.target && !a.threat) continue;
      const p = new THREE.Vector3(a.x, (world.country || world.earth ? 19 : world.space ? a.tall + 6 : world.moon ? 14 : world.campus ? 13 : Math.min(a.tall, 40) + 4), a.y).project(this.camera);
      if (p.z < 1 && Math.abs(p.x) < 1 && Math.abs(p.y) < 1) this.places.push({ a, x: ((p.x + 1) / 2) * w, y: ((1 - p.y) / 2) * h });
    }
    const { human } = world;
    const feet = human?.paw ? this.paws : this.shoes;
    for (const f of [this.shoes, this.paws]) f.update(f === feet ? (human?.steps ?? []) : [], world.time + (alpha - 1) / 30);
    this.beasts.update(world, world.bugs, alpha, colony.played);
    this.tags.length = 0;
    for (const bug of this.look ? [] : world.bugs?.list ?? []) {
      // Humans get a tag once they have something to say.
      if (bug.type.person === 'runs' && !bug.scared && world.strike !== bug) continue;
      if (bug.type.city === 'prey' && !bug.type.trouble && world.strike !== bug && !bug.scared) continue;
      if (!bug.seen || !world.isKnown(bug.x, bug.y) || Math.hypot(bug.x - t.x, bug.y - t.z) > 110) continue;
      const p = new THREE.Vector3(bug.x, groundHeight(bug.x, bug.y) + bug.lift + (bug.type.person ? 10.5 : bug.type.city === 'boss' ? 24 : bug.type.radius * 1.6 + 1), bug.y).project(this.camera);
      if (p.z < 1 && Math.abs(p.x) < 1 && Math.abs(p.y) < 1) this.tags.push({ bug, x: ((p.x + 1) / 2) * w, y: ((1 - p.y) / 2) * h });
    }
    // Above everybody's hats, where everybody has a hat.
    this.treats.update(colony.extras, world.campus || world.moon || world.space ? 6 : 0, this.camera, performance.now() / 1000, w, h);
    dress(this.ants.batch.look, colony);
    this.ants.update(world, alpha, this.camera.position.distanceTo(t));
    this.chunks.update(world, alpha);
    this.depot.update(world);
    this.stores.update(colony);
    this.unrest.update(colony);
    this.battle.update(world.war, colony.traits.has('super'), world.effects, alpha, this.camera.position.distanceTo(t) < 60, frameSeconds);
    // Sunbathing: half the brood is laid out in rows at the sunny foot of the mound.
    const sunny = colony.traits.has('sun') ? colony.eggs.slice(Math.ceil(colony.eggs.length / 2)).slice(0, Nursery.beds) : [];
    this.nursery.group.visible = colony.traits.has('sun');
    this.brood.update(sunny, (k, out) => this.nursery.place(k, out));
    // Footfalls shake the picture, never the name tags' idea of where things are.
    const near = world.human?.steps.find((s) => s.landed);
    const jolt = calm.matches || !near ? 0 : (feet.shake * (human?.paw ? 0.6 : 1)) ** 2 * Math.max(0, 1 - Math.hypot(near.x - t.x, near.y - t.z) / 260);
    this.knock *= Math.exp(-frameSeconds * 5);
    const hop = Math.sin(performance.now() * 0.07) * (jolt + (calm.matches ? 0 : this.knock)) * this.camera.position.distanceTo(t) * 0.012;
    this.camera.position.y += hop;
    this.renderer.render(this.scene, this.camera);
    this.camera.position.y -= hop;
  }
}
