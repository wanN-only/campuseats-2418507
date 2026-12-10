import { useEffect, useState } from 'react'

let deferredPrompt = null
const listeners = new Set()

function notify() {
  listeners.forEach((fn) => fn(deferredPrompt))
}

// Runs as soon as this file is imported, before React renders
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  deferredPrompt = e
  notify()
})

window.addEventListener('appinstalled', () => {
  deferredPrompt = null
  notify()
})

export default function useInstallPrompt() {
  const [promptEvent, setPromptEvent] = useState(deferredPrompt)

  useEffect(() => {
    listeners.add(setPromptEvent)
    setPromptEvent(deferredPrompt) // pick up an event that already fired
    return () => listeners.delete(setPromptEvent)
  }, [])

  const install = async () => {
    if (!promptEvent) return
    promptEvent.prompt()
    await promptEvent.userChoice
    deferredPrompt = null // the event can only be used once
    notify()
  }

  return { canInstall: !!promptEvent, install }
}