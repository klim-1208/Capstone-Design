/**
 * Per-volume star positions (viewBox 0–100 × 0–56) and edges for dream-constellation SVG.
 */

export type DreamConstellationSpec = {
  bookId: string
  stars: { x: number; y: number }[]
  edges: [number, number][]
}

const specs: DreamConstellationSpec[] = [
  {
    bookId: 'moonlit-garden',
    stars: [
      { x: 24, y: 14 },
      { x: 42, y: 10 },
      { x: 58, y: 18 },
      { x: 74, y: 12 },
      { x: 82, y: 28 },
      { x: 50, y: 34 },
      { x: 32, y: 26 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 6],
      [6, 0],
      [2, 5],
    ],
  },
  {
    bookId: 'tide-letters',
    stars: [
      { x: 20, y: 22 },
      { x: 34, y: 14 },
      { x: 48, y: 20 },
      { x: 62, y: 12 },
      { x: 76, y: 22 },
      { x: 54, y: 36 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [2, 5],
      [5, 1],
    ],
  },
  {
    bookId: 'pink-lullaby',
    stars: [
      { x: 30, y: 16 },
      { x: 46, y: 10 },
      { x: 62, y: 16 },
      { x: 76, y: 24 },
      { x: 52, y: 32 },
      { x: 38, y: 38 },
      { x: 66, y: 40 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [2, 4],
      [4, 5],
      [5, 0],
      [4, 6],
    ],
  },
  {
    bookId: 'ivory-compass',
    stars: [
      { x: 50, y: 12 },
      { x: 68, y: 18 },
      { x: 78, y: 32 },
      { x: 62, y: 44 },
      { x: 38, y: 44 },
      { x: 22, y: 32 },
      { x: 32, y: 18 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 6],
      [6, 0],
      [0, 3],
    ],
  },
  {
    bookId: 'gold-feather',
    stars: [
      { x: 48, y: 10 },
      { x: 62, y: 18 },
      { x: 72, y: 30 },
      { x: 58, y: 38 },
      { x: 40, y: 34 },
      { x: 28, y: 22 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 0],
      [1, 4],
    ],
  },
  {
    bookId: 'lavender-bell',
    stars: [
      { x: 26, y: 18 },
      { x: 40, y: 12 },
      { x: 54, y: 14 },
      { x: 70, y: 20 },
      { x: 58, y: 34 },
      { x: 42, y: 38 },
      { x: 30, y: 32 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 6],
      [6, 0],
      [2, 5],
    ],
  },
  {
    bookId: 'blue-lantern',
    stars: [
      { x: 22, y: 28 },
      { x: 36, y: 16 },
      { x: 52, y: 12 },
      { x: 70, y: 18 },
      { x: 76, y: 34 },
      { x: 52, y: 42 },
      { x: 34, y: 38 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 6],
      [6, 0],
      [2, 5],
    ],
  },
  {
    bookId: 'pink-promise',
    stars: [
      { x: 28, y: 14 },
      { x: 44, y: 10 },
      { x: 60, y: 14 },
      { x: 74, y: 22 },
      { x: 66, y: 36 },
      { x: 48, y: 40 },
      { x: 30, y: 32 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 6],
      [6, 0],
      [1, 5],
    ],
  },
]

const byId: Record<string, DreamConstellationSpec> = Object.fromEntries(
  specs.map((s) => [s.bookId, s]),
)

const defaultSpec: DreamConstellationSpec = {
  bookId: 'default',
  stars: [
    { x: 32, y: 18 },
    { x: 50, y: 12 },
    { x: 68, y: 20 },
    { x: 50, y: 36 },
  ],
  edges: [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 0],
  ],
}

export function getDreamConstellation(bookId: string): DreamConstellationSpec {
  return byId[bookId] ?? defaultSpec
}

export type ConstellationLineSegment = {
  key: string
  x1: number
  y1: number
  x2: number
  y2: number
  len: number
}

export function getConstellationLineSegments(spec: DreamConstellationSpec): ConstellationLineSegment[] {
  return spec.edges.map(([a, b], i) => {
    const p = spec.stars[a]
    const q = spec.stars[b]
    const len = Math.max(0.01, Math.hypot(q.x - p.x, q.y - p.y))
    return {
      key: `${spec.bookId}-${a}-${b}-${i}`,
      x1: p.x,
      y1: p.y,
      x2: q.x,
      y2: q.y,
      len,
    }
  })
}

/** 4×2 grid inside viewBox 200×100 — faint placeholders + lit overlays share this transform. */
export function getAtlasGroupTransform(index: number): string {
  const cols = 4
  const col = index % cols
  const row = Math.floor(index / cols)
  const cellW = 50
  const cellH = 50
  const cx = col * cellW + cellW / 2
  const cy = row * cellH + cellH / 2
  const scale = 0.33
  return `translate(${cx}, ${cy}) scale(${scale}) translate(-50, -28)`
}
