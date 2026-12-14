import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  CURRENT_YEAR, MAX_YEAR, MIN_YEAR, formatCvDate, isEndBeforeStart, isValidYear, normalizeCvDate, yearRange,
} from '../../shared/years.js'

test('isValidYear accepts 4-digit years in range only', () => {
  assert.equal(isValidYear(String(CURRENT_YEAR)), true)
  assert.equal(isValidYear(MIN_YEAR), true)
  assert.equal(isValidYear(MAX_YEAR), true)
  for (const bad of ['0000', '9999', 'abcd', '20a6', '202', '20266', ' ', '', null, String(MIN_YEAR - 1), String(MAX_YEAR + 1)]) {
    assert.equal(isValidYear(bad), false, `expected ${bad} to be rejected`)
  }
})

test('yearRange is newest first and covers the whole range', () => {
  const years = yearRange()
  assert.equal(years[0], String(MAX_YEAR))
  assert.equal(years.at(-1), String(MIN_YEAR))
  assert.equal(years.length, MAX_YEAR - MIN_YEAR + 1)
})

test('normalizeCvDate reads legacy and current formats', () => {
  assert.equal(normalizeCvDate(''), '')
  assert.equal(normalizeCvDate('2026'), '2026')
  assert.equal(normalizeCvDate('2024-07'), '2024-07')
  assert.equal(normalizeCvDate('2024-07-01'), '2024-07')
  assert.equal(normalizeCvDate('Jun 2024'), '2024-06')
  assert.equal(normalizeCvDate('September 2023'), '2023-09')
  assert.equal(normalizeCvDate('7/2024'), '2024-07')
})

test('normalizeCvDate refuses text and out-of-range years', () => {
  for (const bad of ['abcd', 'Summer 2024', '0000', '9999', '2024-13', 'Foo 2024', '20xx']) {
    assert.equal(normalizeCvDate(bad), null, `expected ${bad} to be refused`)
  }
})

test('formatCvDate shows month + year and keeps unreadable text visible', () => {
  assert.equal(formatCvDate('2024-07-01'), 'Jul 2024')
  assert.equal(formatCvDate('Jun 2024'), 'Jun 2024')
  assert.equal(formatCvDate('2026'), '2026')
  assert.equal(formatCvDate(''), '')
  assert.equal(formatCvDate('Summer 2024'), 'Summer 2024')
})

test('isEndBeforeStart compares months only when both have one', () => {
  assert.equal(isEndBeforeStart('2024-06', '2024-01'), true)
  assert.equal(isEndBeforeStart('2024', '2023'), true)
  assert.equal(isEndBeforeStart('2024-06', '2024'), false)
  assert.equal(isEndBeforeStart('2024-06', ''), false)
  assert.equal(isEndBeforeStart('2023', '2024-01'), false)
})
