import { useCallback, useEffect, useRef, useState } from 'react'
import { describeChatError, getConversation, sendMessage } from '../../services/assistant-service.js'
import { newKey } from '../../utils/keys.js'

const NEW_CHAT = { status: 'ready', messages: [], sending: false, error: null }

/**
 * Holds one chat. `conversationId` comes from the address and is undefined for a new chat.
 * `onCreated` receives the id that the server gave a new chat.
 */
export function useChat(conversationId, onCreated) {
  const [chat, setChat] = useState(NEW_CHAT)
  const openId = useRef(undefined)
  // Changes whenever another chat is opened, so that late answers for the old one are ignored.
  const session = useRef(0)

  const load = useCallback((id) => {
    const current = ++session.current
    openId.current = id
    setChat(id ? { ...NEW_CHAT, status: 'loading' } : NEW_CHAT)
    if (!id) return
    getConversation(id).then(
      ({ messages }) => current === session.current && setChat({ ...NEW_CHAT, messages }),
      (error) => {
        if (current !== session.current) return
        setChat({ ...NEW_CHAT, status: error.response?.status === 404 ? 'missing' : 'error' })
      },
    )
  }, [])

  useEffect(() => {
    // A chat that was just created is already on screen.
    if (conversationId !== openId.current) load(conversationId)
  }, [conversationId, load])

  useEffect(
    () => () => {
      session.current += 1
      openId.current = undefined
    },
    [],
  )

  /** Resolves to whether the message was answered. */
  async function send(text, useRecords) {
    const current = session.current
    const question = { id: newKey(), role: 'user', content: text }
    setChat((chat) => ({
      ...chat,
      sending: true,
      error: null,
      messages: [...chat.messages, question],
    }))
    try {
      const { conversation_id: id, reply } = await sendMessage(text, openId.current, useRecords)
      if (current !== session.current) return true
      setChat((chat) => ({ ...chat, sending: false, messages: [...chat.messages, reply] }))
      if (!openId.current) {
        openId.current = id
        onCreated(id)
      }
      return true
    } catch (error) {
      if (current !== session.current) return true
      setChat((chat) => ({
        ...chat,
        sending: false,
        error: describeChatError(error),
        messages: chat.messages.filter((message) => message !== question),
      }))
      return false
    }
  }

  return { ...chat, send, retry: () => load(conversationId) }
}
