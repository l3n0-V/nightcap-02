import { useState } from 'react'
import { ArrowRight, Check } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Status } from '../components/Status'
import { FLAVORS, SPIRITS, type TasteProfile } from '../types/cocktail'

function ChoiceGroup<T extends string>({ title, choices, selected, onChange }: {
  title: string
  choices: readonly T[]
  selected: T[]
  onChange: (selection: T[]) => void
}) {
  return (
    <fieldset className="choice-group">
      <legend>{title}</legend>
      <div className="choices">
        {choices.map((choice) => {
          const active = selected.includes(choice)
          return (
            <button type="button" key={choice} className="choice" aria-pressed={active}
              onClick={() => onChange(active ? selected.filter((value) => value !== choice) : [...selected, choice])}>
              <span className="choice-check"><Check size={13} aria-hidden="true" /></span>{choice}
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}

function TasteForm({ profile, onSave }: { profile: TasteProfile; onSave: (profile: TasteProfile) => Promise<void> }) {
  const [draft, setDraft] = useState(profile)
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')

  function update(next: TasteProfile) {
    setDraft(next)
    setStatus('idle')
  }

  async function save() {
    setStatus('saving')
    try {
      await onSave(draft)
      setStatus('saved')
    } catch {
      setStatus('error')
    }
  }

  return (
    <form className="taste-form" onSubmit={(event) => { event.preventDefault(); void save() }}>
      <fieldset className="taste-fields" disabled={status === 'saving'}>
        <ChoiceGroup title="Preferred spirits" choices={SPIRITS} selected={draft.spirits}
          onChange={(spirits) => update({ ...draft, spirits })} />
        <ChoiceGroup title="Favorite flavors" choices={FLAVORS} selected={draft.flavors}
          onChange={(flavors) => update({ ...draft, flavors })} />
      </fieldset>
      <div className="form-actions">
        <button className="button button-primary" type="submit" disabled={status === 'saving'}>
          {status === 'saving' ? 'Saving…' : 'Save my palate'} <ArrowRight size={17} />
        </button>
        {status === 'saved' && <Link className="text-link" to="/">See my picks <ArrowRight size={17} /></Link>}
      </div>
      {status === 'saved' && <p className="form-message" role="status">Your palate is saved.</p>}
      {status === 'error' && <p className="form-message" role="alert">We couldn’t save your palate. Please try again.</p>}
    </form>
  )
}

export function Profile({ profile, failed, retry, saveProfile }: {
  profile: TasteProfile | null
  failed: boolean
  retry: () => void
  saveProfile: (profile: TasteProfile) => Promise<void>
}) {
  return (
    <div className="shell inner-page profile-page">
      <header className="page-heading">
        <h1>My palate.</h1>
        <p>Choose the spirits and flavors you enjoy. We’ll use your picks to recommend cocktails. Select as many as you like.</p>
      </header>
      {failed ? <Status title="We couldn’t load your palate" error>
        <button className="button button-outline" type="button" onClick={retry}>Try again</button>
      </Status> : profile ? <TasteForm profile={profile} onSave={saveProfile} /> : <Status title="Loading your palate…" loading />}
    </div>
  )
}
