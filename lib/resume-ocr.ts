import { join } from 'node:path'
import type { Worker } from 'tesseract.js'

export async function recognizeResumeImages(images: AsyncIterable<Uint8Array>) {
  const text: string[] = []
  let worker: Worker | undefined

  try {
    for await (const image of images) {
      if (!worker) {
        const [{ createWorker, OEM, PSM }, { default: english }] = await Promise.all([
          import('tesseract.js'),
          import('@tesseract.js-data/eng'),
        ])
        worker = await createWorker('eng', OEM.LSTM_ONLY, {
          langPath: join(english.langPath, '..', '4.0.0_best_int'),
          cacheMethod: 'none',
          errorHandler: () => {},
        })
        await worker.setParameters({ tessedit_pageseg_mode: PSM.AUTO })
      }

      const result = await worker.recognize(Buffer.from(image.buffer, image.byteOffset, image.byteLength))
      text.push(result.data.text)
    }
  } finally {
    if (worker) await worker.terminate()
  }

  return text
}
