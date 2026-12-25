import { useRef, useState } from 'react'
import { usePagedList } from '../../hooks/usePagedList.js'

/** A paged list whose entries can be changed. Each change is announced and the list reloads. */
export function useAnnouncedList(loadPage) {
  const list = usePagedList(loadPage)
  const [announcement, setAnnouncement] = useState('')
  const headingRef = useRef(null)

  async function change(request, message) {
    setAnnouncement('')
    await request
    setAnnouncement(message)
    headingRef.current?.focus() // the button that had focus may be gone
    await list.reload()
  }
  return { list, announcement, headingRef, change }
}
