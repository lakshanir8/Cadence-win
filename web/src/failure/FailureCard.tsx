// The failure surface for a store Cadence cannot read (docs/SPEC.md section 4.6): the Windows twin of the Mac
// failure screen. It shows, copies and explains; nothing here writes to the store.
import { useState } from 'react';
import { performFailureAction, type FailureAction } from './failureActions';

export function FailureCard(props: { unsavedText: string; onOpenSettings: () => void }) {
  const [explain, setExplain] = useState<{ message: string; detail: string } | null>(null);
  const act = (a: FailureAction) => {
    const r = performFailureAction(a, {
      unsavedText: props.unsavedText || undefined,
      reload: () => location.reload(),
      openSettings: () => props.onOpenSettings(),
    });
    if (r.explain) setExplain(r.explain);
  };
  return (
    <div className="failcard" data-testid="failure-card">
      <h2 className="p-headline">The store cannot be read.</h2>
      <p className="p-line">Your log is not lost; Cadence cannot open it. Nothing below writes to the store.</p>
      <div className="failcard-actions">
        {props.unsavedText.trim().length > 0 && <button className="p-small" onClick={() => act('copyText')}>Copy what you typed</button>}
        <button className="p-small" onClick={() => act('showFolder')}>Show the store folder</button>
        <button className="p-small" onClick={() => act('showDamagedFile')}>Show the damaged file</button>
        <button className="p-small" onClick={() => act('runDoctor')}>Copy "cadence doctor"</button>
        <button className="p-small" onClick={() => act('updateSteps')}>Update steps</button>
        <button className="p-small" onClick={() => act('restoreBackup')}>Restore a backup</button>
        <button className="p-small" onClick={() => act('tryAgain')}>Try again</button>
        <button className="p-small" onClick={() => act('quit')}>Quit Cadence</button>
      </div>
      {explain && (
        <div className="failcard-explain">
          <p className="p-headline">{explain.message}</p>
          <p className="p-line">{explain.detail}</p>
          <button className="p-small p-strong" onClick={() => setExplain(null)}>OK</button>
        </div>
      )}
    </div>
  );
}
