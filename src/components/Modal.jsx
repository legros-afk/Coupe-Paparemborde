import useNativeDialog from '../hooks/useNativeDialog'

export default function Modal({ labelledBy, onClose, children, className = '' }) {
  const dialog = useNativeDialog()

  return (
    <dialog
      ref={dialog}
      aria-labelledby={labelledBy}
      onCancel={event => { event.preventDefault(); onClose() }}
      onClick={event => { if (event.target === dialog.current) onClose() }}
      className={`fixed inset-x-0 bottom-0 top-auto mx-auto my-0 w-full max-w-lg max-h-[85dvh] overflow-y-auto rounded-t-3xl bg-white p-6 pb-8 text-warm-black backdrop:bg-black/40 ${className}`}
    >
      <div onClick={event => event.stopPropagation()}>{children}</div>
    </dialog>
  )
}
