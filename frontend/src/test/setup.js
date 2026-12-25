import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach } from 'vitest'
import { setLanguage } from '../i18n/index.js'

// Most tests read the English texts, which are the keys of the translations.
beforeEach(() => setLanguage('en'))
afterEach(cleanup)

// jsdom has no layout, so these browser features are missing.
window.scrollTo = () => {}
window.matchMedia = () => ({
  matches: false,
  addEventListener() {},
  removeEventListener() {},
})
HTMLDialogElement.prototype.showModal = function showModal() {
  this.open = true
}
HTMLDialogElement.prototype.close = function close() {
  this.open = false
}
