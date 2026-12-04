import type { AnswerOption as Option } from '../../model/types'
import { useCss } from '../../styles/useCss'
import { createAnswerOptionStyles, type OptionTone } from './styles'

export function AnswerOption({
  option,
  letter,
  name,
  selected,
  result,
  onSelect,
}: {
  option: Option
  letter: string
  name: string
  selected: boolean
  result: boolean | null
  onSelect: (id: number) => void
}) {
  let tone: OptionTone = 'neutral'
  if (selected) {
    tone = result === null ? 'selected' : result ? 'correct' : 'incorrect'
  }
  const styles = createAnswerOptionStyles(useCss(), tone)

  return (
    <label className={styles.row} data-tone={tone}>
      <input
        className={styles.input}
        type="radio"
        name={name}
        value={option.id}
        checked={selected}
        onChange={() => onSelect(option.id)}
      />
      <span className={styles.letter} aria-hidden="true">
        {letter}
      </span>
      <span>{option.text}</span>
    </label>
  )
}
