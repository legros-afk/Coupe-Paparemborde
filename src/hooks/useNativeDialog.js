import { useEffect, useRef } from 'react'

export default function useNativeDialog() {
  const dialog = useRef(null)
  const returnFocus = useRef(null)

  useEffect(() => {
    const node = dialog.current
    returnFocus.current = document.activeElement
    node.showModal()
    return () => {
      node.close()
      if (returnFocus.current?.isConnected) returnFocus.current.focus({ preventScroll: true })
    }
  }, [])

  return dialog
}
