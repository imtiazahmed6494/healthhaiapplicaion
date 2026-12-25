import { useSyncExternalStore } from 'react'
import bn from './bn.js'

/**
 * The interface language. English texts are the keys: `t('Log in')` returns them as they are
 * in English, and looks them up in bn.js in Bangla. App.jsx rebuilds the page when the language
 * changes, so components can call `t` directly.
 */
export const LANGUAGES = [
  ['bn', 'বাংলা'],
  ['en', 'English'],
]
const LOCALES = { bn: 'bn-BD', en: 'en-GB' }
const STORAGE_KEY = 'language'
const BENGALI_ZERO = 0x09e6

const listeners = new Set()
let language = readStored()
applyToPage()

function readStored() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    return stored in LOCALES ? stored : 'bn'
  } catch {
    return 'bn' // the browser blocks storage
  }
}

function applyToPage() {
  document.documentElement.lang = language
  document.title = t('SwasthoBondhu AI')
}

export const getLanguage = () => language
export const getLocale = () => LOCALES[language]

/** Changes the language and remembers it in this browser. */
export function setLanguage(next) {
  if (next === language) return
  language = next
  try {
    localStorage.setItem(STORAGE_KEY, next)
  } catch {
    // It then lasts until the page is closed.
  }
  applyToPage()
  listeners.forEach((listener) => listener())
}

function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const useLanguage = () => useSyncExternalStore(subscribe, getLanguage)

/** Translates a text and fills its {placeholders}. Numbers get the language's own digits. */
export function t(text, values = {}) {
  const template = language === 'bn' ? (bn[text] ?? text) : text
  return template.replace(/\{(\w+)\}/g, (placeholder, name) => {
    const value = values[name] ?? placeholder
    return typeof value === 'number' ? formatNumber(value) : value
  })
}

/**
 * Marks a text that is translated later, such as a label in a constant. Pass it to `t` where it
 * is shown. The test in i18n.test.jsx uses the mark to find texts without a translation.
 */
export const msg = (text) => text

export const formatNumber = (number) => number.toLocaleString(getLocale())

/** Writes the digits of a text, such as 08:30, in the current language. */
export function localDigits(text) {
  if (language !== 'bn') return text
  return text.replace(/\d/g, (digit) => String.fromCharCode(BENGALI_ZERO + Number(digit)))
}
