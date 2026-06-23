<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeUpdate,
  onMounted,
  onUnmounted,
  ref,
  type ComponentPublicInstance,
} from 'vue'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import {
  recognizeSignature as recognizeSignatureHandwriting,
  warmUpRecognizer,
  type RecognitionProgress,
} from './signatureRecognizer'
import BookReader from './BookReader.vue'
import {
  getAtlasGroupTransform,
  getConstellationLineSegments,
  getDreamConstellation,
} from './dreamConstellations'

gsap.registerPlugin(ScrollTrigger)

type PetalTone = 'lavender' | 'blue' | 'pink' | 'ivory' | 'gold'

type PetalSeed = {
  tone: PetalTone
  size: number
  delay: number
  duration: number
  drift: number
}

type SparkSeed = {
  angle: number
  radius: number
  delay: number
  size: number
}

type TransitionParticleSeed = {
  tone: PetalTone
  angle: number
  radius: number
  size: number
  delay: number
  spin: number
}

type FallenPetalSeed = {
  tone: PetalTone
  x: number
  y: number
  rotate: number
  scale: number
  opacity: number
  delay: number
}

type WishStoryCard = {
  label: string
  title: string
  summary: string
  overline: string
  focusTitle: string
  focusDescription: string
  chips: string[]
}

type WishScrollParticleSeed = {
  tone: PetalTone
  x: number
  y: number
  size: number
  blur: number
  opacity: number
  driftX: number
  driftY: number
  spin: number
  scale: number
  delay: number
}

type SignaturePoint = {
  x: number
  y: number
  pressure: number
  time: number
}

type JourneyBook = {
  id: string
  tone: PetalTone
  label: string
  title: string
  subtitle: string
  description: string
  chapters: number
  duration: string
  motif: string
}

const stageRef = ref<HTMLElement | null>(null)
const wishSceneRef = ref<HTMLElement | null>(null)
const finalSceneRef = ref<HTMLElement | null>(null)
const journeySceneRef = ref<HTMLElement | null>(null)
const journeyStageRef = ref<HTMLElement | null>(null)
const journeyScrollRef = ref<HTMLElement | null>(null)
const bookSceneRef = ref<HTMLElement | null>(null)
const wishScrollRef = ref<HTMLElement | null>(null)
const signatureCanvasRef = ref<HTMLCanvasElement | null>(null)
const petalRefs = ref<HTMLElement[]>([])
const sparkRefs = ref<HTMLElement[]>([])
const fallenRefs = ref<HTMLElement[]>([])
const transitionParticleRefs = ref<HTMLElement[]>([])
const wishParticleRefs = ref<HTMLElement[]>([])
const journeyCardRefs = ref<HTMLElement[]>([])
const journeyDustRefs = ref<HTMLElement[]>([])
const mockRecognizerEnabled = ref(false)
const recognizerLoaded = ref(false)
const activePage = ref<'flower' | 'wish' | 'final' | 'journey' | 'book'>('flower')
const selectedWishCardIndex = ref(0)
const isSigning = ref(false)
const hasSignature = ref(false)
const submittedSignatureData = ref<string | null>(null)
const recognizedSignatureText = ref('')
const isRecognizingSignature = ref(false)
const finalProfileName = ref('')
const signatureConfidence = ref(0)
const signatureProgressMessage = ref('')
let signatureLastPoint: SignaturePoint | null = null
let signatureLastMidPoint: { x: number; y: number } | null = null
let signatureLastWidth = 2.35
let signatureScale = 1
const petals: PetalSeed[] = Array.from({ length: 34 }, (_, i) => {
  const tones: PetalTone[] = ['lavender', 'blue', 'pink', 'ivory', 'gold']
  return {
    tone: tones[i % tones.length],
    size: 10 + (i % 6) * 2,
    delay: (i * 0.33) % 6,
    duration: 8 + (i % 8) * 0.9,
    drift: -120 + (i % 9) * 30,
  }
})
const sparks: SparkSeed[] = Array.from({ length: 24 }, (_, i) => ({
  angle: (i / 24) * Math.PI * 2,
  radius: 36 + (i % 5) * 12,
  delay: (i % 8) * 0.16,
  size: 4 + (i % 4),
}))
const transitionParticles: TransitionParticleSeed[] = Array.from({ length: 36 }, (_, i) => {
  const tones: PetalTone[] = ['lavender', 'blue', 'pink', 'ivory', 'gold']

  return {
    tone: tones[i % tones.length],
    angle: (i / 36) * Math.PI * 2 + (i % 2 === 0 ? -0.08 : 0.08),
    radius: 148 + (i % 6) * 28,
    size: 6 + (i % 4) * 1.5,
    delay: (i % 9) * 0.02,
    spin: -220 + (i % 11) * 42,
  }
})
const fallenPetals: FallenPetalSeed[] = Array.from({ length: 52 }, (_, i) => {
  const tones: PetalTone[] = ['lavender', 'blue', 'pink', 'ivory', 'gold']
  return {
    tone: tones[i % tones.length],
    x: (i / 51) * 100,
    y: (i % 7) * 4,
    rotate: -35 + (i % 13) * 7,
    scale: 0.6 + (i % 6) * 0.08,
    opacity: 0.16 + (i % 5) * 0.06,
    delay: (i % 16) * 0.28,
  }
})
const wishStoryCards: WishStoryCard[] = [
  {
    label: 'Moonlight',
    title: 'First Breath',
    summary: 'Quiet light arrives first; the path follows.',
    overline: 'Moonlight Direction',
    focusTitle: 'Soft light steadies your direction',
    focusDescription:
      'Follow the grain of the glow—the scene gathers, and the next sentence opens.',
    chips: ['quiet glow', 'north path', 'gentle tone'],
  },
  {
    label: 'Petals',
    title: 'Second Grain',
    summary: 'Petals fall and stack like quiet memory.',
    overline: 'Petal Memory',
    focusTitle: 'Petals leave the past on the floor',
    focusDescription:
      'As you scroll, drift gathers—background becomes layered remembrance.',
    chips: ['soft fall', 'memory bed', 'pastel echo'],
  },
  {
    label: 'Promise',
    title: 'Third Promise',
    summary: 'A breath between this beat and the next.',
    overline: 'Promise Gate',
    focusTitle: 'This page is the door to the next chapter',
    focusDescription:
      'Follow the cues forward—continuity tightens when you cross the threshold.',
    chips: ['next chapter', 'portal hint', 'story link'],
  },
]
const journeyBooks: JourneyBook[] = [
  {
    id: 'moonlit-garden',
    tone: 'lavender',
    label: 'Chapter I',
    title: 'The Moonlit Garden',
    subtitle: 'Secrets under silver light',
    description:
      'A garden blooms wherever moonlight touches; at its heart sleeps one old line of promise.',
    chapters: 7,
    duration: '12 min',
    motif: 'lavender · soft glow',
  },
  {
    id: 'tide-letters',
    tone: 'blue',
    label: 'Chapter II',
    title: 'Letters from the Tide',
    subtitle: 'Blue mail at the same hour',
    description:
      'Blue letters arrive from the edge of the sea, always on time. The tale moves when you begin your reply.',
    chapters: 9,
    duration: '15 min',
    motif: 'blue · gentle wave',
  },
  {
    id: 'pink-lullaby',
    tone: 'pink',
    label: 'Chapter III',
    title: 'A Pink Lullaby',
    subtitle: 'Song in the deep night',
    description:
      'Follow the melody that grows clearer as night deepens—and meet the younger self you set aside.',
    chapters: 6,
    duration: '10 min',
    motif: 'pink · quiet song',
  },
  {
    id: 'ivory-compass',
    tone: 'ivory',
    label: 'Chapter IV',
    title: 'The Ivory Compass',
    subtitle: 'True north is kindness',
    description:
      'The needle does not point north—it points to the tenderest moment you ever lived.',
    chapters: 8,
    duration: '14 min',
    motif: 'ivory · steady north',
  },
  {
    id: 'gold-feather',
    tone: 'gold',
    label: 'Chapter V',
    title: 'The Gilded Feather',
    subtitle: 'First flight of a small hero',
    description:
      'One feather falls from the sky; a small hero follows it into their first flight.',
    chapters: 10,
    duration: '18 min',
    motif: 'gold · brave flight',
  },
  {
    id: 'lavender-bell',
    tone: 'lavender',
    label: 'Chapter VI',
    title: 'The Lavender Bell',
    subtitle: 'Two rings, two wishes',
    description:
      'One ring softens what you wish to forget; the second brings back someone you long to see.',
    chapters: 5,
    duration: '9 min',
    motif: 'lavender · soft chime',
  },
  {
    id: 'blue-lantern',
    tone: 'blue',
    label: 'Chapter VII',
    title: 'Path of Blue Lanterns',
    subtitle: 'Through the dark wood',
    description:
      'Blue lanterns cross the forest. Stand before the last one—and the path finally means something.',
    chapters: 8,
    duration: '13 min',
    motif: 'blue · guiding light',
  },
  {
    id: 'pink-promise',
    tone: 'pink',
    label: 'Chapter VIII',
    title: 'A Promise to Tomorrow',
    subtitle: 'Gentle closing chapter',
    description:
      'Collect today’s small kindnesses line by line and send them forward—the softest adventure ends here.',
    chapters: 6,
    duration: '11 min',
    motif: 'pink · soft promise',
  },
]

const wishScrollParticles: WishScrollParticleSeed[] = Array.from({ length: 34 }, (_, i) => {
  const tones: PetalTone[] = ['lavender', 'blue', 'pink', 'ivory', 'gold']
  return {
    tone: tones[i % tones.length],
    x: (i * 23) % 100,
    y: (i * 17) % 100,
    size: 8 + (i % 5) * 3,
    blur: 0.3 + (i % 4) * 0.18,
    opacity: 0.2 + (i % 6) * 0.08,
    driftX: -42 + (i % 9) * 11,
    driftY: -34 + (i % 8) * 10,
    spin: -36 + (i % 10) * 8,
    scale: 0.7 + (i % 5) * 0.12,
    delay: (i % 12) * 0.18,
  }
})

type JourneyDustSeed = {
  tone: PetalTone
  x: number
  y: number
  size: number
  blur: number
  opacity: number
  driftX: number
  driftY: number
  duration: number
  delay: number
  twinkle: number
}

const journeyDust: JourneyDustSeed[] = Array.from({ length: 36 }, (_, i) => {
  const tones: PetalTone[] = ['lavender', 'blue', 'pink', 'ivory', 'gold']
  return {
    tone: tones[i % tones.length],
    x: (i * 13) % 100,
    y: (i * 19) % 100,
    size: 1.6 + (i % 6) * 1.2,
    blur: 0.25 + (i % 5) * 0.35,
    opacity: 0.18 + (i % 7) * 0.07,
    driftX: -22 + (i % 9) * 6,
    driftY: -28 + (i % 8) * 7,
    duration: 6.5 + (i % 5) * 0.9,
    delay: (i % 13) * 0.32,
    twinkle: 0.45 + (i % 6) * 0.12,
  }
})

type JourneyStarSeed = {
  x: number
  y: number
  size: number
  twinkleDelay: number
  twinkleDuration: number
  intensity: number
}

const journeyStars: JourneyStarSeed[] = Array.from({ length: 70 }, (_, i) => ({
  x: (i * 53.7) % 100,
  y: (i * 31.3) % 100,
  size: 0.8 + (i % 5) * 0.6,
  twinkleDelay: (i % 17) * 0.25,
  twinkleDuration: 2.6 + (i % 7) * 0.8,
  intensity: 0.35 + (i % 9) * 0.07,
}))

let bloomTween: gsap.core.Tween | null = null
let glowTween: gsap.core.Tween | null = null
let sparkleTween: gsap.core.Tween | null = null
let fallenBloomTween: gsap.core.Tween | null = null
let storyTextTween: gsap.core.Timeline | null = null
let petalTweens: gsap.core.Tween[] = []
let sparkTweens: gsap.core.Tween[] = []
let fallenPetalTweens: gsap.core.Tween[] = []
let transitionParticleTweens: gsap.core.Animation[] = []
let wishScrollTweens: gsap.core.Animation[] = []
let wishScrollTriggers: ScrollTrigger[] = []
let wishParticleAmbientTweens: gsap.core.Tween[] = []
let journeyDustTweens: gsap.core.Tween[] = []
let journeyMoonTween: gsap.core.Tween | null = null
let journeyBeamTween: gsap.core.Tween | null = null
let transitionTween: gsap.core.Timeline | null = null
let resizeTimer: number | null = null
let resizeHandler: (() => void) | null = null
const hasTransitioned = ref(false)
const isTransitioning = ref(false)
const isWishPage = computed(() => activePage.value === 'wish')
const isFinalPage = computed(() => activePage.value === 'final')
const isJourneyPage = computed(() => activePage.value === 'journey')
const shouldMountBook = ref(false)
const READ_JOURNEY_IDS_KEY = 'reve-read-journey-ids'
const readJourneyBookIds = ref<string[]>([])
const showReadingLogPage = ref(false)
const showDreamConstellationPage = ref(false)
const showDreamAtlasPage = ref(false)
const showFinalSilhouettePage = ref(false)
/** Volume just finished — drives the wish-sky constellation step */
const dreamSkyBookId = ref<string | null>(null)

