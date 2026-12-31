export type ArticleWorkflowState = 'DRAFT' | 'UNDER_REVIEW' | 'READY_TO_PUBLISH' | 'PUBLISHED'

const COLLAB_PREFIX = 'collab:'
const WORKFLOW_PREFIX = 'workflow:'

const VALID_WORKFLOW_STATES: ArticleWorkflowState[] = [
  'DRAFT',
  'UNDER_REVIEW',
  'READY_TO_PUBLISH',
  'PUBLISHED'
]

export function normalizeTags(input: unknown): string[] {
  if (!input) {
    return []
  }

  if (Array.isArray(input)) {
    return input.filter((value): value is string => typeof value === 'string')
  }

  if (typeof input === 'string') {
    try {
      const parsed = JSON.parse(input)
      if (Array.isArray(parsed)) {
        return parsed.filter((value): value is string => typeof value === 'string')
      }
    } catch {
      return []
    }
  }

  return []
}

export function parseCollaborationMetadata(tagsInput: unknown) {
  const tags = normalizeTags(tagsInput)

  const collaboratorIds = tags
    .filter((tag) => tag.startsWith(COLLAB_PREFIX))
    .map((tag) => tag.slice(COLLAB_PREFIX.length))
    .filter(Boolean)

  const workflowTag = tags.find((tag) => tag.startsWith(WORKFLOW_PREFIX))
  const workflowCandidate = workflowTag?.slice(WORKFLOW_PREFIX.length) as ArticleWorkflowState | undefined
  const workflowState: ArticleWorkflowState =
    workflowCandidate && VALID_WORKFLOW_STATES.includes(workflowCandidate)
      ? workflowCandidate
      : 'DRAFT'

  const plainTags = tags.filter(
    (tag) => !tag.startsWith(COLLAB_PREFIX) && !tag.startsWith(WORKFLOW_PREFIX)
  )

  return {
    plainTags,
    collaboratorIds: Array.from(new Set(collaboratorIds)),
    workflowState
  }
}

export function buildArticleTags(
  plainTags: string[],
  collaboratorIds: string[],
  workflowState: ArticleWorkflowState
): string[] {
  const uniquePlainTags = Array.from(
    new Set(plainTags.map((tag) => tag.trim()).filter(Boolean))
  )

  const uniqueCollaborators = Array.from(
    new Set(collaboratorIds.map((id) => id.trim()).filter(Boolean))
  )

  const workflow = VALID_WORKFLOW_STATES.includes(workflowState) ? workflowState : 'DRAFT'

  return [
    ...uniquePlainTags,
    ...uniqueCollaborators.map((id) => `${COLLAB_PREFIX}${id}`),
    `${WORKFLOW_PREFIX}${workflow}`
  ]
}

export function normalizeWorkflowState(
  value: unknown,
  fallback: ArticleWorkflowState = 'DRAFT'
): ArticleWorkflowState {
  if (typeof value !== 'string') {
    return fallback
  }

  return VALID_WORKFLOW_STATES.includes(value as ArticleWorkflowState)
    ? (value as ArticleWorkflowState)
    : fallback
}
