import { useState, useCallback } from 'react'
import { VerificationState, ConversationMessage } from '@/types/verification'
import { api } from '@/lib/api'

// helper to turn dataURL or faceData into File
async function faceInputToFile(input: any): Promise<File> {
  if (input instanceof File) return input
  if (input instanceof Blob) return new File([input], 'capture.jpg', { type: input.type || 'image/jpeg' })
  const dataUrl = input?.image
  if (typeof dataUrl === 'string' && dataUrl.startsWith('data:')) {
    // safer conversion using fetch
    const res = await fetch(dataUrl)
    const blob = await res.blob()
    return new File([blob], 'capture.jpg', { type: blob.type || 'image/jpeg' })
  }
  throw new Error('Invalid face capture data')
}

const initialState: VerificationState = {
  sessionId: null,
  currentStep: 'initial',
  sessionType: null,
  userId: null,
  isVerified: false,
  otpAttemptsRemaining: 3,
  faceConfidence: null,
}

export function useVerification() {
  const [state, setState] = useState<VerificationState>(initialState)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [messages, setMessages] = useState<ConversationMessage[]>([])
  const [msgCounter, setMsgCounter] = useState(0)

  const addMessage = useCallback((sender: 'assistant' | 'user', message: string) => {
    const ts = Date.now()
    const idx = msgCounter
    const id = `${ts}-${idx}`
    setMsgCounter((c) => c + 1)
    const newMessage: ConversationMessage = {
      id,
      sender,
      message,
      timestamp: new Date(),
    }
    setMessages((prev: ConversationMessage[]) => [...prev, newMessage])
  }, [msgCounter])

  const startVerification = useCallback(async (olbId: string) => {
    try {
      setLoading(true)
      setError(null)
      console.log('Starting verification with olbId', olbId)
      const res = await api.verification.start(olbId)
      const raw = await res.json()
      console.log('start response raw', raw)
      const data = {
        sessionId: raw.session_id,
        currentStep: raw.current_step,
        sessionType: raw.session_type,
        requiresFace: raw.requires_face_recognition,
      }
      if (!data.sessionId) throw new Error('No session id returned')
      setState((prev: VerificationState) => ({ ...prev, sessionId: data.sessionId, currentStep: data.currentStep, sessionType: data.sessionType }))
      if (data.sessionType === 'returning_visit') {
        addMessage('assistant', 'Let\'s verify your identity with facial recognition.')
      } else {
        addMessage('assistant', 'Let\'s verify your identity. We\'ll confirm your name, your 8-digit Online Banking ID, and send you a 6-digit security code.')
      }
      return data
    } catch (e: any) {
      setError(e.message)
      throw e
    } finally { setLoading(false) }
  }, [addMessage])

  const submitName = useCallback(async (name: string) => {
    if (!state.sessionId) throw new Error('No active session')
    try {
      setLoading(true); setError(null)
      const res = await api.verification.submitName(state.sessionId, name)
      const raw = await res.json()
      const nextStep = raw.next_step || raw.nextStep
      setState((prev: VerificationState) => ({ ...prev, currentStep: nextStep }))
      addMessage('user', `My name is ${name}`)
      addMessage('assistant', `Thanks, ${name}. Now, what's your 8-digit Online Banking ID?`)
      return { nextStep }
    } catch (e: any) { setError(e.message); throw e } finally { setLoading(false) }
  }, [state.sessionId, addMessage])

  const submitOlbId = useCallback(async (olbId: string, name?: string) => {
    if (!state.sessionId) throw new Error('No active session')
    try {
      setLoading(true); setError(null)
      const res = await api.verification.submitOlbId(state.sessionId, olbId, name)
      const raw = await res.json()
      const nextStep = raw.next_step || raw.nextStep
      setState((prev: VerificationState) => ({ ...prev, currentStep: nextStep }))
      addMessage('user', `My OLB ID is ${olbId}`)
      if (nextStep === 'otp') {
        addMessage('assistant', 'Great. I\'m sending a 6-digit security code to your registered mobile. Please read it out or type it in when you receive it.')
      } else if (nextStep === 'face_verification') {
        addMessage('assistant', 'Please look at the camera so I can verify your identity.')
      }
      return { nextStep }
    } catch (e: any) { setError(e.message); throw e } finally { setLoading(false) }
  }, [state.sessionId, addMessage])

  const sendOtp = useCallback(async () => {
    if (!state.sessionId) throw new Error('No active session')
    try { setLoading(true); setError(null)
      const res = await api.verification.sendOtp(state.sessionId)
      const raw = await res.json()
      return raw
    } catch (e: any) { setError(e.message); throw e } finally { setLoading(false) }
  }, [state.sessionId])

  const verifyOtp = useCallback(async (otp: string) => {
    if (!state.sessionId) throw new Error('No active session')
    try { setLoading(true); setError(null)
      const res = await api.verification.verifyOtp(state.sessionId, otp)
      const raw = await res.json()
      const nextStep = raw.next_step || raw.nextStep
      setState((prev: VerificationState) => ({ ...prev, currentStep: nextStep }))
      addMessage('user', `The code is ${otp}`)
      addMessage('assistant', 'Perfect, I\'ve confirmed your identity. To make future sign-ins faster and more secure, I\'ll take a quick facial snapshot. Please look at the camera.')
      return { nextStep }
    } catch (e: any) { setError(e.message); throw e } finally { setLoading(false) }
  }, [state.sessionId, addMessage])

  const enrollFace = useCallback(async (faceData: any) => {
    if (!state.sessionId) throw new Error('No active session')
    try { setLoading(true); setError(null)
      const file = await faceInputToFile(faceData)
      const res = await api.verification.enrollFace(state.sessionId, file)
      const raw = await res.json()
      const nextStep = raw.next_step || raw.nextStep || 'complete'
      setState((prev: VerificationState) => ({ ...prev, currentStep: nextStep, isVerified: true }))
      addMessage('assistant', 'Face enrolled successfully. Next time, I\'ll use this to recognise you. You\'re verified and can now ask for your balance.')
      return { nextStep }
    } catch (e: any) { setError(e.message); throw e } finally { setLoading(false) }
  }, [state.sessionId, addMessage])

  const matchFace = useCallback(async (faceData: any) => {
    if (!state.sessionId) throw new Error('No active session')
    try { setLoading(true); setError(null)
      const file = await faceInputToFile(faceData)
      const res = await api.verification.matchFace(state.sessionId, file)
      const raw = await res.json()
      const nextStep = raw.next_step || raw.nextStep
      const confidence = raw.confidence
      const success = !!raw.success
      setState((prev: VerificationState) => ({ ...prev, currentStep: nextStep, faceConfidence: confidence, isVerified: false }))
      if (success && nextStep === 'olb_confirmation') {
        addMessage('assistant', 'Face verified. Please confirm your 8-digit Online Banking ID.')
      } else if (!success) {
        addMessage('assistant', 'I can\'t verify your identity. For security, I have to end the session now.')
      }
      return { nextStep, confidence }
    } catch (e: any) {
      setError(e.message)
      setState((prev: VerificationState) => ({ ...prev, currentStep: 'failed' }))
      addMessage('assistant', 'I can\'t verify your identity. For security, I have to end the session now.')
      throw e
    } finally { setLoading(false) }
  }, [state.sessionId, addMessage])

  const getBalance = useCallback(async () => {
    if (!state.sessionId) throw new Error('No active session')
    try { setLoading(true); setError(null)
      const res = await api.account.getBalance(state.sessionId)
      const raw = await res.json()
      addMessage('assistant', `Your current account balance is £${raw.balance}. Is there anything else I can help you with today?`)
      return raw
    } catch (e: any) { setError(e.message); throw e } finally { setLoading(false) }
  }, [state.sessionId, addMessage])

  return { state, loading, error, messages, addMessage, startVerification, submitName, submitOlbId, sendOtp, verifyOtp, enrollFace, matchFace, getBalance }
}