const showAppTopbar = computed(
  () =>
    !showFinalSilhouettePage.value &&
    activePage.value !== 'journey' &&
    activePage.value !== 'book',
)

const readJourneyCount = computed(() => readJourneyBookIds.value.length)
const allJourneysRead = computed(() => readJourneyCount.value >= journeyBooks.length)

const dreamSkyBook = computed(() => {
  const id = dreamSkyBookId.value
  if (!id) {
    return null
  }
  return journeyBooks.find((b) => b.id === id) ?? null
})

const dreamSkyConstellation = computed(() => {
  const id = dreamSkyBookId.value
  if (!id) {
    return undefined
  }
  return getDreamConstellation(id)
})

const dreamSkyLineSegments = computed(() => {
  const spec = dreamSkyConstellation.value
  if (!spec) {
    return [] as {
      key: string
      x1: number
      y1: number
      x2: number
      y2: number
      len: number
    }[]
  }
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
})

const finalSilhouetteStars = [
  { x: 110, y: 28 },
  { x: 92, y: 36 },
  { x: 82, y: 52 },
  { x: 86, y: 70 },
  { x: 124, y: 36 },
  { x: 132, y: 52 },
  { x: 122, y: 70 },
  { x: 114, y: 86 },
  { x: 92, y: 96 },
  { x: 128, y: 94 },
  { x: 130, y: 40 },
  { x: 150, y: 56 },
  { x: 152, y: 78 },
  { x: 102, y: 112 },
  { x: 120, y: 112 },
  { x: 94, y: 134 },
  { x: 128, y: 134 },
  { x: 70, y: 170 },
  { x: 148, y: 170 },
  { x: 84, y: 198 },
  { x: 112, y: 206 },
  { x: 140, y: 198 },
  { x: 60, y: 130 },
  { x: 50, y: 158 },
  { x: 166, y: 128 },
  { x: 174, y: 156 },
  { x: 102, y: 238 },
  { x: 96, y: 272 },
  { x: 88, y: 288 },
  { x: 122, y: 238 },
  { x: 128, y: 272 },
  { x: 136, y: 288 },
]

const finalSilhouetteEdges: [number, number][] = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 6],
  [6, 5],
  [5, 4],
  [4, 0],
  [6, 7],
  [7, 8],
  [7, 9],
  [4, 10],
  [10, 11],
  [11, 12],
  [7, 13],
  [7, 14],
  [13, 15],
  [14, 16],
  [15, 17],
  [16, 18],
  [17, 19],
  [19, 20],
  [20, 21],
  [21, 18],
  [13, 22],
  [22, 23],
  [14, 24],
  [24, 25],
  [20, 26],
  [26, 27],
  [27, 28],
  [20, 29],
  [29, 30],
  [30, 31],
]

const finalSilhouetteLineSegments = computed(() =>
  finalSilhouetteEdges
    .map(([a, b], i) => {
      const p = finalSilhouetteStars[a]
      const q = finalSilhouetteStars[b]
      if (!p || !q) {
        return null
      }
      const len = Math.max(0.01, Math.hypot(q.x - p.x, q.y - p.y))
      return {
        key: `final-silhouette-${a}-${b}-${i}`,
        x1: p.x,
        y1: p.y,
        x2: q.x,
        y2: q.y,
        len,
      }
    })
    .filter((seg): seg is { key: string; x1: number; y1: number; x2: number; y2: number; len: number } => Boolean(seg)),
)

function loadReadJourneyIds(): void {
  try {
    const raw = localStorage.getItem(READ_JOURNEY_IDS_KEY)
    if (!raw) {
      return
    }
    const parsed = JSON.parse(raw) as unknown
    if (Array.isArray(parsed)) {
      readJourneyBookIds.value = parsed.filter((x): x is string => typeof x === 'string')
    }
  } catch {
    /* ignore */
  }
}

function persistReadJourneyIds(): void {
  try {
    localStorage.setItem(READ_JOURNEY_IDS_KEY, JSON.stringify(readJourneyBookIds.value))
  } catch {
    /* ignore */
  }
}

function markJourneyBookRead(id: string): void {
  if (!readJourneyBookIds.value.includes(id)) {
    readJourneyBookIds.value = [...readJourneyBookIds.value, id]
    persistReadJourneyIds()
  }
}

function isJourneyBookRead(id: string): boolean {
  return readJourneyBookIds.value.includes(id)
}

function atlasSegments(bookId: string) {
  return getConstellationLineSegments(getDreamConstellation(bookId))
}

function atlasStars(bookId: string) {
  return getDreamConstellation(bookId).stars
}

function atlasGroupTransform(index: number): string {
  return getAtlasGroupTransform(index)
}

function animateDreamAtlasEntrance(): void {
  gsap.fromTo(
    '.dream-atlas-inner',
    { autoAlpha: 0, y: 18 },
    { autoAlpha: 1, y: 0, duration: 0.62, ease: 'power2.out' },
  )

  gsap.fromTo(
    '.dream-atlas-caption > *',
    { autoAlpha: 0, y: 8 },
    {
      autoAlpha: 1,
      y: 0,
      duration: 0.48,
      stagger: 0.08,
      ease: 'power2.out',
      delay: 0.28,
    },
  )

  const latestId = dreamSkyBookId.value
  const orderedReadIds = journeyBooks
    .map((b) => b.id)
    .filter((id) => readJourneyBookIds.value.includes(id))
    .filter((id) => id !== latestId)
  if (latestId && readJourneyBookIds.value.includes(latestId)) {
    orderedReadIds.push(latestId)
  }

  orderedReadIds.forEach((bookId, gi) => {
    const group = document.querySelector<SVGGElement>(
      `.dream-atlas-group[data-book-id="${bookId}"]`,
    )
    if (!group) {
      return
    }
    const lines = group.querySelectorAll<SVGLineElement>('.dream-atlas-lit-line')
    const stars = group.querySelectorAll<SVGCircleElement>('.dream-atlas-lit-star')
    const baseDelay = 0.75 + gi * 0.26

    lines.forEach((lineEl, i) => {
      const len = Number(lineEl.dataset.len ?? 0)
      gsap.fromTo(
        lineEl,
        { strokeDashoffset: len },
        {
          strokeDashoffset: 0,
          duration: 0.7,
          ease: 'power2.inOut',
          delay: baseDelay + i * 0.032,
        },
      )
    })

    gsap.fromTo(
      stars,
      { scale: 0, opacity: 0 },
      {
        scale: 1,
        opacity: 1,
        duration: 0.36,
        stagger: 0.04,
        ease: 'back.out(2.1)',
        delay: baseDelay + 0.18,
      },
    )
  })
}

function animateFinalSilhouetteEntrance(): void {
  gsap.fromTo(
    '.final-silhouette-inner',
    { autoAlpha: 0, y: 18 },
    { autoAlpha: 1, y: 0, duration: 0.72, ease: 'power3.out' },
  )

  gsap.fromTo(
    '.final-silhouette-figure',
    { autoAlpha: 0, scale: 0.98, y: 12 },
    { autoAlpha: 1, scale: 1, y: 0, duration: 0.9, ease: 'power3.out', delay: 0.1 },
  )

  gsap.fromTo(
    '.final-silhouette-panel > *',
    { autoAlpha: 0, y: 10 },
    {
      autoAlpha: 1,
      y: 0,
      duration: 0.5,
      stagger: 0.08,
      ease: 'power2.out',
      delay: 0.5,
    },
  )
}

function animateDreamConstellationEntrance(): void {
  gsap.fromTo(
    '.dream-sky-inner',
    { autoAlpha: 0, y: 20 },
    { autoAlpha: 1, y: 0, duration: 0.78, ease: 'power3.out' },
  )

  const lineEls = document.querySelectorAll<SVGLineElement>('.dream-line')
  lineEls.forEach((lineEl, i) => {
    const len = Number(lineEl.dataset.len ?? 0)
    gsap.fromTo(
      lineEl,
      { strokeDashoffset: len },
      {
        strokeDashoffset: 0,
        duration: 1.15,
        ease: 'power2.inOut',
        delay: 0.12 + i * 0.055,
      },
    )
  })

  gsap.fromTo(
    '.dream-star',
    { scale: 0, opacity: 0 },
    {
      scale: 1,
      opacity: 1,
      duration: 0.42,
      stagger: 0.065,
      ease: 'back.out(2.2)',
      delay: 0.18,
    },
  )
  gsap.fromTo(
    '.dream-sky-caption-block > *',
    { autoAlpha: 0, y: 10 },
    {
      autoAlpha: 1,
      y: 0,
      duration: 0.52,
      stagger: 0.09,
      ease: 'power2.out',
      delay: 0.62,
    },
  )
}

function animateReadingLogEntrance(): void {
  gsap.fromTo(
    '.reading-log-shelf-inner',
    { autoAlpha: 0, y: 28 },
    { autoAlpha: 1, y: 0, duration: 0.72, ease: 'power3.out' },
  )
  gsap.fromTo(
    '.reading-log-slot',
    { autoAlpha: 0, x: -14 },
    {
      autoAlpha: 1,
      x: 0,
      duration: 0.48,
      stagger: 0.065,
      ease: 'power2.out',
      delay: 0.08,
    },
  )
  gsap.fromTo(
    '.reading-log-slot.is-read .reading-log-title',
    { clipPath: 'inset(0 100% 0 0)' },
    {
      clipPath: 'inset(0 0% 0 0)',
      duration: 0.58,
      stagger: 0.085,
      ease: 'power2.out',
      delay: 0.38,
    },
  )
  gsap.fromTo(
    '.reading-log-slot.is-read .reading-log-ink',
    { scaleX: 0 },
    {
      scaleX: 1,
      duration: 0.45,
      stagger: 0.085,
      ease: 'power2.out',
      delay: 0.42,
    },
  )
}

const selectedWishCard = computed(() => wishStoryCards[selectedWishCardIndex.value])
const journeyActiveIndex = ref(0)
const selectedJourneyBook = computed(() => journeyBooks[journeyActiveIndex.value])
let journeyPointerActive = false
let journeyPointerStartX = 0
let journeyPointerLastX = 0
let journeyPointerId: number | null = null
let journeyWheelLockUntil = 0
let journeyKeyHandler: ((event: KeyboardEvent) => void) | null = null
let journeyDragOffset = 0
let journeyDragRaf: number | null = null
let journeyDragDelta = 0

const setPetalRef = (el: Element | ComponentPublicInstance | null): void => {
  if (el instanceof HTMLElement) {
    petalRefs.value.push(el)
  }
}

const setSparkRef = (el: Element | ComponentPublicInstance | null): void => {
  if (el instanceof HTMLElement) {
    sparkRefs.value.push(el)
  }
}

const setFallenRef = (el: Element | ComponentPublicInstance | null): void => {
  if (el instanceof HTMLElement) {
    fallenRefs.value.push(el)
  }
}

const setTransitionParticleRef = (el: Element | ComponentPublicInstance | null): void => {
  if (el instanceof HTMLElement) {
    transitionParticleRefs.value.push(el)
  }
}

const setWishParticleRef = (el: Element | ComponentPublicInstance | null): void => {
  if (el instanceof HTMLElement) {
    wishParticleRefs.value.push(el)
  }
}

const setJourneyCardRef = (el: Element | ComponentPublicInstance | null): void => {
  if (el instanceof HTMLElement) {
    journeyCardRefs.value.push(el)
  }
}

const setJourneyDustRef = (el: Element | ComponentPublicInstance | null): void => {
  if (el instanceof HTMLElement) {
    journeyDustRefs.value.push(el)
  }
}

const getSignatureStrokeColor = (): string => {
  const rootStyle = getComputedStyle(document.documentElement)
  const headingTone = rootStyle.getPropertyValue('--text-h').trim()

  return headingTone || 'rgba(95, 84, 122, 0.92)'
}

const configureSignatureBrush = (ctx: CanvasRenderingContext2D): void => {
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.lineWidth = signatureLastWidth
  ctx.strokeStyle = getSignatureStrokeColor()
  ctx.shadowBlur = 1.4
  ctx.shadowColor = 'rgba(255, 232, 163, 0.24)'
}

const getSignatureStrokeWidth = (previousPoint: SignaturePoint, currentPoint: SignaturePoint): number => {
  const dx = currentPoint.x - previousPoint.x
  const dy = currentPoint.y - previousPoint.y
  const distance = Math.sqrt(dx * dx + dy * dy)
  const deltaTime = Math.max(8, currentPoint.time - previousPoint.time)
  const speed = distance / deltaTime
  const pressure = currentPoint.pressure > 0 ? currentPoint.pressure : 0.5

  const speedFactor = Math.max(0, Math.min(1, speed / 1.35))
  const widthBySpeed = 3.5 - speedFactor * 2.2
  const widthByPressure = 1.8 + pressure * 1.8

  return widthBySpeed * 0.68 + widthByPressure * 0.32
}

const resizeSignatureCanvas = (): void => {
  const canvas = signatureCanvasRef.value
  if (!canvas) {
    return
  }

  const rect = canvas.getBoundingClientRect()
  if (rect.width <= 0 || rect.height <= 0) {
    return
  }

  const ratio = Math.max(window.devicePixelRatio || 1, 1)
  const targetWidth = Math.floor(rect.width * ratio)
  const targetHeight = Math.floor(rect.height * ratio)

  if (canvas.width === targetWidth && canvas.height === targetHeight) {
    return
  }

  const snapshot = hasSignature.value && canvas.width > 0 && canvas.height > 0 ? canvas.toDataURL() : null

  canvas.width = targetWidth
  canvas.height = targetHeight
  signatureScale = ratio

  const ctx = canvas.getContext('2d')
  if (!ctx) {
    return
  }

  ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
  configureSignatureBrush(ctx)

  if (snapshot) {
    const image = new Image()
    image.onload = () => {
      ctx.drawImage(image, 0, 0, rect.width, rect.height)
      configureSignatureBrush(ctx)
    }
    image.src = snapshot
  }
}

