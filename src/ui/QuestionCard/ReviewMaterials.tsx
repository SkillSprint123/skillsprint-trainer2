import { useId } from 'react'
import type { PracticeReview, TopicSave } from '../../model/types'
import { useCss } from '../../styles/useCss'
import { createReviewMaterialsStyles } from './reviewMaterialsStyles'

export function ReviewMaterials({
  review,
  topicSave,
  onSave,
}: {
  review: PracticeReview
  topicSave?: TopicSave
  onSave: () => void
}) {
  const styles = createReviewMaterialsStyles(useCss())
  const headingId = useId()
  const saved = Boolean(review.planTaskId || topicSave?.phase === 'saved')
  const saving = topicSave?.phase === 'saving'

  return (
    <section className={styles.materials} aria-labelledby={headingId}>
      <h3 id={headingId} className={styles.heading}>
        Документация
      </h3>
      {review.sources.length ? (
        <ul className={styles.links}>
          {review.sources.map((source) => (
            <li key={source.url}>
              <a href={source.url} target="_blank" rel="noopener noreferrer">
                <span>
                  {source.title}
                  <small>{source.publisher}</small>
                </span>
                <span aria-hidden="true">↗</span>
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <p className={styles.hint}>
          Для этого вопроса пока нет ссылки в каталоге.
        </p>
      )}
      {!review.isCorrect && review.topic && (
        <div className={styles.plan}>
          <div className={styles.topic}>
            <span className={styles.hint}>Тема на повторение</span>
            <strong>{review.topic}</strong>
          </div>
          <button
            type="button"
            className={styles.save}
            aria-disabled={saved || saving}
            aria-busy={saving}
            tabIndex={saved ? -1 : undefined}
            data-saved={saved}
            onClick={() => {
              if (!saved && !saving) onSave()
            }}
          >
            {saved
              ? 'Добавлено в план'
              : saving
                ? 'Сохраняем…'
                : 'Добавить в план'}
          </button>
          <span className={styles.status} role="status">
            {saved ? 'Добавлено в план' : ''}
          </span>
          {topicSave?.phase === 'failed' && (
            <p className={styles.error} role="alert">
              {topicSave.message}
            </p>
          )}
        </div>
      )}
    </section>
  )
}
