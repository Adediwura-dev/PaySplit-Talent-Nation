import { useState } from 'react'
import type { KycStatusResponse } from '@/api/kyc'
import type { ApiError } from '@/api/errors'
import { Button, CameraIcon, FileDropzone } from '@/components/ui'
import { validateImageFile } from '@/lib/files'
import { useCamera } from '../hooks/useCamera'
import { useObjectUrl } from '../hooks/useObjectUrl'

export interface LivenessStepProps {
  status: KycStatusResponse | null
  submitting: boolean
  onSubmit: (selfie: Blob) => Promise<ApiError | null>
}

/**
 * Camera capture with a file-upload fallback (docs/design/kyc/kyc-3.png "Take shot").
 * The selfie never leaves the device until the user confirms "Use this photo".
 */
export function LivenessStep({ status, submitting, onSubmit }: LivenessStepProps) {
  const { videoRef, state: cameraState, supported, start, stop, capture } = useCamera()
  const [shot, setShot] = useState<Blob | null>(null)
  const [mode, setMode] = useState<'camera' | 'upload'>(supported ? 'camera' : 'upload')
  const [uploadError, setUploadError] = useState<string | undefined>(undefined)
  const [formError, setFormError] = useState<string | null>(null)
  const shotUrl = useObjectUrl(shot)
  const liveness = status?.steps.liveness
  const attemptsLeft = liveness?.attemptsRemaining
  const locked = attemptsLeft !== undefined && attemptsLeft <= 0

  async function takeShot() {
    const blob = await capture()
    if (!blob) {
      setFormError("We couldn't capture a frame. Try again or upload a photo.")
      return
    }
    setShot(blob)
    stop()
  }

  function retake() {
    setShot(null)
    setFormError(null)
    if (mode === 'camera') void start()
  }

  function pickFile(file: File | null) {
    const message = file ? validateImageFile(file) : null
    setUploadError(message ?? undefined)
    setShot(message ? null : file)
    setFormError(null)
  }

  async function submit() {
    if (!shot) return
    const error = await onSubmit(shot)
    if (error) setFormError(error.message)
  }

  return (
    <div className="grid gap-4">
      {liveness?.status === 'failed' && liveness.failureReason && (
        <p role="alert" className="rounded-lg bg-danger-50 px-3 py-2 text-sm text-danger-700">
          Last attempt failed: {liveness.failureReason}
          {attemptsLeft !== undefined &&
            ` (${attemptsLeft} attempt${attemptsLeft === 1 ? '' : 's'} left)`}
        </p>
      )}
      {locked && (
        <p role="alert" className="rounded-lg bg-warning-50 px-3 py-2 text-sm text-warning-700">
          You have used all liveness attempts.
          {liveness?.retryAvailableAt &&
            ` Try again after ${new Date(liveness.retryAvailableAt).toLocaleString()}.`}
        </p>
      )}

      {mode === 'camera' && !shot && (
        <div className="grid gap-3">
          <div className="relative aspect-[2.15] overflow-hidden rounded-xl bg-gray-100">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              aria-label="Camera preview"
              className="size-full object-cover"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex items-center justify-center"
            >
              <span className="h-[78%] w-[37%] rounded-[50%] border-4 border-success-500 shadow-[0_0_0_9999px_rgba(255,255,255,0.45)]" />
            </div>
            {cameraState !== 'live' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-gray-100 text-center text-sm text-gray-700">
                <CameraIcon size={32} />
                {cameraState === 'starting' && <p>Starting your camera…</p>}
                {cameraState === 'idle' && (
                  <Button variant="secondary" onClick={() => void start()}>
                    Turn on camera
                  </Button>
                )}
                {cameraState === 'denied' && (
                  <p>
                    Camera access was blocked. Allow it in your browser, or upload a photo instead.
                  </p>
                )}
                {cameraState === 'unavailable' && (
                  <p>No camera is available on this device. Upload a photo instead.</p>
                )}
              </div>
            )}
          </div>
          <p className="text-center text-sm font-medium text-gray-900">
            Position your face inside the oval
          </p>
          <Button
            size="lg"
            fullWidth
            onClick={takeShot}
            disabled={cameraState !== 'live' || locked}
          >
            Take shot
          </Button>
          <Button
            variant="link"
            className="justify-self-center text-sm"
            onClick={() => setMode('upload')}
          >
            Upload a photo instead
          </Button>
        </div>
      )}

      {mode === 'upload' && !shot && (
        <div className="grid gap-3">
          <FileDropzone
            label="Selfie"
            hint="A clear, front-facing photo in good lighting."
            file={null}
            onFileChange={pickFile}
            error={uploadError}
            required
          />
          {supported && (
            <Button
              variant="link"
              className="justify-self-center text-sm"
              onClick={() => setMode('camera')}
            >
              Use my camera instead
            </Button>
          )}
        </div>
      )}

      {shot && (
        <div className="grid gap-3">
          <div className="aspect-[2.15] overflow-hidden rounded-xl bg-gray-100">
            {shotUrl && (
              <img
                src={shotUrl}
                alt="Your selfie, ready to submit"
                className="size-full object-contain"
              />
            )}
          </div>
          {formError && (
            <p role="alert" className="rounded-lg bg-danger-50 px-3 py-2 text-sm text-danger-700">
              {formError}
            </p>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <Button variant="secondary" size="lg" onClick={retake} disabled={submitting}>
              Retake
            </Button>
            <Button size="lg" onClick={submit} loading={submitting} disabled={locked}>
              Use this photo
            </Button>
          </div>
        </div>
      )}

      {!shot && formError && (
        <p role="alert" className="rounded-lg bg-danger-50 px-3 py-2 text-sm text-danger-700">
          {formError}
        </p>
      )}
    </div>
  )
}