const getSignaturePoint = (event: PointerEvent): SignaturePoint | null => {
  const canvas = signatureCanvasRef.value
  if (!canvas) {
    return null
  }

  const rect = canvas.getBoundingClientRect()
  return {
    x: event.clientX - rect.left,
    y: event.clientY - rect.top,
    pressure: event.pressure,
    time: event.timeStamp,
  }
}

const startSignature = (event: PointerEvent): void => {
  const canvas = signatureCanvasRef.value
  if (!canvas) {
    return
  }

  resizeSignatureCanvas()

  const ctx = canvas.getContext('2d')
  const point = getSignaturePoint(event)
  if (!ctx || !point) {
    return
  }

  isSigning.value = true
  hasSignature.value = true
  signatureLastPoint = point
  signatureLastMidPoint = { x: point.x, y: point.y }
  signatureLastWidth = 2.35
  configureSignatureBrush(ctx)

  ctx.beginPath()
  ctx.moveTo(point.x, point.y)
  ctx.lineTo(point.x, point.y)
  ctx.stroke()

  canvas.setPointerCapture(event.pointerId)
  event.preventDefault()
}

const drawSignature = (event: PointerEvent): void => {
  if (!isSigning.value) {
    return
  }

  const canvas = signatureCanvasRef.value
  const ctx = canvas?.getContext('2d')
  const point = getSignaturePoint(event)
  if (!canvas || !ctx || !point || !signatureLastPoint) {
    return
  }

  const midPoint = {
    x: (signatureLastPoint.x + point.x) / 2,
    y: (signatureLastPoint.y + point.y) / 2,
  }
  const nextWidth = getSignatureStrokeWidth(signatureLastPoint, point)
  signatureLastWidth = signatureLastWidth * 0.35 + nextWidth * 0.65

  ctx.beginPath()
  ctx.lineWidth = signatureLastWidth
  if (signatureLastMidPoint) {
    ctx.moveTo(signatureLastMidPoint.x, signatureLastMidPoint.y)
    ctx.quadraticCurveTo(signatureLastPoint.x, signatureLastPoint.y, midPoint.x, midPoint.y)
  } else {
    ctx.moveTo(signatureLastPoint.x, signatureLastPoint.y)
    ctx.lineTo(point.x, point.y)
  }
  ctx.stroke()

  signatureLastPoint = point
  signatureLastMidPoint = midPoint
  event.preventDefault()
}

const stopSignature = (event: PointerEvent): void => {
  const canvas = signatureCanvasRef.value
  if (!canvas) {
    return
  }

  isSigning.value = false
  signatureLastPoint = null
  signatureLastMidPoint = null

  if (canvas.hasPointerCapture(event.pointerId)) {
    canvas.releasePointerCapture(event.pointerId)
  }
}

const clearSignature = (): void => {
  const canvas = signatureCanvasRef.value
  const ctx = canvas?.getContext('2d')
  if (!canvas || !ctx) {
    return
  }

  ctx.clearRect(0, 0, canvas.width / signatureScale, canvas.height / signatureScale)
  signatureLastWidth = 2.35
  configureSignatureBrush(ctx)
  hasSignature.value = false
  recognizedSignatureText.value = ''
  signatureConfidence.value = 0
  signatureProgressMessage.value = ''
  signatureLastPoint = null
  signatureLastMidPoint = null
}

const toProfileName = (recognized: string): string => {
  if (!recognized || recognized === 'UNREADABLE') {
    return 'UNKNOWN'
  }

  return recognized
}

const handleRecognizerProgress = (progress: RecognitionProgress): void => {
  signatureProgressMessage.value = progress.message
}

const toggleMockRecognizer = (enabled = undefined as boolean | undefined): void => {
  // toggle or set explicitly
  if (typeof enabled === 'boolean') {
    mockRecognizerEnabled.value = enabled
  } else {
    mockRecognizerEnabled.value = !mockRecognizerEnabled.value
  }
  // expose to global so recognizer can detect it
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  if (typeof window !== 'undefined') window.__REVE_MOCK_RECOGNIZER = mockRecognizerEnabled.value
}

const onMockRecognizerChange = (event: Event): void => {
  const input = event.target
  if (!(input instanceof HTMLInputElement)) {
    return
  }
  toggleMockRecognizer(input.checked)
}

const loadRecognizer = async (): Promise<void> => {
  try {
    recognizerLoaded.value = false
    await warmUpRecognizer(handleRecognizerProgress)
    recognizerLoaded.value = true
    signatureProgressMessage.value = 'Recognizer warmed up'
  } catch (e) {
    signatureProgressMessage.value = 'Recognizer failed to load'
    recognizerLoaded.value = false
  }
}

const clearAnimations = (): void => {
  bloomTween?.kill()
  glowTween?.kill()
  sparkleTween?.kill()
  fallenBloomTween?.kill()
  storyTextTween?.kill()
  transitionTween?.kill()
  bloomTween = null
  glowTween = null
  sparkleTween = null
  fallenBloomTween = null
  storyTextTween = null
  transitionTween = null
  petalTweens.forEach((tween) => tween.kill())
  petalTweens = []
  sparkTweens.forEach((tween) => tween.kill())
  sparkTweens = []
  fallenPetalTweens.forEach((tween) => tween.kill())
  fallenPetalTweens = []
  transitionParticleTweens.forEach((animation) => animation.kill())
  transitionParticleTweens = []
  wishScrollTweens.forEach((animation) => animation.kill())
  wishScrollTweens = []
  wishScrollTriggers.forEach((trigger) => trigger.kill())
  wishScrollTriggers = []
  wishParticleAmbientTweens.forEach((tween) => tween.kill())
  wishParticleAmbientTweens = []
  journeyDustTweens.forEach((tween) => tween.kill())
  journeyDustTweens = []
  journeyMoonTween?.kill()
  journeyMoonTween = null
  journeyBeamTween?.kill()
  journeyBeamTween = null
}

const selectWishCard = (index: number): void => {
  if (index === selectedWishCardIndex.value) {
    return
  }

  selectedWishCardIndex.value = index

  gsap.fromTo(
    '.wish-focus',
    { autoAlpha: 0, y: 14 },
    {
      autoAlpha: 1,
      y: 0,
      duration: 0.45,
      stagger: 0.05,
      ease: 'power2.out',
      clearProps: 'transform',
    },
  )
}

const setupWishScrollAnimations = (): void => {
  const scroller = wishScrollRef.value
  if (!scroller) {
    return
  }

  wishScrollTweens.forEach((animation) => animation.kill())
  wishScrollTweens = []
  wishScrollTriggers.forEach((trigger) => trigger.kill())
  wishScrollTriggers = []
  wishParticleAmbientTweens.forEach((tween) => tween.kill())
  wishParticleAmbientTweens = []

  if (wishParticleRefs.value.length > 0) {
    gsap.set(wishParticleRefs.value, {
      autoAlpha: (index: number) => wishScrollParticles[index].opacity,
      xPercent: -50,
      yPercent: -50,
      scale: (index: number) => wishScrollParticles[index].scale,
      rotate: (index: number) => wishScrollParticles[index].spin,
    })

    wishParticleRefs.value.forEach((particle, index) => {
      const seed = wishScrollParticles[index]

      const ambientTween = gsap.to(particle, {
        x: `+=${seed.driftX * 0.5}`,
        y: `+=${seed.driftY * 0.45}`,
        rotate: `+=${seed.spin}`,
        duration: 5.8 + (index % 6) * 0.5,
        delay: seed.delay,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      })
      wishParticleAmbientTweens.push(ambientTween)

      const scrollParticleTween = gsap.to(particle, {
        x: `+=${seed.driftX * 1.65}`,
        y: `+=${seed.driftY * -1.55}`,
        rotate: `+=${seed.spin * 1.4}`,
        autoAlpha: Math.min(0.92, seed.opacity + 0.24),
        ease: 'none',
        scrollTrigger: {
          trigger: '.wish-page',
          scroller,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 1,
        },
      })

      wishScrollTweens.push(scrollParticleTween)
      if (scrollParticleTween.scrollTrigger) {
        wishScrollTriggers.push(scrollParticleTween.scrollTrigger)
      }
    })
  }

  const revealBlocks = gsap.utils.toArray<HTMLElement>('.wish-block:not(.wish-signature-hero)')

  gsap.set(revealBlocks, {
    autoAlpha: 0,
    y: 64,
  })

  revealBlocks.forEach((block, index) => {
    const tween = gsap.to(block, {
      autoAlpha: 1,
      y: 0,
      duration: 0.9,
      delay: index * 0.04,
      ease: 'power3.out',
      scrollTrigger: {
        trigger: block,
        scroller,
        start: 'top 82%',
        toggleActions: 'play none none reverse',
      },
    })

    wishScrollTweens.push(tween)
    if (tween.scrollTrigger) {
      wishScrollTriggers.push(tween.scrollTrigger)
    }
  })

  const cards = gsap.utils.toArray<HTMLElement>('.wish-card')
  if (cards.length > 0) {
    const cardTween = gsap.fromTo(
      cards,
      { autoAlpha: 0, y: 30, scale: 0.96 },
      {
        autoAlpha: 1,
        y: 0,
        scale: 1,
        stagger: 0.12,
        duration: 0.78,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: '.wish-story-grid',
          scroller,
          start: 'top 78%',
          toggleActions: 'play none none reverse',
        },
      },
    )

    wishScrollTweens.push(cardTween)
    if (cardTween.scrollTrigger) {
      wishScrollTriggers.push(cardTween.scrollTrigger)
    }
  }

  const heroTween = gsap.to('.wish-signature-hero', {
    yPercent: -6,
    ease: 'none',
    scrollTrigger: {
      trigger: '.wish-page',
      scroller,
      start: 'top top',
      end: '+=460',
      scrub: 0.9,
    },
  })
  wishScrollTweens.push(heroTween)
  if (heroTween.scrollTrigger) {
    wishScrollTriggers.push(heroTween.scrollTrigger)
  }

  const orbOneTween = gsap.to('.wish-aurora-orb-one', {
    yPercent: -22,
    xPercent: 6,
    ease: 'none',
    scrollTrigger: {
      trigger: '.wish-page',
      scroller,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 1,
    },
  })
  wishScrollTweens.push(orbOneTween)
  if (orbOneTween.scrollTrigger) {
    wishScrollTriggers.push(orbOneTween.scrollTrigger)
  }

  const orbTwoTween = gsap.to('.wish-aurora-orb-two', {
    yPercent: -12,
    xPercent: -4,
    ease: 'none',
    scrollTrigger: {
      trigger: '.wish-page',
      scroller,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.8,
    },
  })
  wishScrollTweens.push(orbTwoTween)
  if (orbTwoTween.scrollTrigger) {
    wishScrollTriggers.push(orbTwoTween.scrollTrigger)
  }

  const orbThreeTween = gsap.to('.wish-aurora-orb-three', {
    yPercent: 16,
    xPercent: 4,
    ease: 'none',
    scrollTrigger: {
      trigger: '.wish-page',
      scroller,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 1.1,
    },
  })
  wishScrollTweens.push(orbThreeTween)
  if (orbThreeTween.scrollTrigger) {
    wishScrollTriggers.push(orbThreeTween.scrollTrigger)
  }

  const sheenTween = gsap.to('.wish-petal-sheen', {
    opacity: 0.35,
    ease: 'none',
    scrollTrigger: {
      trigger: '.wish-page',
      scroller,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 1,
    },
  })
  wishScrollTweens.push(sheenTween)
  if (sheenTween.scrollTrigger) {
    wishScrollTriggers.push(sheenTween.scrollTrigger)
  }

  ScrollTrigger.refresh()
}

const layoutJourneyCards = (animated = true, dragOffset = 0): void => {
  const cards = journeyCardRefs.value
  const total = cards.length
  if (total === 0) {
    return
  }

  const center = journeyActiveIndex.value + dragOffset
  const focusIndex = Math.round(center)
  const stageWidth = journeyStageRef.value?.getBoundingClientRect().width ?? 960
  const spread = Math.min(220, Math.max(150, stageWidth / 5.6))

  cards.forEach((card, i) => {
    let offset = i - center
    if (offset > total / 2) offset -= total
    if (offset < -total / 2) offset += total

    const absOffset = Math.abs(offset)
    const visible = absOffset <= 3
    const x = offset * spread
    const scale = Math.max(0.5, 1 - absOffset * 0.14)
    const opacity = visible ? Math.max(0.04, 1 - absOffset * 0.28) : 0
    const rotateY = offset * -16
    const z = 200 - absOffset * 10

    // Avoid animated filter blur (full reraster each frame); depth reads from scale + opacity only.
    const motion: gsap.TweenVars = {
      xPercent: -50,
      yPercent: -50,
      x,
      scale,
      opacity,
      rotateY,
      zIndex: z,
      pointerEvents: i === focusIndex ? 'auto' : 'none',
      force3D: true,
    }

    if (animated) {
      gsap.to(card, {
        ...motion,
        overwrite: 'auto',
        duration: 0.55,
        ease: 'power2.out',
      })
    } else {
      gsap.set(card, motion)
    }
  })
}

