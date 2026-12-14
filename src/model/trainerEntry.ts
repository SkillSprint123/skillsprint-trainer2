import { difficultySchema, generationSettingsSchema } from './schemas'
import type { GenerationSettings } from './types'

export type TrainerEntry = {
  settings: GenerationSettings
  sessionId?: number
}

export function readTrainerEntry(search: string): TrainerEntry {
  const params = new URLSearchParams(search)
  const topic = generationSettingsSchema.shape.topic.safeParse(
    params.get('topic'),
  )
  const difficulty = difficultySchema.safeParse(params.get('difficulty'))
  const rawSessionId = params.get('session') ?? ''
  const sessionId = /^[1-9]\d*$/.test(rawSessionId) ? Number(rawSessionId) : 0
  return {
    settings: {
      topic: topic.success ? topic.data : 'JavaScript',
      difficulty: difficulty.success ? difficulty.data : 'junior',
    },
    sessionId:
      sessionId > 0 && Number.isSafeInteger(sessionId) ? sessionId : undefined,
  }
}
