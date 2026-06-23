<script setup lang="ts">
import type { Swiper as SwiperClass } from 'swiper'
import { Keyboard } from 'swiper/modules'
import { Swiper, SwiperSlide } from 'swiper/vue'
import { computed, onBeforeUnmount, onMounted, ref, watch, nextTick } from 'vue'
import 'swiper/css'
import {
  getJourneyStory,
  getJourneySummary,
  type JourneyBranchStory,
  type JourneySummary,
} from './journeyStories'

type PetalTone = 'lavender' | 'blue' | 'pink' | 'ivory' | 'gold'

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

type ChapterPage = {
  kind: 'chapter-title' | 'chapter-body'
  chapterIndex: number
  title?: string
  body?: string[]
}

type ReaderSlide =
  | { key: string; kind: 'cover' }
  | { key: string; kind: 'prologue' }
  | { key: string; kind: 'chapter-title'; chapterIndex: number; title: string }
  | { key: string; kind: 'body'; paragraphs: string[] }
  | { key: string; kind: 'summary'; title: string; lines: string[] }
  | {
      key: string
      kind: 'choice'
      prompt: string
      options: { id: string; label: string }[]
    }
  | { key: string; kind: 'branch'; label: string; endingTitle: string }
  | { key: string; kind: 'fin' }
  | { key: string; kind: 'back' }

const props = defineProps<{
  book: JourneyBook
}>()

const emit = defineEmits<{
  (event: 'close', payload: { completed: boolean }): void
}>()

const swiperModules = [Keyboard]

const chapterTitles = [
  'First Breath',
  'The Forgotten Promise',
  'Footprints in Moonlight',
  'A Letter the Wind Brought',
  'Song of the Sleeping Garden',
  'Where the Stars Paused',
  'The Returning Echo',
  'The Last Lantern',
  'One Step Toward Tomorrow',
  'The Awakened Promise',
]

const motifLines: Record<PetalTone, string[]> = {
  lavender: [
    'In the garden where lavender lingered, time slipped quietly along its grain.',
    'Moonlight slid between leaves and softly called a name half-forgotten.',
    'Each step pressed a small song into the soil.',
    'An old sheet of paper brushed the wind open—promise, reread.',
    'Starlight taught how to stay inside the heart, not only on the path.',
  ],
  blue: [
    'The night sea ran deep and dark; blue lanterns lined the far edge.',
    'Waves left one letter at the same hour, same patch of sand.',
    'The wind was cold—only the promise in your palm stayed warm.',
    'Beyond the horizon someone watched the same star.',
    'After one line of reply, the sea finally went still.',
  ],
  pink: [
    'Pink dusk leaned on the sill; a younger heart stirred awake.',
    'A forgotten lullaby drifted in from nowhere.',
    'A single petal settled on the page without a sound.',
    'Today’s kindness became tomorrow’s smallest vow.',
    'When eyes closed, the gentlest scene arrived first.',
  ],
  ivory: [
    'The compass needle aimed not north but your kindest hour.',
    'Under an ivory sky you saw the road had never vanished.',
    'New footprints overlaid the old without apology.',
    'Wind taught stillness more than direction.',
    'Behind you, one small light already burned.',
  ],
  gold: [
    'A gilded feather touched your hand and the ground grew light.',
    'The sky was not fear but the freest shape of promise.',
    'Sun scattered through clouds like the next page turning.',
    'No wings yet—the heart had already risen.',
    'Knowing there was somewhere to return—that was courage.',
  ],
}

const chapterPages = computed<ChapterPage[]>(() => {
  const pages: ChapterPage[] = []
  const lines = motifLines[props.book.tone]

  for (let i = 0; i < props.book.chapters; i += 1) {
    const title = chapterTitles[i % chapterTitles.length]

    pages.push({
      kind: 'chapter-title',
      chapterIndex: i + 1,
      title,
    })

    const bodyLines = [
      lines[(i * 2) % lines.length],
      lines[(i * 2 + 1) % lines.length],
      lines[(i * 2 + 2) % lines.length],
    ]
    pages.push({
      kind: 'chapter-body',
      chapterIndex: i + 1,
      title,
      body: bodyLines,
    })
  }

  return pages
})

const branchStory = computed(() => getJourneyStory(props.book.id))
const summary = computed<JourneySummary>(() => getJourneySummary(props.book.id))
const choiceKey = ref<string | null>(null)

watch(
  () => props.book.id,
  () => {
    choiceKey.value = null
  },
)

function buildLegacyReaderSlides(): ReaderSlide[] {
  const slides: ReaderSlide[] = [
    { key: 'cover', kind: 'cover' },
    { key: 'prologue', kind: 'prologue' },
  ]
  for (const page of chapterPages.value) {
    if (page.kind === 'chapter-title') {
      slides.push({
        key: `ch-${page.chapterIndex}-t`,
        kind: 'chapter-title',
        chapterIndex: page.chapterIndex,
        title: page.title ?? '',
      })
    } else {
      slides.push({
        key: `ch-${page.chapterIndex}-b`,
        kind: 'body',
        paragraphs: page.body ?? [],
      })
    }
  }
  slides.push({
    key: 'summary',
    kind: 'summary',
    title: summary.value.title,
    lines: summary.value.lines,
  })
  slides.push({
    key: 'summary',
    kind: 'summary',
    title: summary.value.title,
    lines: summary.value.lines,
  })
  slides.push({ key: 'fin', kind: 'fin' }, { key: 'back', kind: 'back' })
  return slides
}

