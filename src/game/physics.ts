/**
 * Hand-rolled collision: static axis-aligned boxes in a spatial hash, a
 * vertical-cylinder character mover with step-up, and ray casts. Everything in
 * Meridian's architecture is boxy (roofs, walls, containers, piers), so AABBs
 * cover it well and stay cheap on mobile.
 */
export interface AABB {
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
}

export interface Collider extends AABB {
  id: number;
  /** Optional tag (e.g. 'metal', 'wood', 'glass') for impact effects and sounds. */
  material?: string;
  /** Owner object for ray hit callbacks (enemies, props). */
  owner?: unknown;
  /** Non-solid colliders are only hit by rays (e.g. hitboxes). */
  solid: boolean;
}

export interface RayHit {
  dist: number;
  x: number;
  y: number;
  z: number;
  nx: number;
  ny: number;
  nz: number;
  collider: Collider;
}

const CELL = 16;
const key = (x: number, z: number) => (x & 0xffff) | ((z & 0xffff) << 16);

export class CollisionWorld {
  private grid = new Map<number, Collider[]>();
  private all = new Map<number, Collider>();
  private nextId = 1;
  private stamp = 0;
  private seen = new Map<number, number>();

  add(box: AABB, opts: { material?: string; owner?: unknown; solid?: boolean } = {}): Collider {
    const c: Collider = { ...box, id: this.nextId++, material: opts.material, owner: opts.owner, solid: opts.solid ?? true };
    this.all.set(c.id, c);
    this.forCells(c, (k) => {
      let list = this.grid.get(k);
      if (!list) this.grid.set(k, (list = []));
      list.push(c);
    });
    return c;
  }

  remove(c: Collider): void {
    if (!this.all.delete(c.id)) return;
    this.forCells(c, (k) => {
      const list = this.grid.get(k);
      if (!list) return;
      const i = list.indexOf(c);
      if (i >= 0) list.splice(i, 1);
    });
  }

  /** Move a collider (e.g. elevator, door). */
  update(c: Collider, box: AABB): void {
    this.remove(c);
    Object.assign(c, box);
    this.all.set(c.id, c);
    this.forCells(c, (k) => {
      let list = this.grid.get(k);
      if (!list) this.grid.set(k, (list = []));
      list.push(c);
    });
  }

  get size(): number {
    return this.all.size;
  }

  private forCells(b: AABB, fn: (k: number) => void): void {
    const x0 = Math.floor(b.minX / CELL),
      x1 = Math.floor(b.maxX / CELL),
      z0 = Math.floor(b.minZ / CELL),
      z1 = Math.floor(b.maxZ / CELL);
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) fn(key(x, z));
  }

  /** All colliders overlapping the box (deduplicated). */
  query(b: AABB, out: Collider[] = [], solidOnly = true): Collider[] {
    out.length = 0;
    const s = ++this.stamp;
    this.forCells(b, (k) => {
      const list = this.grid.get(k);
      if (!list) return;
      for (const c of list) {
        if (this.seen.get(c.id) === s) continue;
        this.seen.set(c.id, s);
        if (solidOnly && !c.solid) continue;
        if (c.maxX > b.minX && c.minX < b.maxX && c.maxY > b.minY && c.minY < b.maxY && c.maxZ > b.minZ && c.minZ < b.maxZ) out.push(c);
      }
    });
    return out;
  }

  /**
   * Ray cast against all colliders (slab test), walking the grid cells along
   * the ray. `filter` can skip colliders (e.g. the shooter's own hitbox).
   */
  raycast(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, maxDist: number, filter?: (c: Collider) => boolean): RayHit | null {
    let best: RayHit | null = null;
    const s = ++this.stamp;
    // DDA over XZ grid
    let cx = Math.floor(ox / CELL),
      cz = Math.floor(oz / CELL);
    const stepX = dx > 0 ? 1 : -1,
      stepZ = dz > 0 ? 1 : -1;
    const tDeltaX = dx !== 0 ? Math.abs(CELL / dx) : Infinity;
    const tDeltaZ = dz !== 0 ? Math.abs(CELL / dz) : Infinity;
    let tMaxX = dx !== 0 ? ((dx > 0 ? (cx + 1) * CELL : cx * CELL) - ox) / dx : Infinity;
    let tMaxZ = dz !== 0 ? ((dz > 0 ? (cz + 1) * CELL : cz * CELL) - oz) / dz : Infinity;
    let t = 0;
    for (let guard = 0; guard < 512 && t <= maxDist; guard++) {
      const list = this.grid.get(key(cx, cz));
      if (list)
        for (const c of list) {
          if (this.seen.get(c.id) === s) continue;
          this.seen.set(c.id, s);
          if (filter && !filter(c)) continue;
          const h = rayBox(ox, oy, oz, dx, dy, dz, c, best ? best.dist : maxDist);
          if (h) best = { ...h, collider: c };
        }
      if (best && best.dist <= Math.min(tMaxX, tMaxZ)) break;
      if (tMaxX < tMaxZ) {
        t = tMaxX;
        tMaxX += tDeltaX;
        cx += stepX;
      } else {
        t = tMaxZ;
        tMaxZ += tDeltaZ;
        cz += stepZ;
      }
    }
    return best;
  }
}

