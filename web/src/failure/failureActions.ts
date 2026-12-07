// Windows twin of CadenceApp/FailureActions.swift (docs/SPEC.md section 4.6). Nothing here writes to the store and
// nothing falls back to another location: every action shows, copies or explains.
export type FailureAction =
  | 'copyText' | 'showFolder' | 'showDamagedFile' | 'runDoctor'
  | 'updateSteps' | 'restoreBackup' | 'tryAgain' | 'quit'

export type FailureResult = { done: boolean; explain?: { message: string; detail: string } }

type Ipc = { postMessage: (s: string) => void }
const ipc = (): Ipc | undefined => (window as unknown as { ipc?: Ipc }).ipc

const send = (cmd: string) => ipc()?.postMessage(`failure|${cmd}`)

export function performFailureAction(
  action: FailureAction,
  ctx: { unsavedText?: string; reload?: () => void; openSettings?: (pane: string) => void } = {},
): FailureResult {
  switch (action) {
    case 'copyText':
      if (!ctx.unsavedText) return { done: false }
      send(`copy|${btoa(unescape(encodeURIComponent(ctx.unsavedText)))}`)
      return { done: true }
    case 'showFolder': send('show-folder'); return { done: true }
    case 'showDamagedFile': send('show-db'); return { done: true }
    case 'runDoctor':
      send(`copy|${btoa('cadence doctor')}`)
      return { done: true, explain: {
        message: 'cadence doctor is copied.',
        detail: 'Paste it in a terminal. It checks the store, the hooks and the agent, and changes nothing.' } }
    case 'updateSteps':
      return { done: true, explain: {
        message: 'Update the app and the command-line tool together.',
        detail: 'Install the latest Cadence for Windows, then open Cadence again. Your log is not touched.' } }
    case 'restoreBackup': ctx.openSettings?.('Data'); return { done: true }
    case 'tryAgain': ctx.reload?.(); return { done: true }
    case 'quit': send('quit'); return { done: true }
  }
}
