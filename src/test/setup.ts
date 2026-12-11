import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'
import { AxiosError } from 'axios'
import { client } from '@/api/client'

afterEach(() => {
  cleanup()
})

// jsdom does not implement <dialog> methods yet. Minimal polyfill so Modal can be tested.
if (typeof HTMLDialogElement !== 'undefined' && !HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '')
  }
  HTMLDialogElement.prototype.show = function show(this: HTMLDialogElement) {
    this.setAttribute('open', '')
  }
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.removeAttribute('open')
    this.dispatchEvent(new Event('close'))
  }
}

// Tests must never reach the real API: an unmocked request would leak across tests (a late 401
// resets whichever store is current). Reject it instead so the failure is local and immediate.
client.defaults.adapter = (config) =>
  Promise.reject(
    new AxiosError(
      `Unmocked API request in test: ${config.method?.toUpperCase()} ${config.url}`,
      'ERR_UNMOCKED',
      config,
    ),
  )