function buildBranchReaderSlides(
  branch: JourneyBranchStory,
  chosen: string | null,
): ReaderSlide[] {
  const slides: ReaderSlide[] = [
    { key: 'cover', kind: 'cover' },
    { key: 'prologue', kind: 'prologue' },
  ]
  branch.introSlides.forEach((paragraphs, i) => {
    slides.push({ key: `intro-${i}`, kind: 'body', paragraphs })
  })
  if (!chosen) {
    slides.push({
      key: 'choice',
      kind: 'choice',
      prompt: branch.choicePrompt,
      options: branch.choices.map((c) => ({ id: c.id, label: c.label })),
    })
    slides.push({
      key: 'summary',
      kind: 'summary',
      title: summary.value.title,
      lines: summary.value.lines,
    })
    slides.push({ key: 'fin', kind: 'fin' }, { key: 'back', kind: 'back' })
    return slides
  }
  const opt = branch.choices.find((c) => c.id === chosen)
  slides.push({
    key: 'branch',
    kind: 'branch',
    label: opt?.label ?? chosen,
    endingTitle: opt?.endingTitle ?? 'The path unfolds',
  })
  if (opt) {
    opt.endingSlides.forEach((paragraphs, i) => {
      slides.push({ key: `end-${i}`, kind: 'body', paragraphs })
    })
  }
  slides.push({ key: 'fin', kind: 'fin' }, { key: 'back', kind: 'back' })
  return slides
}

const readerSlides = computed<ReaderSlide[]>(() => {
  const branch = branchStory.value
  if (branch) {
    return buildBranchReaderSlides(branch, choiceKey.value)
  }
  return buildLegacyReaderSlides()
})

const swiperComponentKey = computed(
  () => `${props.book.id}-${choiceKey.value ?? 'choose'}`,
)

const swiperInitialIndex = computed(() => {
  const branch = branchStory.value
  if (!branch || !choiceKey.value) {
    return 0
  }
  return 2 + branch.introSlides.length
})

const showBranchHint = computed(
  () => Boolean(branchStory.value) && choiceKey.value === null,
)

const summarySlideIndex = computed(() =>
  readerSlides.value.findIndex((slide) => slide.kind === 'summary'),
)

const swiperInstance = ref<SwiperClass | null>(null)
const closeBtnRef = ref<HTMLButtonElement | null>(null)
const currentPageLabel = ref('Cover')

const syncLabel = (activeIndex: number): void => {
  const slides = readerSlides.value
  const total = slides.length
  const slide = slides[activeIndex]
  if (!slide) {
    currentPageLabel.value = '—'
    return
  }
  if (slide.kind === 'cover') {
    currentPageLabel.value = 'Cover'
  } else if (slide.kind === 'back') {
    currentPageLabel.value = 'Back'
  } else if (slide.kind === 'fin') {
    currentPageLabel.value = 'End'
  } else if (slide.kind === 'summary') {
    currentPageLabel.value = 'Summary'
  } else if (slide.kind === 'choice') {
    currentPageLabel.value = 'Choose'
  } else if (slide.kind === 'branch') {
    currentPageLabel.value = 'Ending'
  } else {
    currentPageLabel.value = `Page ${activeIndex} / ${Math.max(0, total - 1)}`
  }
}

const onSwiper = (swiper: SwiperClass): void => {
  swiperInstance.value = swiper
  syncLabel(swiper.activeIndex)
}

const onSlideChange = (swiper: SwiperClass): void => {
  syncLabel(swiper.activeIndex)
}

const nextPage = (): void => {
  swiperInstance.value?.slideNext()
}

const prevPage = (): void => {
  swiperInstance.value?.slidePrev()
}

const goToSummary = (): void => {
  const idx = summarySlideIndex.value
  if (idx >= 0) {
    swiperInstance.value?.slideTo(idx)
  }
}

const goToEnd = (): void => {
  const idx = readerSlides.value.findIndex((slide) => slide.kind === 'fin')
  if (idx >= 0) {
    swiperInstance.value?.slideTo(idx)
  }
}

function selectChoice(optionId: string): void {
  choiceKey.value = optionId
}

function closePayload(): { completed: boolean } {
  const swiper = swiperInstance.value
  if (!swiper) {
    return { completed: false }
  }
  const slide = readerSlides.value[swiper.activeIndex]
  const completed = slide?.kind === 'fin' || slide?.kind === 'back' || slide?.kind === 'summary'
  return { completed }
}

const handleClose = (): void => {
  emit('close', closePayload())
}

