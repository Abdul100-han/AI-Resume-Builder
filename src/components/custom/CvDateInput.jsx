/* eslint-disable react/prop-types */
import { useState } from 'react'
import { cn } from '@/lib/utils'
import { fieldClass } from '@/lib/studentOptions'
import { MONTHS, parseCvDate, yearRange } from '@/lib/years'

// CV date: optional month + required year, both picked from lists (no typing).
// onChange receives '' | 'YYYY' | 'YYYY-MM'. Older values ('2024-07-01', 'Jun 2024',
// '2026') are read and shown; text that cannot be read is named so it can be replaced.
function CvDateInput({ value, onChange, disabled, label = 'Date', className }) {
  const parsed = parseCvDate(value)
  // A month chosen before any year is kept here until a year is picked.
  const [pendingMonth, setPendingMonth] = useState('')
  const year = parsed.valid ? parsed.year : ''
  const month = year ? parsed.month : pendingMonth

  const emit = (nextYear, nextMonth) => onChange(nextYear ? (nextMonth ? `${nextYear}-${nextMonth}` : nextYear) : '')

  return (
    <div className={className}>
      <div className='flex gap-2'>
        <select
          aria-label={`${label} month`}
          className={cn(fieldClass, 'w-1/2')}
          value={month}
          disabled={disabled}
          onChange={(event) => {
            const nextMonth = event.target.value
            if (year) emit(year, nextMonth)
            else setPendingMonth(nextMonth)
          }}
        >
          <option value=''>Month</option>
          {MONTHS.map((name, index) => (
            <option key={name} value={String(index + 1).padStart(2, '0')}>{name}</option>
          ))}
        </select>
        <select
          aria-label={`${label} year`}
          className={cn(fieldClass, 'w-1/2')}
          value={year}
          disabled={disabled}
          onChange={(event) => {
            const nextYear = event.target.value
            if (!nextYear) setPendingMonth(month)
            emit(nextYear, month)
          }}
        >
          <option value=''>Year</option>
          {yearRange().map((y) => <option key={y} value={y}>{y}</option>)}
        </select>
      </div>
      {!parsed.valid && !disabled && (
        <p className='mt-1 text-xs text-amber-700'>
          Saved as “{parsed.raw}”, which is not a valid date. Pick a month and year to replace it.
        </p>
      )}
    </div>
  )
}

export default CvDateInput