/** Ray vs AABB slab test. Returns entry distance and face normal. */
export function rayBox(
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  b: AABB,
  maxDist: number,
): Omit<RayHit, 'collider'> | null {
  let tmin = 0,
    tmax = maxDist,
    nx = 0,
    ny = 0,
    nz = 0;
  const axes: [number, number, number, number, 0 | 1 | 2][] = [
    [ox, dx, b.minX, b.maxX, 0],
    [oy, dy, b.minY, b.maxY, 1],
    [oz, dz, b.minZ, b.maxZ, 2],
  ];
  for (const [o, d, mn, mx, ax] of axes) {
    if (Math.abs(d) < 1e-9) {
      if (o < mn || o > mx) return null;
      continue;
    }
    let t1 = (mn - o) / d,
      t2 = (mx - o) / d,
      sign = -1;
    if (t1 > t2) {
      [t1, t2] = [t2, t1];
      sign = 1;
    }
    if (t1 > tmin) {
      tmin = t1;
      nx = ny = nz = 0;
      if (ax === 0) nx = sign;
      else if (ax === 1) ny = sign;
      else nz = sign;
    }
    tmax = Math.min(tmax, t2);
    if (tmin > tmax) return null;
  }
  if (tmin <= 0) return null; // origin inside box – ignore
  return { dist: tmin, x: ox + dx * tmin, y: oy + dy * tmin, z: oz + dz * tmin, nx, ny, nz };
}

export interface Mover {
  x: number;
  y: number; // feet
  z: number;
  vx: number;
  vy: number;
  vz: number;
  radius: number;
  height: number;
  grounded: boolean;
  /** Collider currently stood on, if any. */
  ground: Collider | null;
}

const tmpList: Collider[] = [];

/**
 * Move a vertical cylinder through the world. Horizontal and vertical motion
 * are resolved separately; ledges lower than `stepHeight` are climbed.
 * `floorY` is an optional global floor (sea bed) below which the mover can't go.
 */
