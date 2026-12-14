/* eslint-disable react/prop-types */
import { cn } from '@/lib/utils'
import { fieldClass } from '@/lib/studentOptions'
import { MAX_YEAR, MIN_YEAR, isValidYear, yearRange } from '@/lib/years'

// Year picker: a fixed list of 4-digit years (newest first), so letters or impossible
// years such as 0000 / 9999 can never be entered. onChange receives '' or 'YYYY'.
// A stored value outside the list (old data) is not shown as selected; a note asks
// the student to choose again.
function YearSelect({
  id,
  name,
  value,
  onChange,
  min = MIN_YEAR,
  max = MAX_YEAR,
  placeholder = 'Select year',
  required,
  disabled,
  className,
  ...rest
}) {
  const text = String(value ?? '').trim()
  const valid = isValidYear(text, min, max)

  return (
    <>
      <select
        id={id}
        name={name}
        className={cn(fieldClass, className)}
        value={valid ? text : ''}
        required={required}
        disabled={disabled}
        aria-invalid={Boolean(text) && !valid}
        onChange={(event) => {
          const next = event.target.value
          onChange(next === '' || isValidYear(next, min, max) ? next : '')
        }}
        {...rest}
      >
        <option value=''>{placeholder}</option>
        {yearRange(min, max).map((year) => (
          <option key={year} value={year}>{year}</option>
        ))}
      </select>
      {text && !valid && !disabled && (
        <p className='mt-1 text-xs text-amber-700'>
          The saved value “{text}” is not a valid year. Choose one between {min} and {max}.
        </p>
      )}
    </>
  )
}

export default YearSelect
