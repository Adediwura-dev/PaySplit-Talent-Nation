import { useEffect, useRef, useState } from 'react'
import type { Profile } from '@/api/users'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { Button, ConfirmModal, FileDropzone, Modal, useToast } from '@/components/ui'
import { PROFILE_IMAGE_TYPES } from '@/api/users'
import { removeProfileImage, selectImageMutation, uploadProfileImage } from '../settingsSlice'
import { validateProfileImage } from '../settingsSchemas'
import { Avatar } from './Avatar'

export interface ProfileImageModalProps {
  open: boolean
  onClose: () => void
  profile: Profile
}

/**
 * Designed without Figma ("Change profile photo" button only). PNG / JPG / WebP up to 5MB,
 * validated before upload; the preview is an object URL that is revoked when replaced or
 * on close. Removal asks for confirmation.
 */
export function ProfileImageModal({ open, onClose, profile }: ProfileImageModalProps) {
  const dispatch = useAppDispatch()
  const { toast } = useToast()
  const mutation = useAppSelector(selectImageMutation)
  const [file, setFile] = useState<File | null>(null)
  const [fileError, setFileError] = useState<string | null>(null)
  const [confirmRemove, setConfirmRemove] = useState(false)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const urlRef = useRef<string | null>(null)
  const busy = mutation.status === 'loading'

  /** One object URL at a time; the previous one is revoked when replaced, cleared or unmounted. */
  function setPreview(next: File | null) {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current)
    urlRef.current = next ? URL.createObjectURL(next) : null
    setPreviewUrl(urlRef.current)
  }
  useEffect(
    () => () => {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current)
    },
    [],
  )

  function choose(next: File | null) {
    const error = next ? validateProfileImage(next) : null
    setFileError(error)
    const accepted = next && !error ? next : null
    setFile(accepted)
    setPreview(accepted)
  }

  function close() {
    if (busy) return
    choose(null)
    setConfirmRemove(false)
    onClose()
  }

  async function upload() {
    if (!file) return
    const result = await dispatch(uploadProfileImage(file))
    if (uploadProfileImage.fulfilled.match(result)) {
      toast({ title: 'Profile photo updated', variant: 'success' })
      close()
    } else if (result.payload?.status === 413) {
      setFileError('That image is larger than 5MB. Choose a smaller one.')
    } else if (result.payload?.code === 'INVALID_IMAGE') {
      setFileError('Choose a PNG, JPG or WebP image.')
    } else {
      setFileError(result.payload?.message ?? 'Upload failed. Please try again.')
    }
  }

  async function remove() {
    const result = await dispatch(removeProfileImage())
    if (removeProfileImage.fulfilled.match(result)) {
      toast({ title: 'Profile photo removed', variant: 'success' })
      close()
    }
  }

  const { user } = profile
  return (
    <>
      <Modal
        open={open && !confirmRemove}
        onClose={close}
        title="Change profile photo"
        description="PNG, JPG or WebP, up to 5MB."
        size="sm"
        footer={
          <div className="grid gap-3 sm:grid-cols-2">
            {user.profileImageUrl ? (
              <Button variant="outline" onClick={() => setConfirmRemove(true)} disabled={busy}>
                Remove photo
              </Button>
            ) : (
              <Button variant="secondary" onClick={close} disabled={busy}>
                Cancel
              </Button>
            )}
            <Button onClick={() => void upload()} disabled={!file} loading={busy}>
              Upload photo
            </Button>
          </div>
        }
      >
        <div className="grid gap-5">
          <div className="flex items-center gap-4">
            <Avatar
              firstName={user.firstName}
              lastName={user.lastName}
              email={user.email}
              src={previewUrl ?? user.profileImageUrl}
              size="md"
            />
            <p className="text-sm text-gray-700">
              {previewUrl
                ? 'Preview of your new photo.'
                : user.profileImageUrl
                  ? 'Your current photo.'
                  : 'No photo yet; your initials are shown.'}
            </p>
          </div>
          <FileDropzone
            label="Choose a photo"
            accept={PROFILE_IMAGE_TYPES.join(',')}
            formats="PNG, JPG or WebP (up to 5MB)"
            file={file}
            onFileChange={choose}
            error={fileError ?? undefined}
            disabled={busy}
            preview={
              previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Preview of the chosen file"
                  className="mx-auto max-h-40 rounded-lg object-contain"
                />
              ) : undefined
            }
          />
        </div>
      </Modal>
      <ConfirmModal
        open={confirmRemove}
        title="Remove profile photo?"
        description="Your initials will be shown instead. You can upload a new photo any time."
        confirmLabel="Remove photo"
        destructive
        loading={busy}
        error={mutation.error}
        onConfirm={() => void remove()}
        onClose={() => !busy && setConfirmRemove(false)}
      />
    </>
  )
}
