<script setup lang="ts">
import {
  computed,
  onBeforeUpdate,
  onMounted,
  onUnmounted,
  ref,
  type ComponentPublicInstance,
} from 'vue'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { createWorker, PSM } from 'tesseract.js'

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
const wishScrollRef = ref<HTMLElement | null>(null)
const signatureCanvasRef = ref<HTMLCanvasElement | null>(null)
const petalRefs = ref<HTMLElement[]>([])
const sparkRefs = ref<HTMLElement[]>([])
const fallenRefs = ref<HTMLElement[]>([])
const transitionParticleRefs = ref<HTMLElement[]>([])
const wishParticleRefs = ref<HTMLElement[]>([])
const journeyCardRefs = ref<HTMLElement[]>([])
const activePage = ref<'flower' | 'wish' | 'final' | 'journey'>('flower')
const selectedWishCardIndex = ref(0)
const isSigning = ref(false)
const hasSignature = ref(false)
const submittedSignatureData = ref<string | null>(null)
const recognizedSignatureText = ref('')
const isRecognizingSignature = ref(false)
const finalProfileName = ref('')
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
    title: '첫 번째 숨',
    summary: '조용한 빛이 먼저 머물고, 그다음에 길이 보입니다.',
    overline: 'Moonlight Direction',
    focusTitle: '은은한 빛이 당신의 방향을 정합니다',
    focusDescription: '빛의 결을 따라 걸으면 장면의 중심이 또렷해지고, 다음 이야기의 첫 문장이 열립니다.',
    chips: ['quiet glow', 'north path', 'gentle tone'],
  },
  {
    label: 'Petals',
    title: '두 번째 결',
    summary: '흩어진 꽃잎은 아래로 내려와 기억처럼 쌓입니다.',
    overline: 'Petal Memory',
    focusTitle: '꽃잎은 지나간 순간을 바닥에 남깁니다',
    focusDescription: '스크롤이 내려갈수록 꽃잎의 흐름이 쌓이고, 장면은 단순한 배경이 아닌 기억의 층을 갖게 됩니다.',
    chips: ['soft fall', 'memory bed', 'pastel echo'],
  },
  {
    label: 'Promise',
    title: '세 번째 약속',
    summary: '이 장면은 다음 이야기로 이어지는 숨결 같은 순간입니다.',
    overline: 'Promise Gate',
    focusTitle: '이 페이지는 다음 챕터로 이어지는 문입니다',
    focusDescription: '상호작용한 요소를 따라 다음 장면으로 넘어가면 이야기의 연속성이 더 강하게 느껴집니다.',
    chips: ['next chapter', 'portal hint', 'story link'],
  },
]
const journeyBooks: JourneyBook[] = [
  {
    id: 'moonlit-garden',
    tone: 'lavender',
    label: 'Chapter I',
    title: '달빛 정원의 비밀',
    subtitle: 'The Moonlit Garden',
    description: '달빛이 닿는 곳마다 피어나는 정원. 그 중심에는 오래된 약속 한 줄이 잠들어 있습니다.',
    chapters: 7,
    duration: '12분',
    motif: 'lavender · soft glow',
  },
  {
    id: 'tide-letters',
    tone: 'blue',
    label: 'Chapter II',
    title: '파도가 보낸 편지',
    subtitle: 'Letters of the Tide',
    description: '바다 끝에서 매일 같은 시간에 도착하는 푸른 편지. 답장을 적기 시작한 순간 이야기가 움직입니다.',
    chapters: 9,
    duration: '15분',
    motif: 'blue · gentle wave',
  },
  {
    id: 'pink-lullaby',
    tone: 'pink',
    label: 'Chapter III',
    title: '분홍빛 자장가',
    subtitle: 'A Pink Lullaby',
    description: '밤이 깊어질수록 또렷해지는 노랫소리를 따라가면, 잊고 있던 어린 마음과 마주하게 됩니다.',
    chapters: 6,
    duration: '10분',
    motif: 'pink · quiet song',
  },
  {
    id: 'ivory-compass',
    tone: 'ivory',
    label: 'Chapter IV',
    title: '상아빛 나침반',
    subtitle: 'The Ivory Compass',
    description: '바늘이 가리키는 방향은 북쪽이 아니라, 당신이 가장 다정했던 순간입니다.',
    chapters: 8,
    duration: '14분',
    motif: 'ivory · steady north',
  },
  {
    id: 'gold-feather',
    tone: 'gold',
    label: 'Chapter V',
    title: '황금빛 깃털',
    subtitle: 'The Gilded Feather',
    description: '하늘에서 떨어진 한 장의 깃털을 따라 날아오른 작은 영웅의 첫 번째 비행 이야기.',
    chapters: 10,
    duration: '18분',
    motif: 'gold · brave flight',
  },
  {
    id: 'lavender-bell',
    tone: 'lavender',
    label: 'Chapter VI',
    title: '라벤더 종소리',
    subtitle: 'The Lavender Bell',
    description: '한 번 울리면 잊고 싶은 일이 옅어지고, 두 번 울리면 다시 만나고 싶은 사람이 떠오릅니다.',
    chapters: 5,
    duration: '9분',
    motif: 'lavender · soft chime',
  },
  {
    id: 'blue-lantern',
    tone: 'blue',
    label: 'Chapter VII',
    title: '푸른 등불 길',
    subtitle: 'Path of Blue Lanterns',
    description: '어두운 숲을 가로지르는 푸른 등불들. 마지막 등불 앞에 서면 비로소 길의 의미가 보입니다.',
    chapters: 8,
    duration: '13분',
    motif: 'blue · guiding light',
  },
  {
    id: 'pink-promise',
    tone: 'pink',
    label: 'Chapter VIII',
    title: '내일에게 보내는 약속',
    subtitle: 'A Promise to Tomorrow',
    description: '오늘의 작은 다정함을 한 줄씩 모아 내일에게 보내는, 가장 부드러운 모험의 마지막 챕터.',
    chapters: 6,
    duration: '11분',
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
let transitionTween: gsap.core.Timeline | null = null
let resizeTimer: number | null = null
let resizeHandler: (() => void) | null = null
const hasTransitioned = ref(false)
const isTransitioning = ref(false)
const isWishPage = computed(() => activePage.value === 'wish')
const isFinalPage = computed(() => activePage.value === 'final')
const isJourneyPage = computed(() => activePage.value === 'journey')
const selectedWishCard = computed(() => wishStoryCards[selectedWishCardIndex.value])
const journeyActiveIndex = ref(0)
const selectedJourneyBook = computed(() => journeyBooks[journeyActiveIndex.value])
let journeyPointerActive = false
let journeyPointerStartX = 0
let journeyPointerLastX = 0
let journeyPointerId: number | null = null
let journeyWheelLockUntil = 0
let journeyKeyHandler: ((event: KeyboardEvent) => void) | null = null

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
  signatureLastPoint = null
  signatureLastMidPoint = null
}

const toProfileName = (recognized: string): string => {
  if (!recognized || recognized === 'UNREADABLE') {
    return 'UNKNOWN'
  }

  return recognized
}

const getSignatureBounds = (
  imageData: Uint8ClampedArray,
  width: number,
  height: number,
): { minX: number; minY: number; maxX: number; maxY: number } | null => {
  let minX = width
  let minY = height
  let maxX = -1
  let maxY = -1

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const idx = (y * width + x) * 4
      const alpha = imageData[idx + 3]
      if (alpha < 8) {
        continue
      }

      minX = Math.min(minX, x)
      minY = Math.min(minY, y)
      maxX = Math.max(maxX, x)
      maxY = Math.max(maxY, y)
    }
  }

  if (maxX < 0 || maxY < 0) {
    return null
  }

  return { minX, minY, maxX, maxY }
}