export function moveCharacter(world: CollisionWorld, m: Mover, dt: number, stepHeight = 0.45, floorY = -Infinity): void {
  const r = m.radius;
  // --- horizontal, sub-stepped to avoid tunnelling at speed
  const dist = Math.hypot(m.vx, m.vz) * dt;
  const steps = Math.max(1, Math.ceil(dist / (r * 0.8)));
  for (let s = 0; s < steps; s++) {
    m.x += (m.vx * dt) / steps;
    m.z += (m.vz * dt) / steps;
    const q = world.query({ minX: m.x - r, minY: m.y + 0.02, minZ: m.z - r, maxX: m.x + r, maxY: m.y + m.height, maxZ: m.z + r }, tmpList);
    for (const c of q) {
      // Step-up: a low obstacle while grounded lifts us instead of blocking. While
      // falling, a surface just above the feet (e.g. a raft riding a wave up into
      // us) counts as landing rather than a wall.
      const lift = m.grounded ? stepHeight : m.vy <= 0.5 ? 0.3 : 0;
      if (lift > 0 && c.maxY - m.y <= lift && c.maxY > m.y) {
        const head = world.query({ minX: m.x - r, minY: c.maxY + 0.02, minZ: m.z - r, maxX: m.x + r, maxY: c.maxY + m.height, maxZ: m.z + r }, []);
        if (head.length === 0) {
          m.y = c.maxY;
          continue;
        }
      }
      pushOutXZ(m, c);
    }
  }
  // --- vertical
  m.y += m.vy * dt;
  const wasGrounded = m.grounded;
  m.grounded = false;
  m.ground = null;
  const q = world.query({ minX: m.x - r * 0.85, minY: m.y - 0.001, minZ: m.z - r * 0.85, maxX: m.x + r * 0.85, maxY: m.y + m.height, maxZ: m.z + r * 0.85 }, tmpList);
  for (const c of q) {
    const mid = (c.minY + c.maxY) / 2;
    if (m.vy <= 0 && m.y >= mid - 0.001 && c.maxY - m.y < Math.max(0.6, -m.vy * dt + 0.05)) {
      m.y = c.maxY;
      m.vy = 0;
      m.grounded = true;
      m.ground = c;
    } else if (m.vy > 0 && m.y + m.height > c.minY && m.y < c.minY) {
      m.y = c.minY - m.height;
      m.vy = 0;
    }
  }
  // Snap down small steps when walking downstairs, so we don't "fly" off each tread.
  if (!m.grounded && wasGrounded && m.vy <= 0) {
    const below = world.query({ minX: m.x - r * 0.85, minY: m.y - stepHeight, minZ: m.z - r * 0.85, maxX: m.x + r * 0.85, maxY: m.y, maxZ: m.z + r * 0.85 }, tmpList);
    let top = -Infinity;
    let g: Collider | null = null;
    for (const c of below)
      if (c.maxY <= m.y + 0.001 && c.maxY > top) {
        top = c.maxY;
        g = c;
      }
    if (g) {
      m.y = top;
      m.vy = 0;
      m.grounded = true;
      m.ground = g;
    }
  }
  if (m.y < floorY) {
    m.y = floorY;
    if (m.vy < 0) m.vy = 0;
    m.grounded = true;
  }
}

function pushOutXZ(m: Mover, c: AABB): void {
  const cx = Math.max(c.minX, Math.min(m.x, c.maxX));
  const cz = Math.max(c.minZ, Math.min(m.z, c.maxZ));
  let dx = m.x - cx,
    dz = m.z - cz;
  const d2 = dx * dx + dz * dz;
  if (d2 >= m.radius * m.radius) return;
  if (d2 > 1e-8) {
    const d = Math.sqrt(d2);
    const push = m.radius - d;
    dx /= d;
    dz /= d;
    m.x += dx * push;
    m.z += dz * push;
    const vn = m.vx * dx + m.vz * dz;
    if (vn < 0) {
      m.vx -= vn * dx;
      m.vz -= vn * dz;
    }
  } else {
    // Centre inside the box: push out along the shallowest axis.
    const px = Math.min(m.x - c.minX, c.maxX - m.x),
      pz = Math.min(m.z - c.minZ, c.maxZ - m.z);
    if (px < pz) m.x = m.x - c.minX < c.maxX - m.x ? c.minX - m.radius : c.maxX + m.radius;
    else m.z = m.z - c.minZ < c.maxZ - m.z ? c.minZ - m.radius : c.maxZ + m.radius;
  }
}
