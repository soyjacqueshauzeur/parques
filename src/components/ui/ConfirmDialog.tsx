import { LoaderCircle, TriangleAlert } from 'lucide-react'
import { Modal } from './Modal'

interface ConfirmDialogProps {
  open: boolean
  title: string
  message: string
  confirmLabel?: string
  cancelLabel?: string
  tone?: 'danger' | 'primary'
  loading?: boolean
  onConfirm: () => void
  onClose: () => void
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  tone = 'danger',
  loading = false,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      dismissible={!loading}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={loading}>
            {cancelLabel}
          </button>
          <button
            type="button"
            className={tone === 'danger' ? 'btn btn-danger' : 'btn btn-primary'}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? <LoaderCircle size={16} className="animate-spin" aria-hidden="true" /> : null}
            {confirmLabel}
          </button>
        </>
      }
    >
      <div className="flex items-start gap-4">
        <span
          className={
            tone === 'danger'
              ? 'grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-parques-red/30 bg-parques-red/10 text-parques-red'
              : 'grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-brand-400/30 bg-brand-500/10 text-brand-300'
          }
        >
          <TriangleAlert size={20} aria-hidden="true" />
        </span>
        <p className="pt-1 text-sm leading-relaxed text-cream/80">{message}</p>
      </div>
    </Modal>
  )
}