const buildSignatureOcrCanvas = (canvas: HTMLCanvasElement): HTMLCanvasElement | null => {
  const sourceCtx = canvas.getContext('2d')
  if (!sourceCtx) {
    return null
  }

  const sourceImage = sourceCtx.getImageData(0, 0, canvas.width, canvas.height)
  const bounds = getSignatureBounds(sourceImage.data, canvas.width, canvas.height)
  if (!bounds) {
    return null
  }

  const pad = Math.max(14, Math.floor(Math.min(canvas.width, canvas.height) * 0.02))
  const cropX = Math.max(0, bounds.minX - pad)
  const cropY = Math.max(0, bounds.minY - pad)
  const cropW = Math.min(canvas.width - cropX, bounds.maxX - bounds.minX + pad * 2)
  const cropH = Math.min(canvas.height - cropY, bounds.maxY - bounds.minY + pad * 2)

  const cropped = document.createElement('canvas')
  cropped.width = Math.max(1, cropW)
  cropped.height = Math.max(1, cropH)

  const croppedCtx = cropped.getContext('2d')
  if (!croppedCtx) {
    return null
  }

  croppedCtx.fillStyle = '#ffffff'
  croppedCtx.fillRect(0, 0, cropped.width, cropped.height)
  croppedCtx.drawImage(canvas, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH)

  const scale = 3
  const output = document.createElement('canvas')
  output.width = Math.max(1, Math.floor(cropped.width * scale))
  output.height = Math.max(1, Math.floor(cropped.height * scale))

  const outputCtx = output.getContext('2d')
  if (!outputCtx) {
    return null
  }

  outputCtx.fillStyle = '#ffffff'
  outputCtx.fillRect(0, 0, output.width, output.height)
  outputCtx.drawImage(cropped, 0, 0, output.width, output.height)

  const image = outputCtx.getImageData(0, 0, output.width, output.height)
  const pixels = image.data

  for (let i = 0; i < pixels.length; i += 4) {
    const luminance = pixels[i] * 0.2126 + pixels[i + 1] * 0.7152 + pixels[i + 2] * 0.0722
    const value = luminance > 205 ? 255 : 0
    pixels[i] = value
    pixels[i + 1] = value
    pixels[i + 2] = value
    pixels[i + 3] = 255
  }

  outputCtx.putImageData(image, 0, 0)
  return output
}