const journeyGoTo = (index: number, animated = true): void => {
  const total = journeyCardRefs.value.length
  if (total === 0) {
    return
  }
  journeyActiveIndex.value = ((index % total) + total) % total
  layoutJourneyCards(animated)
}

const journeyNext = (): void => {
  if (isTransitioning.value) return
  journeyGoTo(journeyActiveIndex.value + 1)
}

const journeyPrev = (): void => {
  if (isTransitioning.value) return
  journeyGoTo(journeyActiveIndex.value - 1)
}

const handleJourneyPointerDown = (event: PointerEvent): void => {
  if (isTransitioning.value || !journeyStageRef.value) return
  journeyPointerActive = true
  journeyPointerStartX = event.clientX
  journeyPointerLastX = event.clientX
  journeyDragDelta = 0
  journeyPointerId = event.pointerId
  journeyStageRef.value.setPointerCapture(event.pointerId)
}

const handleJourneyPointerMove = (event: PointerEvent): void => {
  if (!journeyPointerActive) return
  journeyPointerLastX = event.clientX
  journeyDragDelta = journeyPointerLastX - journeyPointerStartX

  if (journeyDragRaf !== null) {
    return
  }
  journeyDragRaf = window.requestAnimationFrame(() => {
    journeyDragRaf = null
    if (!journeyPointerActive) return

    const stageWidth = journeyStageRef.value?.getBoundingClientRect().width ?? 960
    const step = Math.max(60, Math.min(160, stageWidth / 8))
    const drag = Math.max(-1.5, Math.min(1.5, -journeyDragDelta / step))
    journeyDragOffset = drag
    layoutJourneyCards(false, journeyDragOffset)
  })
}

const handleJourneyPointerUp = (event: PointerEvent): void => {
  if (!journeyPointerActive) return
  const stage = journeyStageRef.value
  const total = journeyCardRefs.value.length
  const delta = journeyDragDelta

  journeyPointerActive = false
  if (stage && journeyPointerId !== null && stage.hasPointerCapture(journeyPointerId)) {
    stage.releasePointerCapture(journeyPointerId)
  }
  journeyPointerId = null
  journeyDragDelta = 0

  if (journeyDragRaf !== null) {
    window.cancelAnimationFrame(journeyDragRaf)
    journeyDragRaf = null
  }

  if (total === 0) return

  const stageWidth = stage?.getBoundingClientRect().width ?? 960
  const step = Math.max(60, Math.min(160, stageWidth / 8))

  if (Math.abs(delta) < 24) {
    journeyDragOffset = 0
    layoutJourneyCards(true)
    return
  }

  const stepsRaw = Math.round(-delta / step)
  const steps = Math.max(-3, Math.min(3, stepsRaw))
  if (steps === 0) {
    journeyDragOffset = 0
    journeyGoTo(journeyActiveIndex.value + (delta < 0 ? 1 : -1))
  } else {
    journeyDragOffset = 0
    journeyGoTo(journeyActiveIndex.value + steps)
  }
  void event
}

const handleJourneyWheel = (event: WheelEvent): void => {
  if (!isJourneyPage.value) return
  // On the journey carousel, wheel adjusts selection—not page scroll.
  event.preventDefault()
  event.stopPropagation()
  if (isTransitioning.value) return

  const now = performance.now()
  if (now < journeyWheelLockUntil) return

  const delta = event.deltaX !== 0 ? event.deltaX : event.deltaY
  if (Math.abs(delta) < 4) return

  journeyWheelLockUntil = now + 320
  journeyGoTo(journeyActiveIndex.value + (delta > 0 ? 1 : -1))
}

const selectJourneyCard = (index: number): void => {
  if (isTransitioning.value) return
  if (index === journeyActiveIndex.value) {
    if (!journeyStageRef.value) return
    gsap.fromTo(
      journeyCardRefs.value[index],
      { scale: 0.94 },
      { scale: 1, duration: 0.5, ease: 'back.out(1.6)' },
    )
    return
  }
  journeyGoTo(index)
}

const prepareJourneyScene = (): void => {
  layoutJourneyCards(false)
}

/** Keep flower / wish copy from bleeding through during journey transitions. */
const concealUnderlyingScenes = (): void => {
  storyTextTween?.pause(0)
  gsap.set('.story-text', { autoAlpha: 0 })
  gsap.set('.petal-scene', { autoAlpha: 0 })
  gsap.set('.wish-scene', { autoAlpha: 0 })
  gsap.set('.final-scene', { autoAlpha: 0 })
}

const startJourneyScene = (): void => {
  if (!journeySceneRef.value) return

  concealUnderlyingScenes()
  prepareJourneyScene()

  gsap.set('.journey-shell', {
    autoAlpha: 1,
    y: 0,
  })

  if (journeyScrollRef.value) {
    journeyScrollRef.value.scrollTop = 0
  }

  gsap.fromTo(
    '.journey-aurora-orb',
    { autoAlpha: 0, scale: 0.85 },
    { autoAlpha: 1, scale: 1, duration: 1.6, stagger: 0.18, ease: 'sine.out' },
  )

  gsap.fromTo(
    '.journey-meta > *, .journey-controls > *',
    { autoAlpha: 0, y: 18 },
    { autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.06, ease: 'power2.out', delay: 0.18 },
  )

  gsap.fromTo(
    '.journey-moon',
    { autoAlpha: 0, scale: 0.7, y: -24 },
    { autoAlpha: 1, scale: 1, y: 0, duration: 1.8, ease: 'sine.out' },
  )

  gsap.fromTo(
    '.journey-light-beam',
    { autoAlpha: 0, scaleY: 0.6 },
    { autoAlpha: 1, scaleY: 1, duration: 1.6, ease: 'sine.out', delay: 0.4 },
  )

  gsap.fromTo(
    '.journey-pedestal',
    { autoAlpha: 0, scale: 0.85 },
    { autoAlpha: 1, scale: 1, duration: 1.4, ease: 'sine.out', delay: 0.55 },
  )

  // Moon glow breathing loop
  journeyMoonTween?.kill()
  journeyMoonTween = gsap.to('.journey-moon-glow', {
    scale: 1.08,
    opacity: 0.95,
    duration: 4.2,
    repeat: -1,
    yoyo: true,
    ease: 'sine.inOut',
  })

  // Light beam drift
  journeyBeamTween?.kill()
  journeyBeamTween = gsap.to('.journey-light-beam', {
    opacity: 0.62,
    scaleY: 1.06,
    duration: 5.4,
    repeat: -1,
    yoyo: true,
    ease: 'sine.inOut',
  })

  // Dust motes ambient drift
  journeyDustTweens.forEach((tween) => tween.kill())
  journeyDustTweens = []

  if (journeyDustRefs.value.length > 0) {
    gsap.set(journeyDustRefs.value, {
      autoAlpha: (index: number) => journeyDust[index].opacity,
      xPercent: -50,
      yPercent: -50,
    })

    journeyDustRefs.value.forEach((dust, index) => {
      const seed = journeyDust[index]

      const driftTween = gsap.to(dust, {
        x: `+=${seed.driftX}`,
        y: `+=${seed.driftY}`,
        duration: seed.duration,
        delay: seed.delay,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      })
      journeyDustTweens.push(driftTween)

      const twinkleTween = gsap.to(dust, {
        autoAlpha: Math.min(0.95, seed.opacity + seed.twinkle),
        duration: 1.6 + (index % 5) * 0.4,
        delay: seed.delay * 0.5,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      })
      journeyDustTweens.push(twinkleTween)
    })
  }

  // Star twinkle stays on CSS (no GSAP tweens → lighter CPU)
}

const prepareFlowerScene = (): void => {
  if (!stageRef.value) {
    return
  }

  gsap.set('.petal-scene', {
    autoAlpha: 1,
    scale: 1,
    filter: 'blur(0px)',
  })
  gsap.set('.wish-scene', {
    autoAlpha: 0,
    scale: 1.08,
    filter: 'blur(12px)',
  })
  gsap.set('.final-scene', {
    autoAlpha: 0,
    scale: 0.96,
    yPercent: 18,
    rotateX: -12,
    filter: 'blur(14px)',
  })
  gsap.set('.journey-scene', {
    autoAlpha: 0,
    scale: 1.06,
    yPercent: 8,
    filter: 'blur(16px)',
  })
  gsap.set('.book-scene', {
    autoAlpha: 0,
    scale: 1.04,
    yPercent: 6,
    filter: 'blur(14px)',
  })
}

const triggerTransitionParticles = (): void => {
  if (!stageRef.value || transitionParticleRefs.value.length === 0) {
    return
  }

  const { width, height } = stageRef.value.getBoundingClientRect()
  const burstRadius = Math.max(width, height) * 0.36 + 104

  transitionParticleRefs.value.forEach((particle, index) => {
    const seed = transitionParticles[index]
    const travelX = Math.cos(seed.angle) * (burstRadius + seed.radius * 0.35)
    const travelY = Math.sin(seed.angle) * (burstRadius + seed.radius * 0.35) - height * 0.06

    gsap.set(particle, {
      x: 0,
      y: 0,
      rotate: gsap.utils.random(-28, 28),
      scale: 0.15,
      autoAlpha: 0,
    })

    const animation = gsap
      .timeline({ defaults: { ease: 'power3.out' } })
      .to(particle, {
        autoAlpha: 1,
        x: travelX * 0.38,
        y: travelY * 0.38,
        rotate: `+=${seed.spin * 0.24}`,
        scale: 1,
        duration: 0.28,
        delay: seed.delay,
      })
      .to(
        particle,
        {
          x: travelX,
          y: travelY,
          rotate: `+=${seed.spin}`,
          scale: 0.62,
          autoAlpha: 0,
          duration: 0.62,
          ease: 'power2.in',
        },
        0.2,
      )

    transitionParticleTweens.push(animation)
  })
}

const startPetalScene = (): void => {
  if (
    !stageRef.value ||
    petalRefs.value.length === 0 ||
    sparkRefs.value.length === 0 ||
    fallenRefs.value.length === 0
  ) {
    return
  }

  clearAnimations()
  prepareFlowerScene()

  const { width, height } = stageRef.value.getBoundingClientRect()

  bloomTween = gsap.fromTo(
    '.flower-crest',
    { scale: 0.35, opacity: 0, rotate: -12 },
    {
      scale: 1,
      opacity: 1,
      rotate: 0,
      duration: 1.6,
      ease: 'back.out(1.7)',
    },
  )

  glowTween = gsap.to('.flower-aura', {
    scale: 1.09,
    opacity: 0.84,
    duration: 2.6,
    repeat: -1,
    yoyo: true,
    ease: 'sine.inOut',
  })

  sparkleTween = gsap.to('.flower-aura', {
    boxShadow: '0 0 34px rgba(255, 232, 163, 0.42), 0 0 80px rgba(200, 182, 226, 0.18)',
    duration: 3.2,
    repeat: -1,
    yoyo: true,
    ease: 'sine.inOut',
  })

  fallenBloomTween = gsap.fromTo(
    '.fallen-petal',
    { autoAlpha: 0, y: 12, scale: 0.85 },
    {
      autoAlpha: (index: number) => fallenPetals[index].opacity,
      y: 0,
      scale: (index: number) => fallenPetals[index].scale,
      duration: 3.2,
      delay: (index: number) => fallenPetals[index].delay,
      stagger: 0.05,
      ease: 'sine.out',
    },
  )

  fallenRefs.value.forEach((fallen, index) => {
    fallenPetalTweens.push(
      gsap.to(fallen, {
        y: `+=${(index % 3) - 1}`,
        rotate: `+=${(index % 2 === 0 ? 1 : -1) * 2}`,
        opacity: Math.max(0.08, fallenPetals[index].opacity - 0.04),
        duration: 2.4 + (index % 5) * 0.2,
        delay: fallenPetals[index].delay,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      }),
    )
  })

  gsap.set('.story-text-left', { autoAlpha: 0, x: -18, y: 8 })
  gsap.set('.story-text-right', { autoAlpha: 0, x: 18, y: 8 })

  storyTextTween = gsap
    .timeline({
      defaults: { ease: 'power2.out' },
      repeat: -1,
      repeatDelay: 0.35,
    })
    .to('.story-text-left', {
      autoAlpha: 1,
      x: 0,
      y: 0,
      rotate: -7,
      duration: 0.9,
    })
    .to('.story-text-left', {
      autoAlpha: 1,
      duration: 1.6,
    })
    .to('.story-text-left', {
      autoAlpha: 0,
      y: -10,
      rotate: -9,
      duration: 0.7,
      ease: 'sine.in',
    })
    .to('.story-text-right', {
      autoAlpha: 1,
      x: 0,
      y: 0,
      rotate: -7,
      duration: 0.9,
    })
    .to('.story-text-right', {
      autoAlpha: 1,
      duration: 1.3,
    })
    .to('.story-text-right', {
      autoAlpha: 0,
      y: -8,
      rotate: -9,
      duration: 0.6,
      ease: 'sine.in',
    })

  petalRefs.value.forEach((petal, index) => {
    const seed = petals[index]
    const startX = gsap.utils.random(-width * 0.45, width * 0.45)
    const startY = gsap.utils.random(-height * 0.95, -40)
    const swirl = seed.drift + gsap.utils.random(-60, 60)

    gsap.set(petal, {
      x: startX,
      y: startY,
      rotate: gsap.utils.random(-20, 20),
      opacity: gsap.utils.random(0.35, 0.8),
    })

    const tween = gsap.to(petal, {
      y: height + 140,
      x: `+=${swirl}`,
      rotate: `+=${gsap.utils.random(130, 260)}`,
      duration: seed.duration,
      delay: seed.delay,
      repeat: -1,
      ease: 'none',
      onRepeat: () => {
        gsap.set(petal, {
          x: gsap.utils.random(-width * 0.48, width * 0.48),
          y: gsap.utils.random(-height * 0.95, -50),
          opacity: gsap.utils.random(0.32, 0.82),
          rotate: gsap.utils.random(-24, 24),
        })
      },
    })

    petalTweens.push(tween)
  })

  sparkRefs.value.forEach((spark, index) => {
    const seed = sparks[index]
    const offsetX = Math.cos(seed.angle) * seed.radius
    const offsetY = Math.sin(seed.angle) * seed.radius

    gsap.set(spark, {
      x: offsetX,
      y: offsetY,
      scale: gsap.utils.random(0.6, 1.1),
      opacity: gsap.utils.random(0.24, 0.86),
    })

    sparkTweens.push(
      gsap.to(spark, {
        x: offsetX + gsap.utils.random(-10, 10),
        y: offsetY + gsap.utils.random(-10, 10),
        scale: gsap.utils.random(0.9, 1.6),
        opacity: gsap.utils.random(0.5, 1),
        rotation: gsap.utils.random(-24, 24),
        duration: 1.6 + (index % 4) * 0.2,
        delay: seed.delay,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      }),
    )
  })
}

