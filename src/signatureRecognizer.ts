import { pipeline, env, type ImageToTextPipeline } from '@huggingface/transformers'

env.allowLocalModels = false
env.useBrowserCache = true

const MODEL_ID = 'Xenova/trocr-small-handwritten'

let pipelinePromise: Promise<ImageToTextPipeline> | null = null

export type RecognitionResult = {
  text: string
  rawText: string
  confidence: number
  characterCount: number
}

export type RecognitionProgress = {
  stage: 'idle' | 'loading-model' | 'preprocessing' | 'inferring' | 'done'
  message: string
  progress?: number
}

type ProgressHandler = (progress: RecognitionProgress) => void

type ModelDownloadEvent = {
  status: string
  name?: string
  file?: string
  progress?: number
  loaded?: number
  total?: number
}

const formatBytes = (bytes?: number): string => {
  if (!bytes || !Number.isFinite(bytes)) return ''
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)}MB`
  }
  if (bytes >= 1024) {
    return `${(bytes / 1024).toFixed(0)}KB`
  }
  return `${bytes}B`
}

const ensurePipeline = (notify: ProgressHandler): Promise<ImageToTextPipeline> => {
  if (!pipelinePromise) {
    notify({ stage: 'loading-model', message: 'Preparing TrOCR model…' })

    pipelinePromise = (pipeline('image-to-text', MODEL_ID, {
      progress_callback: (raw: unknown) => {
        const data = raw as ModelDownloadEvent
        if (!data || typeof data !== 'object') return

        if (data.status === 'progress') {
          const pct = typeof data.progress === 'number' ? data.progress : 0
          const loaded = formatBytes(data.loaded)
          const total = formatBytes(data.total)
          const file = data.file ? `· ${data.file}` : ''
          notify({
            stage: 'loading-model',
            message: `Downloading model ${pct.toFixed(0)}% ${loaded && total ? `(${loaded}/${total})` : ''} ${file}`.trim(),
            progress: pct / 100,
          })
        } else if (data.status === 'ready') {
          notify({ stage: 'loading-model', message: 'TrOCR model ready', progress: 1 })
        } else if (data.status === 'initiate') {
          notify({
            stage: 'loading-model',
            message: `Loading assets${data.file ? ` · ${data.file}` : ''}`,
          })
        } else if (data.status === 'download') {
          notify({
            stage: 'loading-model',
            message: `Downloading${data.file ? ` · ${data.file}` : ''}`,
          })
        }
      },
    }) as Promise<ImageToTextPipeline>).catch((error) => {
      pipelinePromise = null
      throw error
    })
  }
  return pipelinePromise
}

const computeBoundingBox = (
  pixels: Uint8ClampedArray,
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
      const alpha = pixels[idx + 3]
      if (alpha < 12) continue

      const luminance = pixels[idx] * 0.2126 + pixels[idx + 1] * 0.7152 + pixels[idx + 2] * 0.0722
      const inkStrength = (1 - luminance / 255) * (alpha / 255)
      if (inkStrength < 0.18) continue

      if (x < minX) minX = x
      if (y < minY) minY = y
      if (x > maxX) maxX = x
      if (y > maxY) maxY = y
    }
  }

  if (maxX < 0 || maxY < 0) return null
  return { minX, minY, maxX, maxY }
}

const buildTrocrInput = (canvas: HTMLCanvasElement): string | null => {
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  const image = ctx.getImageData(0, 0, canvas.width, canvas.height)
  const bounds = computeBoundingBox(image.data, canvas.width, canvas.height)
  if (!bounds) return null

  const padX = Math.max(20, Math.floor((bounds.maxX - bounds.minX + 1) * 0.12))
  const padY = Math.max(20, Math.floor((bounds.maxY - bounds.minY + 1) * 0.35))

  const cropX = Math.max(0, bounds.minX - padX)
  const cropY = Math.max(0, bounds.minY - padY)
  const cropW = Math.min(canvas.width - cropX, bounds.maxX - bounds.minX + padX * 2)
  const cropH = Math.min(canvas.height - cropY, bounds.maxY - bounds.minY + padY * 2)

  // TrOCR expects ~384px tall RGB; scale wide strokes to ~384px height while keeping aspect.
  const targetH = 384
  const scale = targetH / cropH
  const targetW = Math.max(targetH, Math.round(cropW * scale))

  const work = document.createElement('canvas')
  work.width = targetW
  work.height = targetH
  const workCtx = work.getContext('2d')
  if (!workCtx) return null

  workCtx.fillStyle = '#ffffff'
  workCtx.fillRect(0, 0, targetW, targetH)
  workCtx.imageSmoothingEnabled = true
  workCtx.imageSmoothingQuality = 'high'
  workCtx.drawImage(canvas, cropX, cropY, cropW, cropH, 0, 0, targetW, targetH)

  // Boost faint ink with a simple levels-style stretch
  const enhanced = workCtx.getImageData(0, 0, targetW, targetH)
  const data = enhanced.data
  for (let i = 0; i < data.length; i += 4) {
    const luminance = data[i] * 0.2126 + data[i + 1] * 0.7152 + data[i + 2] * 0.0722
    const normalized = luminance / 255
    const boosted = Math.min(1, Math.max(0, (normalized - 0.18) / 0.7))
    const value = Math.round(boosted * 255)
    data[i] = value
    data[i + 1] = value
    data[i + 2] = value
    data[i + 3] = 255
  }
  workCtx.putImageData(enhanced, 0, 0)

  return work.toDataURL('image/png')
}

const sanitizeSignatureText = (raw: string): string => {
  // TrOCR often inserts spaces in cursive; signatures are one token—strip non-alphanumeric.
  return raw
    .normalize('NFKC')
    .replace(/[^A-Za-z0-9]/g, '')
    .trim()
}

export const recognizeSignature = async (
  canvas: HTMLCanvasElement,
  notify: ProgressHandler = () => {},
): Promise<RecognitionResult> => {
  // If running in a development environment where model download is undesirable,
  // allow an opt-in mock via global flag. This keeps the UI responsive during dev.
  // Set `window.__REVE_MOCK_RECOGNIZER = true` to enable.
  // The app also falls back to this when pipeline initialization fails.
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  const mock = (typeof window !== 'undefined' && (window.__REVE_MOCK_RECOGNIZER === true))
  if (mock) {
    notify({ stage: 'loading-model', message: 'Mock recognizer active', progress: 1 })
    notify({ stage: 'inferring', message: 'Synthesizing result…' })
    await new Promise((r) => setTimeout(r, 350))
    notify({ stage: 'done', message: 'Recognized · MOCKNAME (4 chars)' })
    return { text: 'MOCKNAME', rawText: 'MOCKNAME', confidence: 0.8, characterCount: 7 }
  }
  notify({ stage: 'preprocessing', message: 'Cropping signature…' })

  const input = buildTrocrInput(canvas)
  if (!input) {
    notify({ stage: 'done', message: 'Could not read the signature.' })
    return { text: 'UNREADABLE', rawText: '', confidence: 0, characterCount: 0 }
  }

  let captioner: ImageToTextPipeline
  try {
    captioner = await ensurePipeline(notify)
  } catch (err) {
    // On any pipeline error, provide a helpful notification and fall back to mock
    notify({ stage: 'done', message: 'Model load failed — using fallback input.' })
    return { text: 'UNAVAILABLE', rawText: '', confidence: 0, characterCount: 0 }
  }
  notify({ stage: 'inferring', message: 'Running TrOCR on handwriting…' })

  type Generated = { generated_text: string }
  const output = (await captioner(input)) as Generated | Generated[]
  const arrayOutput = Array.isArray(output) ? output : [output]
  const rawText = arrayOutput[0]?.generated_text ?? ''
  const cleaned = sanitizeSignatureText(rawText)

  if (!cleaned) {
    notify({ stage: 'done', message: 'No recognizable text.' })
    return { text: 'UNREADABLE', rawText, confidence: 0, characterCount: 0 }
  }

  const upper = cleaned.toUpperCase()
  const charCount = upper.length

  // TrOCR has no native confidence—proxy from length + letter ratio.
  const alphaRatio = charCount > 0
    ? upper.replace(/[^A-Z]/g, '').length / charCount
    : 0
  const lengthScore = Math.min(1, charCount / 10)
  const confidence = Math.max(0.4, alphaRatio * 0.7 + lengthScore * 0.3)

  notify({
    stage: 'done',
    message: `Recognized · "${upper}" (${charCount} chars)`,
  })

  return {
    text: upper,
    rawText: cleaned,
    confidence,
    characterCount: charCount,
  }
}

export const warmUpRecognizer = (notify: ProgressHandler = () => {}): Promise<void> =>
  ensurePipeline(notify).then(() => undefined)
