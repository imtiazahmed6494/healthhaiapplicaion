import { localDigits, t } from '../i18n/index.js'

/** Formats a number of bytes, for example "820 KB" or "2.4 MB". */
export function formatSize(bytes) {
  if (bytes < 1024 * 1024) {
    return t('{size} KB', { size: Math.max(1, Math.round(bytes / 1024)) })
  }
  return t('{size} MB', { size: localDigits((bytes / (1024 * 1024)).toFixed(1)) })
}