const showWishScene = (): void => {
  activePage.value = 'wish'
  hasTransitioned.value = true
  isTransitioning.value = false

  if (wishScrollRef.value) {
    wishScrollRef.value.scrollTop = 0
  }
  resizeSignatureCanvas()
  setupWishScrollAnimations()
}

const submitSignature = async (): Promise<void> => {
  if (
    isTransitioning.value ||
    isRecognizingSignature.value ||
    !hasSignature.value ||
    !wishSceneRef.value ||
    !finalSceneRef.value
  ) {
    return
  }

  const canvas = signatureCanvasRef.value
  if (!canvas) {
    return
  }

  isRecognizingSignature.value = true
  signatureProgressMessage.value = ''
  submittedSignatureData.value = canvas ? canvas.toDataURL('image/png') : null
  try {
    const result = await recognizeSignatureHandwriting(canvas, handleRecognizerProgress)
    recognizedSignatureText.value = result.text
    signatureConfidence.value = result.confidence
  } catch {
    recognizedSignatureText.value = 'UNREADABLE'
    signatureConfidence.value = 0
  } finally {
    isRecognizingSignature.value = false
  }
  finalProfileName.value = toProfileName(recognizedSignatureText.value)

  isTransitioning.value = true
  wishScrollTweens.forEach((animation) => animation.kill())
  wishScrollTweens = []
  wishScrollTriggers.forEach((trigger) => trigger.kill())
  wishScrollTriggers = []
  wishParticleAmbientTweens.forEach((tween) => tween.kill())
  wishParticleAmbientTweens = []

  transitionTween?.kill()
  transitionTween = gsap.timeline({
    defaults: { ease: 'power3.inOut' },
    onComplete: () => {
      activePage.value = 'final'
      isTransitioning.value = false
      hasTransitioned.value = true
    },
  })

  transitionTween
    .to('.wish-page > *', {
      y: -36,
      opacity: 0,
      scale: 0.94,
      rotateX: -12,
      stagger: 0.035,
      duration: 0.5,
      ease: 'power2.in',
    }, 0)
    .to('.wish-particle-field', {
      opacity: 0.18,
      scale: 1.08,
      duration: 0.5,
      ease: 'sine.out',
    }, 0.02)
    .to('.wish-scene', {
      autoAlpha: 0,
      scale: 0.98,
      filter: 'blur(18px)',
      duration: 0.84,
    }, 0.12)
    .to(finalSceneRef.value, {
      autoAlpha: 1,
      scale: 1,
      yPercent: 0,
      rotateX: 0,
      filter: 'blur(0px)',
      duration: 0.96,
      ease: 'back.out(1.2)',
    }, 0.3)
    .from('.final-content > *', {
      y: 30,
      opacity: 0,
      stagger: 0.08,
      duration: 0.68,
      ease: 'power2.out',
    }, 0.64)
}

const devJumpToJourney = (): void => {
  if (isTransitioning.value || !journeySceneRef.value) {
    return
  }

  concealUnderlyingScenes()
  gsap.set('.book-scene', { autoAlpha: 0 })
  gsap.set(journeySceneRef.value, {
    autoAlpha: 1,
    scale: 1,
    yPercent: 0,
    filter: 'blur(0px)',
  })
  gsap.set('.journey-shell', { autoAlpha: 1, y: 0, opacity: 1 })
  activePage.value = 'journey'
  hasTransitioned.value = true
  shouldMountBook.value = false
  showReadingLogPage.value = false
  showDreamConstellationPage.value = false
  showDreamAtlasPage.value = false
  showFinalSilhouettePage.value = false
  dreamSkyBookId.value = null
  startJourneyScene()
}

const beginJourneyFromFinal = (): void => {
  if (isTransitioning.value || !finalSceneRef.value || !journeySceneRef.value) {
    return
  }

  concealUnderlyingScenes()
  isTransitioning.value = true
  journeyActiveIndex.value = 0

  transitionTween?.kill()
  transitionTween = gsap.timeline({
    defaults: { ease: 'power3.inOut' },
    onComplete: () => {
      activePage.value = 'journey'
      isTransitioning.value = false
      hasTransitioned.value = true
      startJourneyScene()
    },
  })

  gsap.set(journeySceneRef.value, {
    autoAlpha: 0,
    scale: 1.06,
    yPercent: 10,
    filter: 'blur(16px)',
  })

  transitionTween
    .to('.final-content > *', {
      y: -28,
      opacity: 0,
      stagger: 0.04,
      duration: 0.5,
      ease: 'power2.in',
    }, 0)
    .to('.final-scene', {
      autoAlpha: 0,
      scale: 0.96,
      filter: 'blur(14px)',
      duration: 0.7,
    }, 0.1)
    .to(journeySceneRef.value, {
      autoAlpha: 1,
      scale: 1,
      yPercent: 0,
      filter: 'blur(0px)',
      duration: 0.95,
      ease: 'back.out(1.15)',
    }, 0.32)
    .from('.journey-shell', {
      y: 36,
      opacity: 0,
      duration: 0.7,
      ease: 'power3.out',
    }, 0.5)
}

const openBookFromJourney = (): void => {
  if (isTransitioning.value || !journeySceneRef.value || !bookSceneRef.value) {
    return
  }

  isTransitioning.value = true
  showReadingLogPage.value = false
  showDreamConstellationPage.value = false
  showDreamAtlasPage.value = false
  showFinalSilhouettePage.value = false
  dreamSkyBookId.value = null
  shouldMountBook.value = true

  transitionTween?.kill()
  transitionTween = gsap.timeline({
    defaults: { ease: 'power3.inOut' },
    onComplete: () => {
      activePage.value = 'book'
      isTransitioning.value = false
      hasTransitioned.value = true
    },
  })

  gsap.set(bookSceneRef.value, {
    autoAlpha: 0,
    scale: 1.04,
    yPercent: 6,
    filter: 'blur(14px)',
  })

  transitionTween
    .to('.journey-shell', {
      y: -32,
      opacity: 0,
      duration: 0.55,
      ease: 'power2.in',
    }, 0)
    .to('.journey-scene', {
      autoAlpha: 0,
      scale: 0.96,
      filter: 'blur(16px)',
      duration: 0.78,
    }, 0.1)
    .to(bookSceneRef.value, {
      autoAlpha: 1,
      scale: 1,
      yPercent: 0,
      filter: 'blur(0px)',
      duration: 0.95,
      ease: 'power3.out',
    }, 0.34)
}

const closeBookToJourney = (payload?: { completed?: boolean }): void => {
  if (isTransitioning.value || !journeySceneRef.value || !bookSceneRef.value) {
    return
  }

  const completed = payload?.completed ?? false
  if (completed) {
    markJourneyBookRead(selectedJourneyBook.value.id)
    dreamSkyBookId.value = selectedJourneyBook.value.id
  }

  concealUnderlyingScenes()
  isTransitioning.value = true
  transitionTween?.kill()

  gsap.set(journeySceneRef.value, {
    autoAlpha: 0,
    scale: 1.04,
    yPercent: 8,
    filter: 'blur(14px)',
  })

  if (!completed) {
    transitionTween = gsap.timeline({
      defaults: { ease: 'power3.inOut' },
      onComplete: () => {
        activePage.value = 'journey'
        isTransitioning.value = false
        hasTransitioned.value = true
        shouldMountBook.value = false
        showReadingLogPage.value = false
        showDreamConstellationPage.value = false
        showDreamAtlasPage.value = false
        showFinalSilhouettePage.value = false
        dreamSkyBookId.value = null
        startJourneyScene()
      },
    })

    transitionTween
      .to(bookSceneRef.value, {
        autoAlpha: 0,
        scale: 1.04,
        yPercent: 6,
        filter: 'blur(14px)',
        duration: 0.7,
      }, 0)
      .to(journeySceneRef.value, {
        autoAlpha: 1,
        scale: 1,
        yPercent: 0,
        filter: 'blur(0px)',
        duration: 0.85,
        ease: 'power3.out',
      }, 0.28)
    return
  }

  gsap.set(bookSceneRef.value, {
    autoAlpha: 1,
    scale: 1,
    yPercent: 0,
    filter: 'blur(0px)',
  })

  transitionTween = gsap.timeline({
    defaults: { ease: 'power3.inOut' },
  })

  transitionTween
    .to('.book-reader', {
      autoAlpha: 0,
      y: -14,
      duration: 0.55,
      ease: 'power2.in',
    }, 0)
    .call(() => {
      shouldMountBook.value = false
    })
    .call(() => {
      nextTick(() => {
        showReadingLogPage.value = true
        nextTick(() => {
          animateReadingLogEntrance()
          isTransitioning.value = false
          hasTransitioned.value = true
        })
      })
    })
}

const dismissReadingLogToDreamSky = (): void => {
  if (isTransitioning.value || !bookSceneRef.value) {
    return
  }

  isTransitioning.value = true
  transitionTween?.kill()

  transitionTween = gsap.timeline({
    defaults: { ease: 'power3.inOut' },
  })

  transitionTween
    .to('.reading-log-shelf', {
      autoAlpha: 0,
      y: -22,
      duration: 0.52,
      ease: 'power2.in',
    }, 0)
    .call(() => {
      showReadingLogPage.value = false
      nextTick(() => {
        showDreamConstellationPage.value = true
        nextTick(() => {
          animateDreamConstellationEntrance()
          isTransitioning.value = false
        })
      })
    })
}

const dismissDreamSkyToAtlas = (): void => {
  if (isTransitioning.value || !bookSceneRef.value) {
    return
  }

  isTransitioning.value = true
  transitionTween?.kill()

  showDreamConstellationPage.value = false
  showDreamAtlasPage.value = false

  activePage.value = 'book'
  gsap.set(bookSceneRef.value, {
    autoAlpha: 1,
    scale: 1,
    yPercent: 0,
    filter: 'blur(0px)',
  })

  if (allJourneysRead.value) {
    nextTick(() => {
      showFinalSilhouettePage.value = true
      nextTick(() => {
        animateFinalSilhouetteEntrance()
        isTransitioning.value = false
      })
    })
    return
  }

  nextTick(() => {
    showDreamAtlasPage.value = true
    nextTick(() => {
      animateDreamAtlasEntrance()
      isTransitioning.value = false
    })
  })
}

const dismissDreamAtlasToJourney = (): void => {
  if (isTransitioning.value || !bookSceneRef.value) {
    return
  }

  if (allJourneysRead.value) {
    isTransitioning.value = true
    transitionTween?.kill()

    transitionTween = gsap.timeline({
      defaults: { ease: 'power3.inOut' },
    })

    transitionTween
      .to('.dream-atlas', {
        autoAlpha: 0,
        y: -16,
        duration: 0.5,
        ease: 'power2.in',
      }, 0)
      .call(() => {
        showDreamAtlasPage.value = false
        activePage.value = 'book'
        if (bookSceneRef.value) {
          gsap.set(bookSceneRef.value, {
            autoAlpha: 1,
            scale: 1,
            yPercent: 0,
            filter: 'blur(0px)',
          })
        }
        nextTick(() => {
          showFinalSilhouettePage.value = true
          nextTick(() => {
            animateFinalSilhouetteEntrance()
            isTransitioning.value = false
          })
        })
      })
    return
  }

  if (!journeySceneRef.value) {
    return
  }

  isTransitioning.value = true
  transitionTween?.kill()

  transitionTween = gsap.timeline({
    defaults: { ease: 'power3.inOut' },
    onComplete: () => {
      activePage.value = 'journey'
      isTransitioning.value = false
      hasTransitioned.value = true
      showReadingLogPage.value = false
      showDreamConstellationPage.value = false
      showDreamAtlasPage.value = false
      showFinalSilhouettePage.value = false
      dreamSkyBookId.value = null
      shouldMountBook.value = false
      startJourneyScene()
    },
  })

  gsap.set(journeySceneRef.value, {
    autoAlpha: 0,
    scale: 1.04,
    yPercent: 8,
    filter: 'blur(14px)',
  })

  transitionTween
    .to('.dream-atlas', {
      autoAlpha: 0,
      y: -16,
      duration: 0.52,
      ease: 'power2.in',
    }, 0)
    .to(bookSceneRef.value, {
      autoAlpha: 0,
      scale: 1.04,
      yPercent: 6,
      filter: 'blur(14px)',
      duration: 0.68,
    }, 0.12)
    .to(journeySceneRef.value, {
      autoAlpha: 1,
      scale: 1,
      yPercent: 0,
      filter: 'blur(0px)',
      duration: 0.88,
      ease: 'power3.out',
    }, 0.34)
}

