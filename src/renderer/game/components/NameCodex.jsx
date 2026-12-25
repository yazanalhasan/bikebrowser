/**
 * The Names Book (cards #400, #401 §1): local names per region, for a child.
 *
 * Order inside an entry is a rule, not a style (rulings #393, #394): the local
 * name first, then its romanized spelling, meaning, how to say it, science
 * name, and only then any "also called" name. tests/name-codex.test.mjs
 * fails if that order changes.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { buildNameCodex } from '../data/nameCodex.js';

const ARABIC = /\p{Script=Arabic}/u;
const HAN = /\p{Script=Han}/u;
const BUTTON = 'min-h-[44px] min-w-[44px] rounded-xl font-semibold cursor-pointer active:scale-95';

/** Size, line height and direction for a name in whatever script it is written in. */
function scriptStyle(text, latinSize) {
  if (ARABIC.test(text)) return { fontSize: latinSize + 4, lineHeight: 1.6, letterSpacing: 'normal' };
  if (HAN.test(text)) return { fontSize: latinSize + 2, lineHeight: 1.3 };
  return { fontSize: latinSize, lineHeight: 1.4 };
}

/** Plays a shipped clip (docs/audio/local-name-audio.md §2). Never autoplays. */
function useNameClips() {
  const current = useRef(null);
  useEffect(() => () => current.current?.pause(), []);
  return (audioKey, speed) => {
    current.current?.pause();
    const clip = new Audio();
    const ext = clip.canPlayType('audio/ogg') ? 'ogg' : 'mp3';
    clip.src = `/game/audio/names/${audioKey.replace(/^name\./, '')}.${speed}.${ext}`;
    current.current = clip;
    clip.play()?.catch(() => { /* a clip that cannot play leaves the card silent */ });
  };
}

function Badge({ children }) {
  return (
    <span className="rounded-full border border-amber-400 bg-amber-50 px-2.5 py-0.5 text-[14px] text-amber-900">
      {children}
    </span>
  );
}

function Line({ label, children }) {
  return (
    <p className="text-[16px] leading-snug text-slate-800">
      <span className="font-semibold">{label}: </span>{children}
    </p>
  );
}

function NameEntry({ entry, onPlay, muted }) {
  const { localName, romanized, language, meaning, scientificName, alsoKnownAs } = entry;
  const howToSay = entry.pronunciation ?? entry.ipa;
  return (
    <li data-name-id={entry.id} className="rounded-2xl border-2 border-sky-200 bg-white px-4 py-3">
      <p data-field="localName" lang={language} dir="auto" className="font-bold text-slate-900 break-words"
        style={scriptStyle(localName, 22)}>{localName}</p>
      {romanized !== localName && (
        <p data-field="romanized" lang={`${language.split('-')[0]}-Latn`} dir="ltr"
          className="text-[16px] text-slate-600">{romanized}</p>
      )}
      <div className="mt-1 space-y-1">
        {meaning && <Line label="What it means">{meaning}</Line>}
        {howToSay && <Line label="How to say it">{howToSay}</Line>}
        {entry.audioKey && (
          <div className="flex flex-wrap items-center gap-2 py-1">
            <button type="button" disabled={muted} onClick={() => onPlay(entry.audioKey, 'normal')}
              className={`${BUTTON} bg-sky-500 px-4 text-white disabled:opacity-50`}>Hear it</button>
            <button type="button" disabled={muted} onClick={() => onPlay(entry.audioKey, 'slow')}
              className={`${BUTTON} bg-sky-100 px-4 text-sky-900 disabled:opacity-50`}>Hear it slowly</button>
            {muted && <span className="text-[14px] text-slate-600">Sound is off.</span>}
          </div>
        )}
        {scientificName && <Line label="Science name"><i lang="la">{scientificName}</i></Line>}
        {alsoKnownAs.map((other) => (
          <div data-field="alsoKnownAs" key={other.name}>
            <Line label="Also called">
              <bdi lang={other.language}>{other.name}</bdi>
              {other.note && <span className="block text-[14px] text-slate-600">{other.note}</span>}
            </Line>
          </div>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {entry.verified !== 'source' && <Badge>Not checked yet</Badge>}
        {entry.nativeCheck === 'pending' && <Badge>Waiting for a speaker to check</Badge>}
      </div>
    </li>
  );
}

export default function NameCodex({ onClose, muted = false, records, initialRegionId = null }) {
  const regions = useMemo(() => buildNameCodex(records), [records]);
  const [regionId, setRegionId] = useState(initialRegionId);
  const region = regions.find((r) => r.id === regionId) ?? null;
  const scroller = useRef(null);
  const closeButton = useRef(null);
  const play = useNameClips();

  useEffect(() => { closeButton.current?.focus(); }, []);
  useEffect(() => { if (scroller.current) scroller.current.scrollTop = 0; }, [regionId]);

  return (
    <div role="dialog" aria-modal="true" aria-label="Names Book" data-testid="name-codex"
      className="absolute inset-0 z-[70] flex flex-col bg-sky-50 text-left"
      style={{ paddingTop: 'env(safe-area-inset-top)', paddingBottom: 'env(safe-area-inset-bottom)' }}>
      <div className="flex items-center gap-2 border-b-2 border-sky-200 bg-white px-3 py-2">
        {region && (
          <button type="button" onClick={() => setRegionId(null)}
            aria-label="Back to regions"
            className={`${BUTTON} bg-sky-100 px-3 text-sky-900`}>Back</button>
        )}
        <h1 className="flex-1 truncate text-base font-bold text-sky-900 sm:text-lg">Names Book</h1>
        <button ref={closeButton} type="button" onClick={onClose}
          className={`${BUTTON} bg-slate-200 px-4 text-slate-900`}>Close</button>
      </div>

      <div ref={scroller} data-testid="name-codex-scroll" className="min-h-0 flex-1 overflow-y-auto"
        style={{ touchAction: 'pan-y', overscrollBehavior: 'contain' }}>
        <div className="mx-auto max-w-2xl p-3 sm:p-4">
          {!region && (
            <>
              <p className="mb-3 text-[18px] text-slate-800">Pick a part of the world to see its names.</p>
              <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {regions.map((r) => (
                  <li key={r.id}>
                    <button type="button" data-region-id={r.id} onClick={() => setRegionId(r.id)}
                      className={`${BUTTON} flex w-full items-center justify-between gap-2 border-2 border-sky-200 bg-white px-4 py-2 text-left text-[18px] text-slate-900`}>
                      <span>{r.title}</span>
                      <span className="text-[14px] font-normal text-slate-600">
                        {r.count === 1 ? '1 name' : `${r.count} names`}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}

          {region && (
            <>
              <h2 className="text-2xl font-bold text-slate-900">{region.title}</h2>
              <p className="mt-1 text-[14px] leading-snug text-slate-700">
                “Not checked yet” means we have not found a good source for this word.
                “Waiting for a speaker to check” means a person who speaks the language still needs to read it.
              </p>
              {region.groups.map((group) => (
                <section key={group.kind} data-kind={group.kind} className="mt-4">
                  <h3 className="mb-2 text-lg font-bold text-sky-900">{group.title}</h3>
                  <ul className="space-y-2">
                    {group.entries.map((entry) => (
                      <NameEntry key={entry.id} entry={entry} onPlay={play} muted={muted} />
                    ))}
                  </ul>
                </section>
              ))}
              {region.count === 0 && <p className="mt-4 text-[16px] text-slate-700">No names here yet.</p>}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