const normalizeOcrText = (value: string): string => value.toUpperCase().replace(/[^A-Z]/g, '')

const recognizeSignature = async (canvas: HTMLCanvasElement): Promise<string> => {
  const ocrCanvas = buildSignatureOcrCanvas(canvas)
  if (!ocrCanvas) {
    return 'UNREADABLE'
  }

  const psmModes = [PSM.SINGLE_WORD, PSM.SINGLE_LINE]
  let best = { text: '', score: -1 }

  const worker = await createWorker('eng')

  try {
    for (const psm of psmModes) {
      try {
        await worker.setParameters({
          tessedit_pageseg_mode: psm,
          tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
          user_defined_dpi: '300',
        })

        const { data } = await worker.recognize(ocrCanvas)

        const normalized = normalizeOcrText(data.text)
        const confidence = typeof data.confidence === 'number' ? data.confidence : 0
        const score = confidence + normalized.length * 2

        if (score > best.score) {
          best = { text: normalized, score }
        }
      } catch {
        // Skip failed pass and keep best from other mode.
      }
    }
  } finally {
    await worker.terminate()
  }

  return best.text || 'UNREADABLE'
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

  const revealBlocks = gsap.utils.toArray<HTMLElement>('.wish-block:not(.wish-hero)')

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

  const heroTween = gsap.to('.wish-hero', {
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

const layoutJourneyCards = (animated = true): void => {
  const cards = journeyCardRefs.value
  const total = cards.length
  if (total === 0) {
    return
  }

  const center = journeyActiveIndex.value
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
    const blur = absOffset === 0 ? 0 : Math.min(6, absOffset * 1.6)

    gsap.to(card, {
      xPercent: -50,
      yPercent: -50,
      x,
      scale,
      opacity,
      rotateY,
      zIndex: z,
      filter: `blur(${blur}px)`,
      duration: animated ? 0.85 : 0,
      ease: 'power3.out',
      pointerEvents: absOffset === 0 ? 'auto' : 'none',
      overwrite: 'auto',
    })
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
  journeyPointerId = event.pointerId
  journeyStageRef.value.setPointerCapture(event.pointerId)
}

const handleJourneyPointerMove = (event: PointerEvent): void => {
  if (!journeyPointerActive) return
  journeyPointerLastX = event.clientX
}

const handleJourneyPointerUp = (event: PointerEvent): void => {
  if (!journeyPointerActive) return
  const stage = journeyStageRef.value
  const total = journeyCardRefs.value.length
  const delta = journeyPointerLastX - journeyPointerStartX

  journeyPointerActive = false
  if (stage && journeyPointerId !== null && stage.hasPointerCapture(journeyPointerId)) {
    stage.releasePointerCapture(journeyPointerId)
  }
  journeyPointerId = null

  if (total === 0) return

  const stageWidth = stage?.getBoundingClientRect().width ?? 960
  const step = Math.max(60, Math.min(160, stageWidth / 8))

  if (Math.abs(delta) < 24) {
    return
  }

  const stepsRaw = Math.round(-delta / step)
  const steps = Math.max(-3, Math.min(3, stepsRaw))
  if (steps === 0) {
    journeyGoTo(journeyActiveIndex.value + (delta < 0 ? 1 : -1))
  } else {
    journeyGoTo(journeyActiveIndex.value + steps)
  }
  void event
}

const handleJourneyWheel = (event: WheelEvent): void => {
  if (isTransitioning.value || !isJourneyPage.value) return
  event.preventDefault()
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

const startJourneyScene = (): void => {
  if (!journeySceneRef.value) return

  prepareJourneyScene()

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
  submittedSignatureData.value = canvas ? canvas.toDataURL('image/png') : null
  try {
    recognizedSignatureText.value = await recognizeSignature(canvas)
  } catch {
    recognizedSignatureText.value = 'UNREADABLE'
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

const beginJourneyFromFinal = (): void => {
  if (isTransitioning.value || !finalSceneRef.value || !journeySceneRef.value) {
    return
  }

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
})

onMounted(() => {
  prepareFlowerScene()
  resizeSignatureCanvas()
  startPetalScene()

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
        layoutJourneyCards(false)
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
      // 향후 책 진입 액션과 연결 가능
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
        opacity: 0,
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
          <section class="wish-hero wish-block">
            <div class="wish-header">
              <p class="wish-overline">The Second Page</p>
              <span class="wish-badge">Portal Opened</span>
            </div>
            <h1>The Night Garden Awaits</h1>
            <p class="wish-lead">
              꽃잎이 내려앉은 길 위에서, 다음 장면의 이야기가 천천히 펼쳐집니다.
            </p>
          </section>

          <section class="wish-story-grid wish-block">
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
              <h2>{{ card.title }}</h2>
              <p>{{ card.summary }}</p>
            </button>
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

          <section class="wish-signature-block wish-block">
            <div class="wish-signature-header">
              <p class="wish-highlight-overline">Signature</p>
              <button
                class="wish-signature-clear"
                type="button"
                :disabled="!hasSignature"
                @click="clearSignature"
              >
                Clear
              </button>
            </div>

            <h2>마지막 페이지에 당신의 서명을 남겨주세요</h2>
            <p class="wish-signature-desc">
              손글씨처럼 자유롭게 그릴 수 있습니다. 모바일에서는 손가락으로 바로 서명할 수 있어요.
            </p>

            <div class="wish-signature-pad" :class="{ 'is-signed': hasSignature }">
              <canvas
                ref="signatureCanvasRef"
                class="wish-signature-canvas"
                @pointerdown="startSignature"
                @pointermove="drawSignature"
                @pointerup="stopSignature"
                @pointerleave="stopSignature"
                @pointercancel="stopSignature"
              ></canvas>
              <p v-if="!hasSignature" class="wish-signature-hint">Sign here</p>
            </div>

            <p class="wish-signature-status">
              {{ hasSignature ? '서명이 저장된 상태입니다.' : '아래 영역에 사인을 그려보세요.' }}
            </p>

            <button
              class="wish-submit-button"
              type="button"
              :disabled="!hasSignature || isTransitioning || isRecognizingSignature"
              @click="submitSignature"
            >
              {{ isRecognizingSignature ? 'Recognizing...' : 'OK, Submit Signature' }}
            </button>
          </section>
        </div>
      </div>
    </section>

    <section ref="finalSceneRef" class="final-scene" aria-label="final scene">
      <div class="final-glow" aria-hidden="true"></div>
      <div class="final-content">
        <p class="final-overline">Story Character</p>
        <h1>동화 속 주인공 정보창</h1>
        <p class="final-intro">
          당신이 남긴 서명으로 주인공 이름이 정해졌어요.
          아래 카드에서 오늘의 동화 주인공 설정을 확인해보세요.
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
            </p>
          </header>

          <div class="final-fairy-grid">
            <article class="final-fairy-card">
              <h3>성격</h3>
              <p>조용하지만 용감하고, 중요한 순간엔 먼저 손을 내미는 타입.</p>
            </article>

            <article class="final-fairy-card">
              <h3>마법 속성</h3>
              <p>달빛과 꽃잎을 다루는 치유 계열. 밤이 깊을수록 힘이 또렷해짐.</p>
            </article>

            <article class="final-fairy-card">
              <h3>동행 친구</h3>
              <p>별가루를 모으는 작은 여우. 길을 잃으면 먼저 빛을 켜서 안내해줌.</p>
            </article>

            <article class="final-fairy-card">
              <h3>오늘의 소원</h3>
              <p>지나간 장면의 마음을 잊지 않고, 다음 장면에서 더 따뜻해지기.</p>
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
      <div class="journey-aurora" aria-hidden="true">
        <span class="journey-aurora-orb journey-aurora-orb-one"></span>
        <span class="journey-aurora-orb journey-aurora-orb-two"></span>
        <span class="journey-aurora-orb journey-aurora-orb-three"></span>
      </div>

      <div class="journey-shell">
        <header class="journey-header">
          <p class="journey-overline">The Library of Beginnings</p>
          <h1>당신의 다음 여정을 골라보세요</h1>
          <p class="journey-lead">
            한 권을 펼치면 그 챕터의 결을 따라 새로운 장면이 시작됩니다.
            드래그하거나, 화살표 키로 책장을 넘겨보세요.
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

          <div class="journey-cards" aria-roledescription="carousel">
            <button
              v-for="(book, index) in journeyBooks"
              :key="`journey-${book.id}`"
              :ref="setJourneyCardRef"
              class="journey-card"
              :class="[`journey-tone-${book.tone}`, { 'is-active': index === journeyActiveIndex }]"
              type="button"
              :aria-label="`${book.label} – ${book.title}`"
              :aria-current="index === journeyActiveIndex"
              :tabindex="index === journeyActiveIndex ? 0 : -1"
              @click="selectJourneyCard(index)"
            >
              <span class="journey-card-glow" aria-hidden="true"></span>
              <span class="journey-card-spine" aria-hidden="true"></span>
              <span class="journey-card-cover">
                <span class="journey-card-corner" aria-hidden="true"></span>
                <span class="journey-card-label">{{ book.label }}</span>
                <span class="journey-card-title">{{ book.title }}</span>
                <span class="journey-card-subtitle">{{ book.subtitle }}</span>
                <span class="journey-card-motif">{{ book.motif }}</span>
                <span class="journey-card-stamp" aria-hidden="true">REVE</span>
              </span>
            </button>
          </div>

          <button
            class="journey-nav journey-nav-prev"
            type="button"
            aria-label="이전 책"
            :disabled="isTransitioning"
            @click="journeyPrev"
          >
            ‹
          </button>
          <button
            class="journey-nav journey-nav-next"
            type="button"
            aria-label="다음 책"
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
              <dt>챕터</dt>
              <dd>{{ selectedJourneyBook.chapters }}</dd>
            </div>
            <div>
              <dt>읽는 시간</dt>
              <dd>{{ selectedJourneyBook.duration }}</dd>
            </div>
            <div>
              <dt>모티프</dt>
              <dd>{{ selectedJourneyBook.motif }}</dd>
            </div>
          </dl>
        </section>

        <div class="journey-controls">
          <div class="journey-indicators" role="tablist" aria-label="여정 책 목록">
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
              @click="selectJourneyCard(journeyActiveIndex)"
            >
              <span>Open “{{ selectedJourneyBook.title }}”</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  </main>
</template>
