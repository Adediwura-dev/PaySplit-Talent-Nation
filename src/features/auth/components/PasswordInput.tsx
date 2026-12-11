import { useState } from 'react'
import { EyeIcon, EyeOffIcon, Input, type InputProps } from '@/components/ui'

/** Input with a show / hide toggle. The toggle is a real button with an accessible name. */
export function PasswordInput(props: Omit<InputProps, 'type' | 'trailing'>) {
  const [visible, setVisible] = useState(false)
  return (
    <Input
      {...props}
      type={visible ? 'text' : 'password'}
      autoComplete={props.autoComplete ?? 'current-password'}
      trailing={
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
          className="focus-ring touch-target -m-1 flex size-8 items-center justify-center rounded-full text-gray-700 hover:text-gray-900"
        >
          {visible ? <EyeOffIcon size={18} /> : <EyeIcon size={18} />}
        </button>
      }
    />
  )
}
