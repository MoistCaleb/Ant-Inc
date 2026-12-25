import * as THREE from 'three';
import { MapControls } from 'three/examples/jsm/controls/MapControls.js';
import type { Colony } from '../sim/colony';
import { State } from '../sim/world';
import { Ants, Chunks, dress, Eggs } from './ants';
import { NestView } from './nest';
import { buildScenery, FoodPiles } from './scenery';
import { groundHeight, Terrain } from './terrain';

const SKY = '#bfe3ee';

export class View {
  readonly renderer: THREE.WebGLRenderer;
  readonly camera = new THREE.PerspectiveCamera(48, 1, 0.5, 1800);
  readonly controls: MapControls;
  private readonly scene = new THREE.Scene();
  private readonly ants = new Ants();
  private readonly chunks = new Chunks();
  private readonly brood = new Eggs(80);
  private readonly nest: NestView;
  private moundLevel = -1;
  /** Pixels on the right hidden by the panel. The view centres on what is left. */
  inset = 0;
  private lastInset = -1;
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
    this.scene.add(new THREE.HemisphereLight('#eaf6ff', '#a87f52', 1.9));
    const sun = new THREE.DirectionalLight('#fff0d0', 2.5);
    sun.position.set(-90, 130, 60);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0008;
    sun.shadow.normalBias = 0.4;
    const sc = sun.shadow.camera;
    sc.left = sc.bottom = -125;
    sc.right = sc.top = 125;
    sc.far = 420;
    this.scene.add(sun, this.ants.batch.group, this.chunks.mesh, this.brood.mesh);
    this.nest = new NestView(canvas);

    this.controls = new MapControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.12;
    this.controls.minDistance = 7;
    this.controls.maxDistance = 190;
    this.controls.maxPolarAngle = 1.36;
    this.controls.zoomToCursor = true;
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
    if (this.inside) {
      this.nest.frame();
      return;
    }
    this.controls.target.set(0, 0, 0);
    this.camera.position.set(8, 25, 52);
    this.controls.update();
  }

  load(colony: Colony): void {
    const { world } = colony;
    this.nest.reset(colony);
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
    this.terrain = new Terrain(world.size, world.scentSize);
    this.terrain.showScent = this.scentOn;
    this.food = new FoodPiles();
    this.site = buildScenery(world);
    this.site.add(this.terrain.mesh, this.food.mesh);
    this.scene.add(this.site);
    this.follow = -1;
  }

  set showScent(on: boolean) {
    this.scentOn = on;
    this.terrain.showScent = on;
  }

  /** Ground position under a point on the canvas. */
  pick(clientX: number, clientY: number): { x: number; y: number } | undefined {
    const r = this.renderer.domElement.getBoundingClientRect();
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, 1 - ((clientY - r.top) / r.height) * 2), this.camera);
    const hit = ray.intersectObject(this.terrain.mesh)[0];
    return hit && { x: hit.point.x, y: hit.point.z };
  }

  render(colony: Colony, alpha: number, frameSeconds: number, running: boolean): void {
    const { world } = colony;
    const el = this.renderer.domElement;
    const w = el.clientWidth;
    const h = el.clientHeight;
    const ratio = Math.min(devicePixelRatio, 2);
    if (el.width !== Math.floor(w * ratio) || el.height !== Math.floor(h * ratio) || this.inset !== this.lastInset) {
      this.lastInset = this.inset;
      this.renderer.setPixelRatio(ratio);
      this.renderer.setSize(w, h, false);
      this.camera.aspect = w / Math.max(1, h);
      for (const c of [this.camera, this.nest.camera]) c.setViewOffset(w, h, this.inset / 2, 0, w, h);
    }

    if (this.inside) {
      this.nest.render(this.renderer, colony, frameSeconds, w / Math.max(1, h), (w - this.inset) / Math.max(1, h), running);
      return;
    }

    const t = this.controls.target;
    if (this.follow >= world.count) this.follow = -1;
    if (this.follow >= 0) {
      const i = this.follow;
      const x = world.px[i] + (world.x[i] - world.px[i]) * alpha;
      const z = world.py[i] + (world.y[i] - world.py[i]) * alpha;
      const inside = world.state[i] === State.Inside;
      const k = 1 - Math.exp(-frameSeconds * 5);
      const step = new THREE.Vector3(x - t.x, (inside ? 1 : groundHeight(x, z) + 0.4) - t.y, z - t.z).multiplyScalar(k);
      t.add(step);
      this.camera.position.add(step);
    }
    this.controls.update();
    // Keep the view over the clearing.
    const r = Math.hypot(t.x, t.z);
    if (r > 100) {
      const dx = t.x * (100 / r - 1);
      const dz = t.z * (100 / r - 1);
      t.x += dx;
      t.z += dz;
      this.camera.position.x += dx;
      this.camera.position.z += dz;
    }
    const floor = groundHeight(this.camera.position.x, this.camera.position.z) + 1.5;
    if (this.camera.position.y < floor) this.camera.position.y = floor;

    this.trailClock += frameSeconds;
    if (this.trailClock > 0.1) {
      this.terrain.update(world);
      this.trailClock = 0;
    }
    if (colony.housing !== this.moundLevel) {
      this.moundLevel = colony.housing;
      this.terrain.setMound(colony.housing);
      this.renderer.shadowMap.needsUpdate = true;
    }
    if (this.food.update(world)) this.renderer.shadowMap.needsUpdate = true;
    dress(this.ants.batch.look, colony);
    this.ants.update(world, alpha, this.camera.position.distanceTo(t));
    this.chunks.update(world, alpha);
    // Sunbathing: half the brood is laid out on the sunny side of the mound.
    const sunny = colony.traits.has('sun') ? colony.eggs.slice(Math.ceil(colony.eggs.length / 2)) : [];
    this.brood.update(sunny, (k, out) => {
      const a = 2.0 + ((k * 0.618034) % 1) * 1.5;
      const r = world.traits.moundRadius + 0.2 + ((k * 0.7548) % 1) * 2.4;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      out.set(x, groundHeight(x, z) + 0.2, z);
    });
    this.renderer.render(this.scene, this.camera);
  }
}