const handleKeydown = (event: KeyboardEvent): void => {
  if (event.key === 'ArrowRight') {
    event.preventDefault()
    nextPage()
  } else if (event.key === 'ArrowLeft') {
    event.preventDefault()
    prevPage()
  } else if (event.key === 'Escape') {
    event.preventDefault()
    handleClose()
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
  // focus the close button when the reader mounts for accessibility
  nextTick(() => {
    closeBtnRef.value?.focus()
  })
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <div class="book-reader">
    <div class="book-reader-aurora" aria-hidden="true">
      <span class="book-reader-orb book-reader-orb-a" :class="`tone-${book.tone}`"></span>
      <span class="book-reader-orb book-reader-orb-b"></span>
      <span class="book-reader-orb book-reader-orb-c"></span>
    </div>

    <div class="book-reader-desk" aria-hidden="true">
      <span class="book-reader-candle book-reader-candle-left">
        <span class="book-reader-candle-flame"></span>
        <span class="book-reader-candle-glow"></span>
      </span>
      <span class="book-reader-candle book-reader-candle-right">
        <span class="book-reader-candle-flame"></span>
        <span class="book-reader-candle-glow"></span>
      </span>
    </div>

    <header class="book-reader-header">
      <button class="book-reader-close" type="button" ref="closeBtnRef" @click="handleClose">
        <span aria-hidden="true">←</span>
        <span>Close Book</span>
      </button>
      <div class="book-reader-meta">
        <p class="book-reader-meta-overline">{{ book.label }}</p>
        <h2 class="book-reader-meta-title">{{ book.title }}</h2>
      </div>
      <div class="book-reader-progress">
        <div class="sr-only" aria-live="polite">{{ currentPageLabel }}</div>
        <span>{{ currentPageLabel }}</span>
      </div>
    </header>

    <div class="book-reader-stage">
      <button
        class="book-reader-nav book-reader-nav-prev"
        type="button"
        aria-label="Previous page"
        @click="prevPage"
      >
        ‹
      </button>

      <div class="book-volume">
        <div class="book-block" :class="`tone-${book.tone}`">
          <div class="book-spine-edge" aria-hidden="true">
            <span class="book-spine-shine"></span>
          </div>
          <div class="book-board">
            <div class="book-board-inner">
              <div class="book-flip-mount">
        <Swiper
          :key="swiperComponentKey"
          class="book-swiper"
          :class="`tone-${book.tone}`"
          :modules="swiperModules"
          :slides-per-view="1"
          :space-between="0"
          :speed="420"
          :keyboard="{ enabled: true }"
          :initial-slide="swiperInitialIndex"
          watch-overflow
          @swiper="onSwiper"
          @slide-change="onSlideChange"
        >
          <SwiperSlide
            v-for="(slide, slideIdx) in readerSlides"
            :key="`${swiperComponentKey}-${slideIdx}-${slide.key}`"
            class="book-slide"
          >
            <div v-if="slide.kind === 'cover'" class="book-page book-page-cover">
              <div class="book-cover-content">
                <p class="book-cover-overline">{{ book.label }}</p>
                <h1 class="book-cover-title">{{ book.title }}</h1>
                <p class="book-cover-subtitle">{{ book.subtitle }}</p>
                <span class="book-cover-emblem" aria-hidden="true">✦</span>
                <p class="book-cover-motif">{{ book.motif }}</p>
                <span class="book-cover-stamp">REVE LIBRARY</span>
                <button class="book-cover-summary" type="button" @click="goToSummary">
                  View summary
                </button>
              </div>
            </div>

            <div v-else-if="slide.kind === 'prologue'" class="book-page book-page-front">
              <div class="book-page-content book-page-content-center">
                <p class="book-page-overline">Prologue</p>
                <h2>{{ book.subtitle }}</h2>
                <p class="book-page-prologue">{{ book.description }}</p>
                <div class="book-page-divider" aria-hidden="true">✦</div>
                <p class="book-page-credit">{{ book.chapters }} chapters · {{ book.duration }}</p>
              </div>
            </div>

            <div
              v-else-if="slide.kind === 'chapter-title'"
              class="book-page book-page-chapter-title"
              :aria-label="`Chapter ${slide.chapterIndex}: ${slide.title}`"
            >
              <div class="book-page-content book-page-content-center">
                <h2 class="book-page-chapter-name">{{ slide.title }}</h2>
                <span class="book-page-divider" aria-hidden="true">— ✦ —</span>
              </div>
            </div>

            <div v-else-if="slide.kind === 'body'" class="book-page book-page-body">
              <div class="book-page-content">
                <p
                  v-for="(line, lineIdx) in slide.paragraphs"
                  :key="`${slide.key}-ln-${lineIdx}`"
                  class="book-page-line"
                >
                  {{ line }}
                </p>
              </div>
            </div>

            <div v-else-if="slide.kind === 'summary'" class="book-page book-page-summary">
              <div class="book-page-content book-page-content-center">
                <p class="book-page-overline">Summary</p>
                <h2 class="book-page-summary-title">{{ slide.title }}</h2>
                <div class="book-page-summary-lines">
                  <p
                    v-for="(line, lineIdx) in slide.lines"
                    :key="`${slide.key}-sum-${lineIdx}`"
                    class="book-page-line"
                  >
                    {{ line }}
                  </p>
                </div>
                <button class="book-page-summary-button" type="button" @click="goToEnd">
                  Finish reading
                </button>
              </div>
            </div>

            <div v-else-if="slide.kind === 'choice'" class="book-page book-page-body book-page-choice">
              <div class="book-page-content book-page-content-center">
                <p class="book-page-overline">Branch</p>
                <h2 class="book-choice-prompt">{{ slide.prompt }}</h2>
                <div class="book-choice-actions" role="group" :aria-label="slide.prompt">
                  <button
                    v-for="opt in slide.options"
                    :key="opt.id"
                    type="button"
                    class="book-choice-btn"
                    @click="selectChoice(opt.id)"
                  >
                    {{ opt.label }}
                  </button>
                </div>
                <p class="book-choice-hint">Your ending changes with this choice.</p>
              </div>
            </div>

            <div v-else-if="slide.kind === 'branch'" class="book-page book-page-body book-page-branch">
              <div class="book-page-content book-page-content-center">
                <p class="book-page-overline">Your path</p>
                <h2 class="book-branch-title">{{ slide.endingTitle }}</h2>
                <p class="book-branch-sub">
                  You chose: <em>{{ slide.label }}</em>
                </p>
                <div class="book-page-divider" aria-hidden="true">✦</div>
                <p class="book-branch-continue">Turn the page to read how this volume closes.</p>
              </div>
            </div>

            <div v-else-if="slide.kind === 'fin'" class="book-page book-page-end">
              <div class="book-page-content book-page-content-center">
                <span class="book-page-end-mark">FIN</span>
                <p class="book-page-end-note">Close this volume—your journey shelf waits.</p>
                <button class="book-page-end-button" type="button" @click="handleClose">
                  Back to journeys
                </button>
              </div>
            </div>

            <div v-else-if="slide.kind === 'back'" class="book-page book-page-back">
              <div class="book-cover-content">
                <span class="book-cover-emblem" aria-hidden="true">✦</span>
                <p class="book-cover-motif">{{ book.motif }}</p>
                <span class="book-cover-stamp">REVE LIBRARY</span>
              </div>
            </div>
          </SwiperSlide>
        </Swiper>
              </div>
            </div>
          </div>
        </div>
      </div>

      <button
        class="book-reader-nav book-reader-nav-next"
        type="button"
        aria-label="Next page"
        @click="nextPage"
      >
        ›
      </button>
    </div>

    <footer class="book-reader-footer">
      <p v-if="showBranchHint" class="book-reader-tip">
        Swipe or ← / → · At the branch page, tap an option to change the ending
      </p>
      <p v-else class="book-reader-tip">Swipe or ← / → to turn pages</p>
    </footer>
  </div>
</template>

<style scoped>
.book-reader {
  position: absolute;
  inset: 0;
  display: grid;
  grid-template-rows: auto 1fr auto;
  gap: clamp(1rem, 2vw, 1.35rem);
  padding: clamp(1.25rem, 3vw, 2rem) clamp(1.25rem, 4vw, 2.25rem);
  background: #141018;
  color: rgba(235, 230, 242, 0.92);
  overflow: hidden;
  z-index: 10;
}

.book-reader-aurora {
  position: absolute;
  inset: 0;
  pointer-events: none;
  filter: blur(72px);
  opacity: 0.22;
  mix-blend-mode: normal;
}

.book-reader-orb {
  position: absolute;
  border-radius: 50%;
}

.book-reader-orb-a {
  width: 42vw;
  height: 42vw;
  left: -8vw;
  top: -10vw;
  background: radial-gradient(circle, rgba(255, 196, 130, 0.65), transparent 64%);
}

.book-reader-orb-a.tone-lavender {
  background: radial-gradient(circle, rgba(196, 162, 232, 0.7), transparent 64%);
}

.book-reader-orb-a.tone-blue {
  background: radial-gradient(circle, rgba(140, 178, 232, 0.7), transparent 64%);
}

.book-reader-orb-a.tone-pink {
  background: radial-gradient(circle, rgba(232, 168, 200, 0.7), transparent 64%);
}

.book-reader-orb-a.tone-ivory {
  background: radial-gradient(circle, rgba(255, 232, 200, 0.7), transparent 64%);
}

.book-reader-orb-a.tone-gold {
  background: radial-gradient(circle, rgba(255, 220, 130, 0.78), transparent 64%);
}

.book-reader-orb-b {
  width: 36vw;
  height: 36vw;
  right: -8vw;
  top: 10vw;
  background: radial-gradient(circle, rgba(168, 132, 232, 0.5), transparent 66%);
}

.book-reader-orb-c {
  width: 44vw;
  height: 44vw;
  left: 22vw;
  bottom: -16vw;
  background: radial-gradient(circle, rgba(232, 178, 130, 0.42), transparent 68%);
}

.book-reader-desk {
  display: none;
}

.book-reader-candle {
  display: none;
}

.book-reader-candle-left {
  display: none;
}

.book-reader-candle-right {
  display: none;
}

.book-reader-candle-flame {
  display: none;
  filter: blur(0.4px);
  animation: flameFlicker 1.6s ease-in-out infinite;
  transform-origin: 50% 100%;
}

.book-reader-candle-glow {
  display: none;
}

@keyframes flameFlicker {
  0%,
  100% {
    transform: translateX(-50%) scaleY(1) rotate(-2deg);
    opacity: 0.95;
  }
  50% {
    transform: translateX(-50%) scaleY(1.1) rotate(2deg);
    opacity: 1;
  }
}

@keyframes flameGlow {
  0%,
  100% {
    opacity: 0.55;
    transform: translateX(-50%) scale(1);
  }
  50% {
    opacity: 0.85;
    transform: translateX(-50%) scale(1.1);
  }
}

.book-reader-header {
  position: relative;
  z-index: 2;
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 1rem;
}

.book-reader-close {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.5rem 0.95rem;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: transparent;
  color: rgba(244, 236, 255, 0.92);
  font-family: inherit;
  font-size: 0.84rem;
  letter-spacing: 0.04em;
  cursor: pointer;
  transition:
    border-color 0.2s ease,
    background 0.2s ease;
}

.book-reader-close:hover {
  border-color: rgba(255, 255, 255, 0.28);
  background: rgba(255, 255, 255, 0.04);
}

.book-reader-meta {
  text-align: center;
}

.book-reader-meta-overline {
  margin: 0;
  font-size: 0.72rem;
  letter-spacing: 0.32em;
  text-transform: uppercase;
  color: rgba(255, 232, 168, 0.78);
}

.book-reader-meta-title {
  margin: 0.18rem 0 0;
  font-size: clamp(1.1rem, 2vw, 1.45rem);
  letter-spacing: -0.02em;
  color: rgba(248, 244, 255, 0.96);
}

.book-reader-progress {
  font-family: var(--mono, monospace);
  font-size: 0.78rem;
  letter-spacing: 0.18em;
  color: rgba(220, 198, 255, 0.78);
  text-align: right;
  min-width: 110px;
}

.book-reader-stage {
  position: relative;
  z-index: 2;
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: clamp(0.6rem, 1.6vw, 1.2rem);
  min-height: 0;
}

/* Hardcover volume: spine + boards + page block */
.book-volume {
  width: 100%;
  display: flex;
  justify-content: center;
  align-items: stretch;
  min-height: min(72vh, 720px);
  perspective: 1400px;
}

.book-block {
  display: flex;
  align-items: stretch;
  width: 100%;
  max-width: min(32rem, 92vw);
  filter: drop-shadow(12px 28px 48px rgba(0, 0, 0, 0.55))
    drop-shadow(-6px 0 22px rgba(0, 0, 0, 0.35));
}

.book-spine-edge {
  position: relative;
  flex: 0 0 clamp(11px, 2.4vw, 15px);
  border-radius: 7px 0 0 7px;
  background:
    repeating-linear-gradient(
      180deg,
      rgba(255, 255, 255, 0.04) 0 2px,
      transparent 2px 10px
    ),
    linear-gradient(
      90deg,
      rgba(0, 0, 0, 0.55) 0%,
      rgba(40, 28, 22, 0.95) 28%,
      rgba(55, 42, 32, 0.92) 72%,
      rgba(18, 12, 10, 0.88) 100%
    );
  box-shadow:
    inset -3px 0 6px rgba(0, 0, 0, 0.45),
    inset 2px 0 4px rgba(255, 255, 255, 0.06);
}

.book-spine-shine {
  position: absolute;
  left: 15%;
  top: 8%;
  bottom: 8%;
  width: 22%;
  border-radius: 2px;
  background: linear-gradient(
    90deg,
    transparent,
    rgba(255, 248, 220, 0.12),
    transparent
  );
  pointer-events: none;
}

.book-block.tone-lavender .book-spine-edge {
  background:
    repeating-linear-gradient(
      180deg,
      rgba(255, 255, 255, 0.035) 0 2px,
      transparent 2px 10px
    ),
    linear-gradient(90deg, #140e22 0%, #2a1f42 45%, #352852 100%);
}

.book-block.tone-blue .book-spine-edge {
  background:
    repeating-linear-gradient(
      180deg,
      rgba(255, 255, 255, 0.035) 0 2px,
      transparent 2px 10px
    ),
    linear-gradient(90deg, #070f1c 0%, #142a4a 50%, #1a3558 100%);
}

.book-block.tone-pink .book-spine-edge {
  background:
    repeating-linear-gradient(
      180deg,
      rgba(255, 255, 255, 0.04) 0 2px,
      transparent 2px 10px
    ),
    linear-gradient(90deg, #1c0f18 0%, #4a2840 48%, #5c3350 100%);
}

.book-block.tone-ivory .book-spine-edge {
  background:
    repeating-linear-gradient(
      180deg,
      rgba(255, 255, 255, 0.04) 0 2px,
      transparent 2px 10px
    ),
    linear-gradient(90deg, #2a2218 0%, #4d4030 50%, #5c4a38 100%);
}

.book-block.tone-gold .book-spine-edge {
  background:
    repeating-linear-gradient(
      180deg,
      rgba(255, 255, 255, 0.05) 0 2px,
      transparent 2px 10px
    ),
    linear-gradient(90deg, #241808 0%, #5c4010 45%, #463010 100%);
}

.book-board {
  flex: 1;
  min-width: 0;
  padding: 7px 9px 11px 5px;
  border-radius: 0 16px 16px 0;
  background: linear-gradient(
    165deg,
    rgba(52, 42, 34, 0.98) 0%,
    rgba(22, 18, 14, 1) 48%,
    rgba(35, 28, 22, 0.96) 100%
  );
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.07),
    inset 0 -2px 8px rgba(0, 0, 0, 0.35);
}

.book-board-inner {
  height: 100%;
  border-radius: 0 11px 11px 0;
  overflow: hidden;
  box-shadow:
    inset 0 0 0 1px rgba(0, 0, 0, 0.4),
    -2px 0 12px rgba(0, 0, 0, 0.25);
}

.book-flip-mount {
  width: 100%;
  height: 100%;
  min-height: min(72vh, 720px);
  overflow: hidden;
  border-radius: 0 9px 9px 0;
}

.book-flip-mount :deep(.swiper) {
  width: 100%;
  height: min(72vh, 720px);
}

.book-flip-mount :deep(.swiper-slide) {
  height: min(72vh, 720px);
  display: flex;
  box-sizing: border-box;
}

.book-slide {
  width: 100%;
}

.book-swiper {
  width: 100%;
}

.book-reader-nav {
  width: 50px;
  height: 50px;
  border-radius: 50%;
  border: 1px solid rgba(232, 218, 255, 0.36);
  background: rgba(40, 28, 90, 0.45);
  color: rgba(244, 236, 255, 0.95);
  font-size: 1.65rem;
  cursor: pointer;
  display: grid;
  place-items: center;
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  box-shadow: 0 14px 28px rgba(20, 12, 56, 0.45);
  transition:
    transform 0.22s ease,
    background 0.22s ease,
    border-color 0.22s ease;
}

.book-reader-nav:hover {
  transform: scale(1.06);
  background: rgba(60, 40, 130, 0.62);
  border-color: rgba(255, 232, 168, 0.6);
  box-shadow:
    0 18px 32px rgba(20, 12, 56, 0.5),
    0 0 22px rgba(255, 232, 168, 0.42);
}

.book-reader-footer {
  position: relative;
  z-index: 2;
  text-align: center;
}

.book-reader-tip {
  margin: 0;
  font-size: 0.78rem;
  letter-spacing: 0.16em;
  color: rgba(220, 198, 255, 0.62);
}

/* === Page chrome === */
.book-page {
  background:
    linear-gradient(180deg, rgba(255, 254, 250, 0.72) 0%, transparent 26%),
    radial-gradient(ellipse 115% 75% at 88% 12%, rgba(255, 246, 220, 0.52), transparent 58%),
    linear-gradient(135deg, #fcf6ea 0%, #f2e6d2 52%, #e6d5b8 100%);
  color: #3a2a18;
  display: flex;
  flex-direction: column;
  padding: clamp(1.35rem, 3vw, 2.35rem) clamp(1.2rem, 3.2vw, 2.05rem)
    clamp(1.35rem, 3vw, 2.35rem) clamp(1.55rem, 4vw, 2.65rem);
  font-family: 'Iowan Old Style', 'Apple Garamond', Georgia, serif;
  position: relative;
  overflow: hidden;
  box-sizing: border-box;
  width: 100%;
  flex: 1;
  min-height: 100%;
  border-radius: 0 2px 3px 0;
}

.book-page:not(.book-page-cover):not(.book-page-back) {
  box-shadow:
    inset 20px 0 36px -22px rgba(42, 28, 18, 0.16),
    inset 0 -1px 0 rgba(255, 255, 255, 0.35),
    inset -1px 0 0 rgba(62, 48, 32, 0.06);
}

.book-page::before {
  content: '';
  position: absolute;
  inset: 0;
  background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.7' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0.6  0 0 0 0 0.5  0 0 0 0 0.3  0 0 0 0.32 0'/></filter><rect width='100%25' height='100%25' filter='url(%23n)'/></svg>");
  opacity: 0.16;
  mix-blend-mode: multiply;
  pointer-events: none;
}

.book-page-cover::before,
.book-page-back::before {
  opacity: 0.06;
}

.book-page-cover::after,
.book-page-back::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(
    90deg,
    rgba(0, 0, 0, 0.42) 0%,
    rgba(0, 0, 0, 0.16) 18px,
    transparent 44px
  );
  pointer-events: none;
  z-index: 2;
}

.book-page-cover .book-cover-content,
.book-page-back .book-cover-content {
  position: relative;
  z-index: 3;
}

.book-page-content {
  position: relative;
  z-index: 1;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
}

.book-page-content-center {
  align-items: center;
  justify-content: center;
  text-align: center;
}

.book-page-overline {
  margin: 0;
  font-size: 0.78rem;
  letter-spacing: 0.32em;
  text-transform: uppercase;
  color: rgba(120, 80, 30, 0.72);
}

.book-page-content h2 {
  margin: 0;
  font-size: clamp(1.5rem, 2.4vw, 2rem);
  letter-spacing: -0.01em;
  color: #2d1c0c;
}

.book-page-chapter-name {
  font-family: var(--script, 'Apple Chancery', cursive);
  font-size: clamp(1.8rem, 3vw, 2.6rem);
  font-weight: 600;
  margin: 0.4rem 0;
  color: #3a2010;
}

.book-page-prologue {
  margin: 0;
  font-size: 1rem;
  line-height: 1.85;
  max-width: 28ch;
  font-style: italic;
  color: rgba(58, 32, 16, 0.86);
}

.book-page-credit {
  margin: 0.6rem 0 0;
  font-family: var(--mono, monospace);
  font-size: 0.78rem;
  letter-spacing: 0.18em;
  color: rgba(120, 80, 30, 0.6);
}

.book-page-divider {
  display: inline-block;
  font-size: 1.1rem;
  margin: 0.5rem 0;
  color: rgba(120, 80, 30, 0.7);
}

.book-page-line {
  margin: 0;
  font-size: clamp(0.96rem, 1.2vw, 1.06rem);
  line-height: 1.95;
  text-indent: 1.2em;
  color: rgba(40, 26, 12, 0.92);
}

.book-cover-summary {
  margin-top: 1.25rem;
  padding: 0.55rem 1.1rem;
  border-radius: 999px;
  border: 1px solid rgba(120, 80, 30, 0.25);
  background: rgba(255, 244, 224, 0.8);
  color: #3a2a18;
  font-size: 0.84rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  cursor: pointer;
  transition:
    transform 0.2s ease,
    box-shadow 0.2s ease,
    background 0.2s ease,
    border-color 0.2s ease;
}

.book-cover-summary:hover {
  transform: translateY(-1px);
  border-color: rgba(120, 80, 30, 0.45);
  background: rgba(255, 244, 224, 0.95);
  box-shadow: 0 12px 26px rgba(80, 52, 18, 0.18);
}

.book-page-summary-title {
  font-size: clamp(1.3rem, 2.1vw, 1.8rem);
}

.book-page-summary-lines {
  display: grid;
  gap: 0.6rem;
  max-width: 32ch;
}

.book-page-summary-button {
  margin-top: 1rem;
  padding: 0.55rem 1.4rem;
  border-radius: 999px;
  border: 1px solid rgba(120, 80, 30, 0.3);
  background: #2f1b0f;
  color: #f6e2c4;
  font-size: 0.9rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  cursor: pointer;
  transition:
    transform 0.2s ease,
    box-shadow 0.2s ease,
    background 0.2s ease,
    border-color 0.2s ease;
}

.book-page-summary-button:hover {
  transform: translateY(-1px);
  border-color: rgba(246, 231, 178, 0.6);
  background: #3b2414;
  box-shadow: 0 12px 26px rgba(60, 32, 10, 0.22);
}

.book-page-line:first-letter {
  font-size: 1.4em;
  font-family: var(--script, cursive);
}

.book-page-choice .book-choice-prompt {
  margin: 0;
  max-width: 26ch;
  font-size: clamp(1.15rem, 2vw, 1.45rem);
  line-height: 1.45;
  color: #2d1c0c;
}

.book-choice-actions {
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
  width: min(100%, 320px);
  margin-top: 1rem;
}

.book-choice-btn {
  border: 1px solid rgba(120, 80, 30, 0.45);
  border-radius: 10px;
  padding: 0.75rem 1rem;
  font-family: inherit;
  font-size: 0.95rem;
  letter-spacing: 0.04em;
  background: rgba(255, 252, 244, 0.92);
  color: #3a2010;
  cursor: pointer;
  text-align: center;
  transition:
    border-color 0.2s ease,
    background 0.2s ease,
    transform 0.18s ease;
}

.book-choice-btn:hover {
  border-color: rgba(90, 55, 22, 0.65);
  background: #fffdf6;
  transform: translateY(-1px);
}

.book-choice-hint {
  margin: 1.1rem 0 0;
  font-size: 0.82rem;
  font-style: italic;
  letter-spacing: 0.06em;
  color: rgba(90, 55, 22, 0.62);
}

.book-branch-title {
  margin: 0.35rem 0 0;
  font-size: clamp(1.35rem, 2.2vw, 1.85rem);
  color: #2d1c0c;
}

.book-branch-sub {
  margin: 0.75rem 0 0;
  font-size: 1rem;
  line-height: 1.65;
  color: rgba(58, 32, 16, 0.84);
}

.book-branch-continue {
  margin: 0.5rem 0 0;
  font-size: 0.88rem;
  font-style: italic;
  color: rgba(120, 80, 30, 0.72);
}

/* Cover — cloth-bound boards */
.book-page-cover,
.book-page-back {
  padding: clamp(1.25rem, 3vw, 2rem);
  border-radius: 0 3px 4px 0;
  background:
    radial-gradient(ellipse at 18% 35%, rgba(255, 232, 168, 0.22), transparent 55%),
    radial-gradient(ellipse at 92% 78%, rgba(0, 0, 0, 0.35), transparent 48%),
    repeating-linear-gradient(
      -12deg,
      rgba(255, 255, 255, 0.03) 0 1px,
      transparent 1px 5px
    ),
    linear-gradient(155deg, #6b3e1c 0%, #4a2710 68%, #2a1708 100%);
  color: #fff5d8;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow:
    inset 24px 0 40px -28px rgba(0, 0, 0, 0.55),
    inset -3px 0 14px rgba(0, 0, 0, 0.28),
    inset 0 1px 0 rgba(255, 232, 168, 0.08);
}

.book-swiper.tone-lavender .book-page-cover,
.book-swiper.tone-lavender .book-page-back {
  background:
    radial-gradient(ellipse at 18% 35%, rgba(255, 232, 168, 0.22), transparent 55%),
    radial-gradient(ellipse at 92% 78%, rgba(0, 0, 0, 0.38), transparent 48%),
    repeating-linear-gradient(
      -12deg,
      rgba(255, 255, 255, 0.025) 0 1px,
      transparent 1px 5px
    ),
    linear-gradient(155deg, #5a3e7b 0%, #3a2756 68%, #1c1228 100%);
}

.book-swiper.tone-blue .book-page-cover,
.book-swiper.tone-blue .book-page-back {
  background:
    radial-gradient(ellipse at 18% 35%, rgba(180, 210, 255, 0.18), transparent 55%),
    radial-gradient(ellipse at 92% 78%, rgba(0, 0, 0, 0.42), transparent 48%),
    repeating-linear-gradient(
      -12deg,
      rgba(255, 255, 255, 0.028) 0 1px,
      transparent 1px 5px
    ),
    linear-gradient(155deg, #1f3b66 0%, #142648 68%, #070f1c 100%);
}

.book-swiper.tone-pink .book-page-cover,
.book-swiper.tone-pink .book-page-back {
  background:
    radial-gradient(ellipse at 18% 35%, rgba(255, 232, 168, 0.24), transparent 55%),
    radial-gradient(ellipse at 92% 78%, rgba(0, 0, 0, 0.36), transparent 48%),
    repeating-linear-gradient(
      -12deg,
      rgba(255, 255, 255, 0.03) 0 1px,
      transparent 1px 5px
    ),
    linear-gradient(155deg, #823857 0%, #5d2540 68%, #281420 100%);
}

.book-swiper.tone-ivory .book-page-cover,
.book-swiper.tone-ivory .book-page-back {
  background:
    radial-gradient(ellipse at 18% 35%, rgba(255, 246, 220, 0.28), transparent 55%),
    radial-gradient(ellipse at 92% 78%, rgba(0, 0, 0, 0.32), transparent 48%),
    repeating-linear-gradient(
      -12deg,
      rgba(255, 255, 255, 0.035) 0 1px,
      transparent 1px 5px
    ),
    linear-gradient(155deg, #8a7050 0%, #645038 68%, #382818 100%);
}

.book-swiper.tone-gold .book-page-cover,
.book-swiper.tone-gold .book-page-back {
  background:
    radial-gradient(ellipse at 22% 32%, rgba(255, 246, 200, 0.42), transparent 52%),
    radial-gradient(ellipse at 92% 78%, rgba(0, 0, 0, 0.34), transparent 48%),
    repeating-linear-gradient(
      -12deg,
      rgba(255, 255, 255, 0.04) 0 1px,
      transparent 1px 5px
    ),
    linear-gradient(155deg, #8a6418 0%, #654810 68%, #3a2406 100%);
}

.book-cover-content {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 0.85rem;
  padding: clamp(1.5rem, 4vw, 2.25rem);
  border: 1px solid rgba(255, 232, 168, 0.38);
  border-radius: 5px;
  box-shadow:
    inset 0 0 0 1px rgba(255, 246, 220, 0.18),
    inset 0 2px 24px rgba(255, 232, 168, 0.12),
    inset 0 -12px 28px rgba(0, 0, 0, 0.22),
    0 4px 18px rgba(0, 0, 0, 0.35);
  width: calc(100% - 2.25rem);
  height: calc(100% - 2.25rem);
  max-width: 22rem;
  justify-content: center;
  background: linear-gradient(
    165deg,
    rgba(0, 0, 0, 0.12) 0%,
    transparent 38%,
    rgba(0, 0, 0, 0.18) 100%
  );
}

.book-cover-overline {
  margin: 0;
  font-size: 0.8rem;
  letter-spacing: 0.36em;
  text-transform: uppercase;
  color: rgba(255, 232, 168, 0.85);
}

.book-cover-title {
  margin: 0;
  font-size: clamp(1.6rem, 2.8vw, 2.4rem);
  font-weight: 700;
  letter-spacing: -0.01em;
  color: #fff5d8;
  text-shadow: 0 2px 16px rgba(0, 0, 0, 0.42);
}

.book-cover-subtitle {
  margin: 0.2rem 0 0.6rem;
  font-family: var(--script, cursive);
  font-size: clamp(1.05rem, 1.6vw, 1.3rem);
  color: rgba(255, 232, 168, 0.92);
}

.book-cover-emblem {
  font-size: 1.6rem;
  color: rgba(255, 232, 168, 0.92);
  margin: 0.6rem 0;
  text-shadow: 0 0 18px rgba(255, 232, 168, 0.62);
}

.book-cover-motif {
  margin: 0;
  font-family: var(--mono, monospace);
  font-size: 0.78rem;
  letter-spacing: 0.18em;
  color: rgba(255, 232, 168, 0.7);
}

.book-cover-stamp {
  margin-top: auto;
  font-family: var(--mono, monospace);
  font-size: 0.7rem;
  letter-spacing: 0.42em;
  color: rgba(255, 232, 168, 0.62);
  border: 1px solid rgba(255, 232, 168, 0.4);
  padding: 0.3rem 0.7rem;
  border-radius: 4px;
}

/* End sheet */
.book-page-end-mark {
  font-family: var(--script, cursive);
  font-size: 3.2rem;
  color: #3a2010;
  letter-spacing: 0.4em;
}

.book-page-end-note {
  margin: 1rem 0 1.4rem;
  font-size: 1rem;
  font-style: italic;
  color: rgba(58, 32, 16, 0.78);
}

.book-page-end-button {
  border: 1px solid rgba(120, 80, 30, 0.5);
  border-radius: 999px;
  padding: 0.7rem 1.4rem;
  font-family: inherit;
  font-size: 0.92rem;
  letter-spacing: 0.06em;
  background: linear-gradient(120deg, #f8e8c2, #e8c98a);
  color: #3a2010;
  cursor: pointer;
  box-shadow: 0 8px 18px rgba(80, 50, 18, 0.32);
  transition: transform 0.22s ease;
}

.book-page-end-button:hover {
  transform: translateY(-2px);
}

@media (max-width: 768px) {
  .book-reader-header {
    grid-template-columns: 1fr;
    text-align: center;
  }

  .book-reader-progress {
    text-align: center;
  }

  .book-reader-stage {
    grid-template-columns: 1fr;
  }

  .book-reader-nav {
    display: none;
  }

  .book-volume {
    perspective: none;
  }

  .book-block {
    max-width: 100%;
    filter: drop-shadow(8px 18px 28px rgba(0, 0, 0, 0.5));
  }

  .book-spine-edge {
    flex-basis: 9px;
    border-radius: 5px 0 0 5px;
  }

  .book-board {
    padding: 5px 6px 8px 3px;
    border-radius: 0 12px 12px 0;
  }

  .book-board-inner {
    border-radius: 0 9px 9px 0;
  }
}
</style>
