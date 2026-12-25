let last = 0

/**
 * A React key for a list item that has no id yet. Unique until the page reloads.
 * crypto.randomUUID() is not used because browsers remove it on plain-http network
 * addresses, such as when the app is opened on a phone during development.
 */
export function newKey() {
  last += 1
  return `new-${last}`
}
