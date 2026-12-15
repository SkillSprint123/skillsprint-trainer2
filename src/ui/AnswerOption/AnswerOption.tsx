import type { AnswerOption as Option, OptionReview } from '../../model/types'
import { useCss } from '../../styles/useCss'
import { createAnswerOptionStyles, type OptionTone } from './styles'

export function AnswerOption({
  option,
  letter,
  name,
  selected,
  result,
  multiple,
  review,
  onSelect,
}: {
  option: Option
  letter: string
  name: string
  selected: boolean
  result: boolean | null
  multiple?: boolean
  review?: OptionReview
  onSelect: (id: number) => void
}) {
  let tone: OptionTone = 'neutral'
  if (selected) {
    tone = result === null ? 'selected' : result ? 'correct' : 'incorrect'
  }
  let label = ''
  if (review) {
    if (review.isCorrect) {
      tone = selected ? 'correct' : 'missed'
      label = selected ? 'Выбрано верно' : 'Пропущено'
    } else {
      tone = selected ? 'incorrect' : 'neutral'
      label = selected ? 'Лишний выбор' : 'Неверный вариант'
    }
  }
  const styles = createAnswerOptionStyles(useCss(), tone)

  return (
    <label className={styles.row} data-tone={tone}>
      <input
        className={styles.input}
        type={multiple ? 'checkbox' : 'radio'}
        name={name}
        value={option.id}
        checked={selected}
        onChange={() => onSelect(option.id)}
      />
      {multiple ? (
        <span className={styles.checkbox} aria-hidden="true" />
      ) : (
        <span className={styles.letter} aria-hidden="true">
          {letter}
        </span>
      )}
      <span className={styles.content}>
        <span className={styles.text}>{option.text}</span>
        {review && (
          <span className={styles.review}>
            <strong>{label}</strong>
            <span>{review.explanation}</span>
          </span>
        )}
      </span>
    </label>
  )
}