const dismissFinalSilhouetteToJourney = (): void => {
  if (isTransitioning.value || !journeySceneRef.value || !bookSceneRef.value) {
    return
  }

  concealUnderlyingScenes()
  isTransitioning.value = true
  transitionTween?.kill()

  transitionTween = gsap.timeline({
    defaults: { ease: 'power3.inOut' },
    onComplete: () => {
      activePage.value = 'journey'
      isTransitioning.value = false
      hasTransitioned.value = true
      showReadingLogPage.value = false
      showDreamConstellationPage.value = false
      showDreamAtlasPage.value = false
      showFinalSilhouettePage.value = false
      dreamSkyBookId.value = null
      shouldMountBook.value = false
      startJourneyScene()
    },
  })

  gsap.set(journeySceneRef.value, {
    autoAlpha: 0,
    scale: 1.04,
    yPercent: 8,
    filter: 'blur(14px)',
  })

  transitionTween
    .to('.final-silhouette', {
      autoAlpha: 0,
      y: -16,
      duration: 0.56,
      ease: 'power2.in',
    }, 0)
    .to(bookSceneRef.value, {
      autoAlpha: 0,
      scale: 1.04,
      yPercent: 6,
      filter: 'blur(14px)',
      duration: 0.68,
    }, 0.12)
    .to(journeySceneRef.value, {
      autoAlpha: 1,
      scale: 1,
      yPercent: 0,
      filter: 'blur(0px)',
      duration: 0.88,
      ease: 'power3.out',
    }, 0.34)
}

const returnToFlowerFromJourney = (): void => {
  if (isTransitioning.value || !journeySceneRef.value) {
    return
  }

  isTransitioning.value = true

  transitionTween?.kill()
  transitionTween = gsap.timeline({
    defaults: { ease: 'power3.inOut' },
    onComplete: () => {
      activePage.value = 'flower'
      hasTransitioned.value = false
      isTransitioning.value = false
      submittedSignatureData.value = null
      recognizedSignatureText.value = ''
      signatureConfidence.value = 0
      signatureProgressMessage.value = ''
      finalProfileName.value = ''
      startPetalScene()
    },
  })

  transitionTween
    .to('.journey-shell', {
      y: 16,
      opacity: 0,
      duration: 0.45,
      ease: 'sine.in',
    }, 0)
    .to('.journey-scene', {
      autoAlpha: 0,
      scale: 1.04,
      filter: 'blur(14px)',
      duration: 0.72,
    }, 0.08)
    .to('.petal-scene', {
      autoAlpha: 1,
      scale: 1,
      filter: 'blur(0px)',
      duration: 0.72,
    }, 0.14)
}

const restartFromFinalScene = (): void => {
  if (isTransitioning.value || !finalSceneRef.value) {
    return
  }

  isTransitioning.value = true

  transitionTween?.kill()
  transitionTween = gsap.timeline({
    defaults: { ease: 'power3.inOut' },
    onComplete: () => {
      activePage.value = 'flower'
      hasTransitioned.value = false
      isTransitioning.value = false
      submittedSignatureData.value = null
      recognizedSignatureText.value = ''
      signatureConfidence.value = 0
      signatureProgressMessage.value = ''
      finalProfileName.value = ''
      startPetalScene()
    },
  })

  transitionTween
    .to('.final-content > *', {
      y: 16,
      opacity: 0,
      stagger: 0.05,
      duration: 0.44,
      ease: 'sine.in',
    }, 0)
    .to('.final-scene', {
      autoAlpha: 0,
      scale: 0.96,
      filter: 'blur(14px)',
      duration: 0.72,
    }, 0.08)
    .to('.petal-scene', {
      autoAlpha: 1,
      scale: 1,
      filter: 'blur(0px)',
      duration: 0.72,
    }, 0.12)
}

const returnToFlowerScene = (): void => {
  if (isTransitioning.value || !wishSceneRef.value) {
    return
  }

  isTransitioning.value = true
  clearAnimations()
  prepareFlowerScene()

  const reverseTween = gsap.timeline({
    defaults: { ease: 'power3.inOut' },
    onComplete: () => {
      activePage.value = 'flower'
      hasTransitioned.value = false
      isTransitioning.value = false
      startPetalScene()
    },
  })

  reverseTween
    .to('.wish-page > *', {
      y: 18,
      opacity: 0,
      scale: 0.98,
      stagger: 0.05,
      duration: 0.45,
      ease: 'sine.in',
    }, 0)
    .to('.wish-scene', {
      autoAlpha: 0,
      scale: 1.06,
      filter: 'blur(14px)',
      duration: 0.72,
    }, 0.1)
    .to('.petal-scene', {
      autoAlpha: 1,
      scale: 1,
      filter: 'blur(0px)',
      duration: 0.72,
    }, 0.16)
}

onBeforeUpdate(() => {
  petalRefs.value = []
  sparkRefs.value = []
  fallenRefs.value = []
  transitionParticleRefs.value = []
  wishParticleRefs.value = []
  journeyCardRefs.value = []
  journeyDustRefs.value = []
})

onMounted(() => {
  loadReadJourneyIds()
  prepareFlowerScene()
  resizeSignatureCanvas()
  startPetalScene()

  if (!mockRecognizerEnabled.value) {
    void warmUpRecognizer(handleRecognizerProgress)
  }

  resizeHandler = () => {
    if (resizeTimer !== null) {
      window.clearTimeout(resizeTimer)
    }
    resizeTimer = window.setTimeout(() => {
      if (activePage.value === 'flower') {
        startPetalScene()
      } else if (activePage.value === 'wish') {
        gsap.set('.petal-scene', {
          autoAlpha: 0,
          scale: 1.14,
          filter: 'blur(22px)',
        })
        gsap.set('.wish-scene', {
          autoAlpha: 1,
          scale: 1,
          filter: 'blur(0px)',
        })
        gsap.set('.final-scene', {
          autoAlpha: 0,
          scale: 0.96,
          yPercent: 18,
          rotateX: -12,
          filter: 'blur(14px)',
        })
        resizeSignatureCanvas()
        setupWishScrollAnimations()
      } else if (activePage.value === 'final') {
        gsap.set('.petal-scene', {
          autoAlpha: 0,
          scale: 1.14,
          filter: 'blur(22px)',
        })
        gsap.set('.wish-scene', {
          autoAlpha: 0,
          scale: 1.05,
          filter: 'blur(14px)',
        })
        gsap.set('.final-scene', {
          autoAlpha: 1,
          scale: 1,
          yPercent: 0,
          rotateX: 0,
          filter: 'blur(0px)',
        })
      } else if (activePage.value === 'journey') {
        gsap.set('.petal-scene', {
          autoAlpha: 0,
          scale: 1.14,
          filter: 'blur(22px)',
        })
        gsap.set('.wish-scene', {
          autoAlpha: 0,
          scale: 1.05,
          filter: 'blur(14px)',
        })
        gsap.set('.final-scene', {
          autoAlpha: 0,
          scale: 0.96,
          yPercent: 18,
          rotateX: -12,
          filter: 'blur(14px)',
        })
        gsap.set('.journey-scene', {
          autoAlpha: 1,
          scale: 1,
          yPercent: 0,
          filter: 'blur(0px)',
        })
        gsap.set('.book-scene', {
          autoAlpha: 0,
          scale: 1.04,
          yPercent: 6,
          filter: 'blur(14px)',
        })
        layoutJourneyCards(false)
      } else {
        gsap.set('.petal-scene', {
          autoAlpha: 0,
          scale: 1.14,
          filter: 'blur(22px)',
        })
        gsap.set('.wish-scene', {
          autoAlpha: 0,
          scale: 1.05,
          filter: 'blur(14px)',
        })
        gsap.set('.final-scene', {
          autoAlpha: 0,
          scale: 0.96,
          filter: 'blur(14px)',
        })
        gsap.set('.journey-scene', {
          autoAlpha: 0,
          scale: 1.04,
          filter: 'blur(14px)',
        })
        gsap.set('.book-scene', {
          autoAlpha: 1,
          scale: 1,
          yPercent: 0,
          filter: 'blur(0px)',
        })
      }
    }, 180)
  }

  window.addEventListener('resize', resizeHandler)

  journeyKeyHandler = (event: KeyboardEvent) => {
    if (!isJourneyPage.value || isTransitioning.value) return
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      journeyNext()
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      journeyPrev()
    } else if (event.key === 'Enter') {
      event.preventDefault()
      // Hook for future “enter book” behavior if needed
    }
  }
  window.addEventListener('keydown', journeyKeyHandler)
})

const handleFlowerClick = (): void => {
  if (isWishPage.value || isTransitioning.value || !wishSceneRef.value) return

  isTransitioning.value = true
  const bloomLeaves = Array.from(document.querySelectorAll<HTMLElement>('.flower-leaf'))
  const fallingPetals = Array.from(document.querySelectorAll<HTMLElement>('.petal'))
  const sparkEls = Array.from(document.querySelectorAll<HTMLElement>('.spark'))
  const transitionParticlesEls = Array.from(document.querySelectorAll<HTMLElement>('.transition-particle'))
  const portalWave = document.querySelector<HTMLElement>('.portal-wave')

  transitionTween = gsap.timeline({
    defaults: { ease: 'power3.inOut' },
    onComplete: () => {
      showWishScene()
      petalTweens.forEach((tween) => tween.pause())
    },
  })

  transitionTween
    .call(() => {
      storyTextTween?.pause(0)
    }, undefined, 0)
    .call(() => {
      triggerTransitionParticles()
    }, undefined, 0.02)
    .to('.story-text', { autoAlpha: 0, duration: 0.25, ease: 'sine.out' }, 0)
    .to('.flower-core', { scale: 1.18, duration: 0.35, ease: 'sine.out' }, 0)
    .to('.flower-aura', { scale: 1.36, opacity: 1, duration: 0.82, ease: 'sine.inOut' }, 0)
    .to('.spark-ring', { rotate: 120, scale: 1.08, duration: 1.2, ease: 'power2.inOut' }, 0)
    .fromTo(
      portalWave,
      { scale: 0.15, opacity: 0, filter: 'blur(0px)' },
      {
        scale: 2.8,
        opacity: 0.7,
        filter: 'blur(3px)',
        duration: 0.95,
        ease: 'sine.out',
      },
      0.08,
    )
    .to(
      portalWave,
      {
        scale: 4.3,
        opacity: 0,
        filter: 'blur(12px)',
        duration: 0.62,
        ease: 'power2.out',
      },
      0.7,
    )
    .to(
      sparkEls,
      {
        x: (index: number) => Math.cos((index / Math.max(sparkEls.length, 1)) * Math.PI * 2) * 136,
        y: (index: number) => Math.sin((index / Math.max(sparkEls.length, 1)) * Math.PI * 2) * 136,
        scale: 1.9,
        opacity: 1,
        duration: 0.66,
        stagger: 0.01,
        ease: 'sine.out',
      },
      0.04,
    )
    .to(
      sparkEls,
      {
        x: (index: number) => Math.cos((index / Math.max(sparkEls.length, 1)) * Math.PI * 2) * 228,
        y: (index: number) => Math.sin((index / Math.max(sparkEls.length, 1)) * Math.PI * 2) * 228,
        scale: 0.5,
        opacity: 0,
        duration: 0.72,
        stagger: 0.008,
        ease: 'power3.out',
      },
      0.56,
    )
    .to(
      bloomLeaves,
      {
        x: (index: number) => {
          const angle = (index * 36) * (Math.PI / 180)
          return Math.cos(angle) * 38
        },
        y: (index: number) => {
          const angle = (index * 36) * (Math.PI / 180)
          return Math.sin(angle) * 38
        },
        scale: 1.14,
        duration: 0.42,
        stagger: 0.02,
        ease: 'sine.out',
      },
      0.1,
    )
    .to(
      bloomLeaves,
      {
        x: (index: number) => {
          const angle = (index * 36) * (Math.PI / 180)
          return Math.cos(angle) * 52
        },
        y: (index: number) => {
          const angle = (index * 36) * (Math.PI / 180)
          return Math.sin(angle) * 52
        },
        scale: 1.06,
        rotate: (index: number) => index * 36 + 12,
        duration: 0.72,
        stagger: 0.025,
        ease: 'power2.inOut',
      },
      0,
    )
    .to(
      bloomLeaves,
      {
        x: (index: number) => {
          const angle = (index * 36) * (Math.PI / 180)
          return Math.cos(angle) * 226
        },
        y: (index: number) => {
          const angle = (index * 36) * (Math.PI / 180)
          return Math.sin(angle) * 226
        },
        rotate: (index: number) => index * 36 + 240,
        scale: 0.75,
        opacity: 0,
        duration: 1.1,
        stagger: 0.018,
        ease: 'power4.out',
      },
      0.38,
    )
    .to(
      fallingPetals,
      {
        opacity: 0.02,
        scale: 0.88,
        duration: 0.72,
        stagger: 0.008,
        ease: 'sine.out',
      },
      0.2,
    )
    .to(
      transitionParticlesEls,
      {
        opacity: 0,
        scale: 0.7,
        duration: 0.2,
        stagger: 0.004,
        ease: 'sine.out',
      },
      0.58,
    )
    .to(
      '.petal-scene',
      {
        scale: 1.14,
        autoAlpha: 0,
        filter: 'blur(22px)',
        transformOrigin: '50% 50%',
        duration: 1.24,
      },
      0.42,
    )
    .to(
      wishSceneRef.value,
      {
        autoAlpha: 1,
        scale: 1,
        filter: 'blur(0px)',
        duration: 1.2,
      },
      0.5,
    )
    .from(
      '.wish-page > *',
      {
        y: 24,
        opacity: 0,
        scale: 0.98,
        stagger: 0.1,
        duration: 0.68,
        ease: 'power2.out',
      },
      0.94,
    )
}

onUnmounted(() => {
  prepareFlowerScene()
  clearAnimations()
  if (resizeHandler) {
    window.removeEventListener('resize', resizeHandler)
  }
  if (journeyKeyHandler) {
    window.removeEventListener('keydown', journeyKeyHandler)
  }
})
</script>

<template>
  <main class="petal-stage">
    <div v-if="showAppTopbar" class="app-topbar" role="navigation" aria-label="Main navigation">
      <nav class="app-nav">
        <button type="button" @click="activePage = 'flower'">Flower</button>
        <button type="button" @click="activePage = 'wish'">Wish</button>
        <button type="button" @click="devJumpToJourney">Journeys</button>
      </nav>
      <div class="app-controls">
        <label style="display:inline-flex;align-items:center;gap:8px">
          <input
            type="checkbox"
            :checked="mockRecognizerEnabled"
            @change="onMockRecognizerChange"
          />
          Mock recognizer
        </label>
        <button type="button" @click="loadRecognizer">Load recognizer</button>
        <span class="sr-only" aria-live="polite">{{ signatureProgressMessage }}</span>
      </div>
    </div>
    <section ref="stageRef" class="petal-scene">
      <div class="petal-sky" aria-hidden="true"></div>

      <p class="story-text story-text-left">A whisper wakes at the edge of moonlight.</p>
      <p class="story-text story-text-right">Then a second dream answers from below.</p>

      <section class="flower-crest" aria-label="dream flower">
        <div class="flower-aura"></div>
        <div class="portal-wave" aria-hidden="true"></div>
        <div class="flower-bloom" aria-hidden="true">
          <span v-for="i in 10" :key="`bloom-${i}`" class="flower-leaf" :style="{ '--i': i - 1 }"></span>
          <button
            class="flower-core"
            type="button"
            aria-label="Open the next scene"
            :disabled="isTransitioning || isWishPage || isFinalPage"
            @click="handleFlowerClick"
          ></button>
        </div>
      </section>

      <div class="transition-particle-layer" aria-hidden="true">
        <span
          v-for="(particle, index) in transitionParticles"
          :key="`transition-particle-${index}`"
          :ref="setTransitionParticleRef"
          class="transition-particle"
          :class="`tone-${particle.tone}`"
          :style="{
            '--particle-size': `${particle.size}px`,
            '--particle-delay': `${particle.delay}s`,
          }"
        ></span>
      </div>

      <div class="petal-rain" aria-hidden="true">
        <span
          v-for="(petal, index) in petals"
          :key="`petal-${index}`"
          :ref="setPetalRef"
          class="petal"
          :class="`tone-${petal.tone}`"
          :style="{ '--size': `${petal.size}px` }"
        ></span>
      </div>

      <div class="petal-bed" aria-hidden="true">
        <span
          v-for="(fallen, index) in fallenPetals"
          :key="`fallen-${index}`"
          :ref="setFallenRef"
          class="fallen-petal"
          :class="`tone-${fallen.tone}`"
          :style="{
            left: `${fallen.x}%`,
            bottom: `${fallen.y}%`,
            rotate: `${fallen.rotate}deg`,
          }"
        ></span>
      </div>

      <div class="spark-ring" aria-hidden="true">
        <span
          v-for="(spark, index) in sparks"
          :key="`spark-${index}`"
          :ref="setSparkRef"
          class="spark"
          :style="{
            '--spark-size': `${spark.size}px`,
            '--spark-delay': `${spark.delay}s`,
          }"
        ></span>
      </div>
    </section>

    <section ref="wishSceneRef" class="wish-scene" aria-label="next scene">
      <div class="wish-aurora" aria-hidden="true">
        <span class="wish-aurora-orb wish-aurora-orb-one"></span>
        <span class="wish-aurora-orb wish-aurora-orb-two"></span>
        <span class="wish-aurora-orb wish-aurora-orb-three"></span>
      </div>

      <div class="wish-petal-sheen" aria-hidden="true"></div>

      <div class="wish-particle-field" aria-hidden="true">
        <span
          v-for="(particle, index) in wishScrollParticles"
          :key="`wish-scroll-particle-${index}`"
          :ref="setWishParticleRef"
          class="wish-scroll-particle"
          :class="`wish-tone-${particle.tone}`"
          :style="{
            left: `${particle.x}%`,
            top: `${particle.y}%`,
            '--particle-size': `${particle.size}px`,
            '--particle-blur': `${particle.blur}px`,
          }"
        ></span>
      </div>

      <div ref="wishScrollRef" class="wish-scroll">
        <div class="wish-page">
          <section
            class="wish-signature-block wish-block wish-signature-hero"
            aria-label="Hero name signature"
          >
            <header class="wish-signature-hero-head">
              <p class="wish-overline wish-overline--minimal">II · Signature</p>
              <button
                class="wish-signature-clear"
                type="button"
                :disabled="!hasSignature"
                @click="clearSignature"
              >
                Clear
              </button>
            </header>

            <h1 class="wish-signature-hero-title">Your signature becomes the hero's name.</h1>

            <p class="wish-signature-desc">
              Draw one free line—finger or stylus. On submit it becomes the name on your character sheet.
            </p>

            <div
              class="wish-signature-pad wish-signature-pad--hero"
              :class="{ 'is-signed': hasSignature }"
            >
              <canvas
                ref="signatureCanvasRef"
                class="wish-signature-canvas wish-signature-canvas--hero"
                @pointerdown="startSignature"
                @pointermove="drawSignature"
                @pointerup="stopSignature"
                @pointerleave="stopSignature"
                @pointercancel="stopSignature"
              ></canvas>
              <p v-if="!hasSignature" class="wish-signature-hint">Sign here</p>
            </div>

            <p class="wish-signature-status">
              {{
                hasSignature
                  ? 'Ready—this stroke will carry into the next scene as their name.'
                  : 'Nothing captured yet. The canvas below is your name field.'
              }}
            </p>

            <p v-if="signatureProgressMessage" class="wish-signature-progress">
              {{ signatureProgressMessage }}
            </p>

            <button
              class="wish-submit-button wish-submit-button--hero"
              type="button"
              :disabled="!hasSignature || isTransitioning || isRecognizingSignature"
              @click="submitSignature"
            >
              {{
                isRecognizingSignature ? 'Reading handwriting…' : 'Confirm hero name'
              }}
            </button>
          </section>

          <section class="wish-secondary wish-block" aria-label="Story mood">
            <p class="wish-secondary-overline">Optional · Mood</p>
            <h2 class="wish-secondary-title">Tune the palette after the name</h2>
            <p class="wish-secondary-lead">
              The name is already fixed by your signature. Cards only nudge color and rhythm.
            </p>

            <div class="wish-story-grid wish-story-grid--nested">
              <button
                v-for="(card, index) in wishStoryCards"
                :key="`wish-card-${card.label}`"
                class="wish-card"
                type="button"
                :class="{ 'is-active': index === selectedWishCardIndex }"
                :aria-pressed="index === selectedWishCardIndex"
                @click="selectWishCard(index)"
              >
                <span class="wish-card-label">{{ card.label }}</span>
                <h3>{{ card.title }}</h3>
                <p>{{ card.summary }}</p>
              </button>
            </div>
          </section>

          <section class="wish-highlight wish-block">
            <p class="wish-highlight-overline wish-focus">{{ selectedWishCard.overline }}</p>
            <h2 class="wish-focus">{{ selectedWishCard.focusTitle }}</h2>
            <p class="wish-focus">{{ selectedWishCard.focusDescription }}</p>
            <div class="wish-focus-chips wish-focus">
              <span
                v-for="chip in selectedWishCard.chips"
                :key="`wish-chip-${chip}`"
                class="wish-focus-chip"
              >
                {{ chip }}
              </span>
            </div>
          </section>

          <section class="wish-footer-block wish-block">
            <div class="wish-footer">
              <span>Soft dawn</span>
              <span>Lavender trail</span>
              <span>Chapter II</span>
            </div>

            <button class="wish-back-button" type="button" @click="returnToFlowerScene">
              Return to Flower
            </button>
          </section>
        </div>
      </div>
    </section>

    <section ref="finalSceneRef" class="final-scene" aria-label="final scene">
      <div class="final-glow" aria-hidden="true"></div>
      <div class="final-content">
        <p class="final-overline">Story Character</p>
        <h1>Fairy-tale hero sheet</h1>
        <p class="final-intro">
          Your signature set the hero's name. Adjust details below, then continue when it feels right.
        </p>

        <section class="final-fairy-sheet" aria-label="fairy profile sheet">
          <header class="final-fairy-header">
            <label class="final-name-editor" for="profile-name">
              <span class="final-info-label">Hero Name</span>
              <input
                id="profile-name"
                v-model="finalProfileName"
                class="final-info-input"
                type="text"
                autocomplete="off"
                spellcheck="false"
              />
            </label>
            <p class="final-recognized-inline">
              Signature Recognition: <strong>{{ recognizedSignatureText || 'PENDING' }}</strong>
              <span v-if="signatureConfidence > 0" class="final-confidence-pill">
                TrOCR · {{ (signatureConfidence * 100).toFixed(1) }}%
              </span>
            </p>
          </header>

          <div class="final-fairy-grid">
            <article class="final-fairy-card">
              <h3>Temperament</h3>
              <p>Quiet but brave—the kind who offers a hand first when it matters.</p>
            </article>

            <article class="final-fairy-card">
              <h3>Magic bent</h3>
              <p>Moonlight-and-petal healing. Sharper when the night goes deep.</p>
            </article>

            <article class="final-fairy-card">
              <h3>Companion</h3>
              <p>A small fox gathering stardust—lights the way when you drift.</p>
            </article>

            <article class="final-fairy-card">
              <h3>Wish</h3>
              <p>Keep yesterday’s feeling, grow warmer in whatever comes next.</p>
            </article>
          </div>

          <figure v-if="submittedSignatureData" class="final-signature-preview">
            <img :src="submittedSignatureData" alt="Submitted signature preview" />
          </figure>
        </section>

        <div class="final-actions">
          <button
            class="final-cta-button"
            type="button"
            :disabled="isTransitioning"
            @click="beginJourneyFromFinal"
          >
            Begin the Journey
          </button>
          <button class="final-back-button" type="button" :disabled="isTransitioning" @click="restartFromFinalScene">
            Back To Flower
          </button>
        </div>
      </div>
    </section>

    <section ref="journeySceneRef" class="journey-scene" aria-label="journey selection scene">
      <div class="journey-nebula" aria-hidden="true"></div>

      <div class="journey-starfield" aria-hidden="true">
        <span
          v-for="(star, index) in journeyStars"
          :key="`journey-star-${index}`"
          class="journey-star"
          :style="{
            left: `${star.x}%`,
            top: `${star.y}%`,
            width: `${star.size}px`,
            height: `${star.size}px`,
            '--star-min': star.intensity,
            '--star-max': Math.min(1, star.intensity + 0.55),
            animationDuration: `${star.twinkleDuration}s`,
            animationDelay: `${star.twinkleDelay}s`,
          }"
        ></span>
      </div>

      <div class="journey-aurora" aria-hidden="true">
        <span class="journey-aurora-orb journey-aurora-orb-one"></span>
        <span class="journey-aurora-orb journey-aurora-orb-two"></span>
        <span class="journey-aurora-orb journey-aurora-orb-three"></span>
      </div>

      <div class="journey-moon" aria-hidden="true">
        <span class="journey-moon-glow"></span>
        <span class="journey-moon-disc">
          <span class="journey-moon-crater journey-moon-crater-a"></span>
          <span class="journey-moon-crater journey-moon-crater-b"></span>
          <span class="journey-moon-crater journey-moon-crater-c"></span>
        </span>
      </div>

      <div class="journey-light-beam" aria-hidden="true"></div>

      <div class="journey-mist" aria-hidden="true">
        <span class="journey-mist-layer journey-mist-layer-a"></span>
        <span class="journey-mist-layer journey-mist-layer-b"></span>
      </div>

      <div class="journey-dust-field" aria-hidden="true">
        <span
          v-for="(dust, index) in journeyDust"
          :key="`journey-dust-${index}`"
          :ref="setJourneyDustRef"
          class="journey-dust"
          :class="`tone-${dust.tone}`"
          :style="{
            left: `${dust.x}%`,
            top: `${dust.y}%`,
            width: `${dust.size}px`,
            height: `${dust.size}px`,
            filter: `blur(${dust.blur}px)`,
          }"
        ></span>
      </div>

      <div ref="journeyScrollRef" class="journey-scroll">
        <div class="journey-shell">
        <header class="journey-header">
          <p class="journey-overline">The Library of Beginnings</p>
          <h1>Choose your next journey</h1>
          <p class="journey-lead">
            Open a volume and a new scene follows its spine. Drag the stack or step with the arrow keys.
          </p>
        </header>

        <div
          ref="journeyStageRef"
          class="journey-stage"
          @pointerdown="handleJourneyPointerDown"
          @pointermove="handleJourneyPointerMove"
          @pointerup="handleJourneyPointerUp"
          @pointercancel="handleJourneyPointerUp"
          @pointerleave="handleJourneyPointerUp"
          @wheel="handleJourneyWheel"
        >
          <div class="journey-stage-glow" aria-hidden="true"></div>
          <div class="journey-pedestal" aria-hidden="true">
            <span class="journey-pedestal-ring journey-pedestal-ring-outer"></span>
            <span class="journey-pedestal-ring journey-pedestal-ring-inner"></span>
            <span class="journey-pedestal-core"></span>
          </div>

          <div class="journey-cards" aria-roledescription="carousel">
            <button
              v-for="(book, index) in journeyBooks"
              :key="`journey-${book.id}`"
              :ref="setJourneyCardRef"
              class="journey-card"
              :class="[
                `journey-tone-${book.tone}`,
                { 'is-active': index === journeyActiveIndex, 'is-read': isJourneyBookRead(book.id) },
              ]"
              type="button"
              :aria-label="`${book.label} – ${book.title}`"
              :aria-current="index === journeyActiveIndex"
              :tabindex="index === journeyActiveIndex ? 0 : -1"
              @click="selectJourneyCard(index)"
            >
              <span class="journey-card-glow" aria-hidden="true"></span>
              <span class="journey-card-halo" aria-hidden="true"></span>
              <span class="journey-card-spine" aria-hidden="true"></span>
              <span class="journey-card-cover">
                <span class="journey-card-texture" aria-hidden="true"></span>
                <span class="journey-card-pages" aria-hidden="true"></span>
                <span class="journey-card-frame" aria-hidden="true"></span>
                <span class="journey-card-corner" aria-hidden="true"></span>
                <span class="journey-card-shimmer" aria-hidden="true"></span>
                <span class="journey-card-constellation" aria-hidden="true">
                  <span class="journey-card-star journey-card-star-a"></span>
                  <span class="journey-card-star journey-card-star-b"></span>
                  <span class="journey-card-star journey-card-star-c"></span>
                </span>
                <span class="journey-card-label">{{ book.label }}</span>
                <span class="journey-card-plate">
                  <span class="journey-card-title">{{ book.title }}</span>
                  <span class="journey-card-subtitle">{{ book.subtitle }}</span>
                </span>
                <span class="journey-card-motif">{{ book.motif }}</span>
                <span class="journey-card-stamp" aria-hidden="true">REVE</span>
                <span class="journey-card-ribbon" aria-hidden="true"></span>
              </span>
            </button>
          </div>

          <button
            class="journey-nav journey-nav-prev"
            type="button"
            aria-label="Previous book"
            :disabled="isTransitioning"
            @click="journeyPrev"
          >
            ‹
          </button>
          <button
            class="journey-nav journey-nav-next"
            type="button"
            aria-label="Next book"
            :disabled="isTransitioning"
            @click="journeyNext"
          >
            ›
          </button>
        </div>

        <section class="journey-meta" aria-live="polite">
          <p class="journey-meta-overline">{{ selectedJourneyBook.label }}</p>
          <h2>{{ selectedJourneyBook.title }}</h2>
          <p class="journey-meta-subtitle">{{ selectedJourneyBook.subtitle }}</p>
          <p class="journey-meta-description">{{ selectedJourneyBook.description }}</p>

          <dl class="journey-meta-stats">
            <div>
              <dt>Chapters</dt>
              <dd>{{ selectedJourneyBook.chapters }}</dd>
            </div>
            <div>
              <dt>Read time</dt>
              <dd>{{ selectedJourneyBook.duration }}</dd>
            </div>
            <div>
              <dt>Motif</dt>
              <dd>{{ selectedJourneyBook.motif }}</dd>
            </div>
          </dl>
        </section>

        <div class="journey-controls">
          <div class="journey-indicators" role="tablist" aria-label="Journey volumes">
            <button
              v-for="(book, index) in journeyBooks"
              :key="`journey-dot-${book.id}`"
              type="button"
              role="tab"
              class="journey-indicator"
              :class="{ 'is-active': index === journeyActiveIndex }"
              :aria-selected="index === journeyActiveIndex"
              :aria-label="`${book.label} – ${book.title}`"
              @click="selectJourneyCard(index)"
            >
              <span class="sr-only">{{ book.title }}</span>
            </button>
          </div>

          <div class="journey-actions">
            <button
              class="journey-back-button"
              type="button"
              :disabled="isTransitioning"
              @click="returnToFlowerFromJourney"
            >
              Back To Flower
            </button>
            <button
              class="journey-cta-button"
              type="button"
              :disabled="isTransitioning"
              @click="openBookFromJourney"
            >
              <span>Open “{{ selectedJourneyBook.title }}”</span>
            </button>
          </div>
        </div>
        </div>
      </div>
    </section>

    <section ref="bookSceneRef" class="book-scene" aria-label="book reader scene">
      <BookReader
        v-if="shouldMountBook"
        :key="selectedJourneyBook.id"
        :book="selectedJourneyBook"
        @close="closeBookToJourney"
      />

      <div
        v-if="showReadingLogPage"
        class="reading-log-shelf"
        role="dialog"
        aria-modal="true"
        aria-labelledby="reading-log-heading"
      >
        <div class="reading-log-shelf-inner">
          <p class="reading-log-overline">Library record</p>
          <h2 id="reading-log-heading" class="reading-log-title-page">
            Volumes you have closed
          </h2>
          <p class="reading-log-progress">
            {{ readJourneyCount }} / {{ journeyBooks.length }} filled in
          </p>

          <ul class="reading-log-list" aria-label="Journey volumes read">
            <li
              v-for="book in journeyBooks"
              :key="`read-log-${book.id}`"
              class="reading-log-slot"
              :class="[
                `reading-log-tone-${book.tone}`,
                { 'is-read': isJourneyBookRead(book.id) },
              ]"
            >
              <span class="reading-log-idx">{{ book.label }}</span>
              <span class="reading-log-line">
                <template v-if="isJourneyBookRead(book.id)">
                  <span class="reading-log-title">{{ book.title }}</span>
                  <span class="reading-log-ink" aria-hidden="true"></span>
                </template>
                <template v-else>
                  <span class="reading-log-blank" aria-hidden="true"></span>
                </template>
              </span>
            </li>
          </ul>

          <button
            type="button"
            class="reading-log-continue"
            :disabled="isTransitioning"
            @click="dismissReadingLogToDreamSky"
          >
            Continue
          </button>
        </div>
      </div>

      <div
        v-if="showDreamConstellationPage && dreamSkyBook && dreamSkyConstellation"
        class="dream-sky"
        :class="`dream-sky-tone-${dreamSkyBook.tone}`"
        role="dialog"
        aria-modal="true"
        aria-labelledby="dream-sky-heading"
      >
        <div class="dream-sky-bg" aria-hidden="true"></div>
        <div class="dream-sky-glow" aria-hidden="true"></div>
        <div class="dream-sky-inner">
          <svg
            class="dream-sky-svg"
            viewBox="0 0 100 56"
            preserveAspectRatio="xMidYMid meet"
            aria-hidden="true"
          >
            <line
              v-for="seg in dreamSkyLineSegments"
              :key="seg.key"
              class="dream-line"
              :x1="seg.x1"
              :y1="seg.y1"
              :x2="seg.x2"
              :y2="seg.y2"
              :stroke-dasharray="seg.len"
              :stroke-dashoffset="seg.len"
              :data-len="seg.len"
            />
            <circle
              v-for="(star, si) in dreamSkyConstellation.stars"
              :key="`dream-star-${si}`"
              class="dream-star"
              :cx="star.x"
              :cy="star.y"
              r="1.25"
            />
          </svg>

          <div class="dream-sky-caption-block">
            <p class="dream-sky-overline">Wish sky</p>
            <h2 id="dream-sky-heading" class="dream-sky-heading">
              You read this dream
            </h2>
            <p class="dream-sky-book-title">{{ dreamSkyBook.title }}</p>
            <p class="dream-sky-book-sub">{{ dreamSkyBook.subtitle }}</p>
            <p class="dream-sky-note">
              A new constellation remembers it above the night.
            </p>
          </div>

          <button
            type="button"
            class="dream-sky-continue"
            :disabled="isTransitioning"
            @click="dismissDreamSkyToAtlas"
          >
            Continue
          </button>
        </div>
      </div>

      <div
        v-if="showDreamAtlasPage"
        class="dream-atlas"
        role="dialog"
        aria-modal="true"
        aria-labelledby="dream-atlas-heading"
      >
        <div class="dream-atlas-bg" aria-hidden="true"></div>
        <div class="dream-atlas-vignette" aria-hidden="true"></div>
        <div class="dream-atlas-inner">
          <div class="dream-atlas-caption">
            <p class="dream-atlas-overline">Wish sky</p>
            <h2 id="dream-atlas-heading" class="dream-atlas-heading">
              Dreams across the night
            </h2>
            <p class="dream-atlas-sub">
              Each silhouette is a volume you may visit — the ones you have read now hold light.
            </p>
          </div>

          <svg
            class="dream-atlas-svg"
            viewBox="0 0 200 100"
            preserveAspectRatio="xMidYMid meet"
            aria-hidden="true"
          >
            <g
              v-for="(book, bi) in journeyBooks"
              :key="`atlas-${book.id}`"
              class="dream-atlas-group"
              :class="[
                `dream-atlas-tone-${book.tone}`,
                {
                  'has-read': isJourneyBookRead(book.id),
                  'is-latest': book.id === dreamSkyBookId,
                },
              ]"
              :data-book-id="book.id"
              :transform="atlasGroupTransform(bi)"
            >
              <g class="dream-atlas-ghost">
                <line
                  v-for="seg in atlasSegments(book.id)"
                  :key="`ag-${seg.key}`"
                  class="dream-atlas-ghost-line"
                  :x1="seg.x1"
                  :y1="seg.y1"
                  :x2="seg.x2"
                  :y2="seg.y2"
                />
                <circle
                  v-for="(star, si) in atlasStars(book.id)"
                  :key="`ags-${book.id}-${si}`"
                  class="dream-atlas-ghost-star"
                  :cx="star.x"
                  :cy="star.y"
                  r="1.12"
                />
              </g>
              <g v-if="isJourneyBookRead(book.id)" class="dream-atlas-lit">
                <line
                  v-for="seg in atlasSegments(book.id)"
                  :key="`al-${seg.key}`"
                  class="dream-atlas-lit-line"
                  :x1="seg.x1"
                  :y1="seg.y1"
                  :x2="seg.x2"
                  :y2="seg.y2"
                  :stroke-dasharray="seg.len"
                  :stroke-dashoffset="seg.len"
                  :data-len="seg.len"
                />
                <circle
                  v-for="(star, si) in atlasStars(book.id)"
                  :key="`als-${book.id}-${si}`"
                  class="dream-atlas-lit-star"
                  :cx="star.x"
                  :cy="star.y"
                  r="1.28"
                />
              </g>
            </g>
          </svg>

          <button
            type="button"
            class="dream-atlas-continue"
            :disabled="isTransitioning"
            @click="dismissDreamAtlasToJourney"
          >
            {{ allJourneysRead ? 'Reveal final constellation' : 'Continue to shelf' }}
          </button>
        </div>
      </div>

      <div
        v-if="showFinalSilhouettePage"
        class="final-silhouette"
        role="dialog"
        aria-modal="true"
        aria-labelledby="final-silhouette-heading"
      >
        <div class="final-silhouette-bg" aria-hidden="true"></div>
        <div class="final-silhouette-glow" aria-hidden="true"></div>
        <div class="final-silhouette-inner">
          <div class="final-silhouette-figure" aria-hidden="true"></div>

          <div class="final-silhouette-panel">
            <div class="final-silhouette-caption">
              <p class="final-silhouette-overline">Wish sky</p>
              <h2 id="final-silhouette-heading" class="final-silhouette-heading">
                Every dream is now one figure
              </h2>
              <p class="final-silhouette-sub">
                The constellations gather into a single silhouette to remember your journey.
              </p>
            </div>

            <button
              type="button"
              class="final-silhouette-continue"
              :disabled="isTransitioning"
              @click="dismissFinalSilhouetteToJourney"
            >
              Continue to shelf
            </button>
          </div>
        </div>
      </div>
    </section>
  </main>
</template>
