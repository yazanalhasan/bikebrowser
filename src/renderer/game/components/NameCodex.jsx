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
const BUTTON = 'min-h-[44px] min-w-[44px] rounded-md border-2 border-[#3b2212] font-semibold cursor-pointer active:scale-95';
/** Book chrome and category glyphs, drawn by scripts/art/names_book_ui.lua. */
const ART = '/assets/game/ui/codex';
const PIXELS = { imageRendering: 'pixelated' };
const KIND_COLOR = { place: '#b4472e', plant: '#5f8a3a', animal: '#8a5a32', food: '#4f86a6', tool: '#6f7a80' };
const RIBBONS = Object.values(KIND_COLOR);

function Glyph({ name, size = 32 }) {
  return <img src={`${ART}/${name}.png`} alt="" width={size} height={size} draggable={false} className="shrink-0" style={PIXELS} />;
}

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
    <span className="rounded-md border border-[#8a5a32] bg-[#f6dc9c] px-2.5 py-0.5 text-[14px] text-[#3b2212]">
      {children}
    </span>
  );
}

function Line({ label, children }) {
  return (
    <p className="text-[16px] leading-snug text-[#3b2212]">
      <span className="font-semibold">{label}: </span>{children}
    </p>
  );
}

function NameEntry({ entry, onPlay, muted }) {
  const { localName, romanized, language, meaning, scientificName, alsoKnownAs } = entry;
  const howToSay = entry.pronunciation ?? entry.ipa;
  return (
    <li data-name-id={entry.id} className="min-w-0 rounded-md border-2 border-[#3b2212] bg-[#fffaea] px-4 py-3"
      style={{ boxShadow: `inset 6px 0 0 ${KIND_COLOR[entry.kind]}` }}>
      <p data-field="localName" lang={language} dir="auto" className="font-bold text-[#2a170a] break-words"
        style={scriptStyle(localName, 22)}>{localName}</p>
      {romanized !== localName && (
        <p data-field="romanized" lang={`${language.split('-')[0]}-Latn`} dir="ltr"
          className="text-[16px] text-[#6b4a2c]">{romanized}</p>
      )}
      <div className="mt-1 space-y-1">
        {meaning && <Line label="What it means">{meaning}</Line>}
        {howToSay && <Line label="How to say it">{howToSay}</Line>}
        {entry.audioKey && (
          <div className="flex flex-wrap items-center gap-2 py-1">
            <button type="button" disabled={muted} onClick={() => onPlay(entry.audioKey, 'normal')}
              className={`${BUTTON} bg-[#8a4f28] px-4 text-[#fff6da] disabled:opacity-50`}>Hear it</button>
            <button type="button" disabled={muted} onClick={() => onPlay(entry.audioKey, 'slow')}
              className={`${BUTTON} bg-[#f3e2b8] px-4 text-[#3b2212] disabled:opacity-50`}>Hear it slowly</button>
            {muted && <span className="text-[14px] text-[#6b4a2c]">Sound is off.</span>}
          </div>
        )}
        {scientificName && <Line label="Science name"><i lang="la">{scientificName}</i></Line>}
        {alsoKnownAs.map((other) => (
          <div data-field="alsoKnownAs" key={other.name}>
            <Line label="Also called">
              <bdi lang={other.language}>{other.name}</bdi>
              {other.note && <span className="block text-[14px] text-[#6b4a2c]">{other.note}</span>}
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
  const tabs = useRef(null);
  const closeButton = useRef(null);
  const play = useNameClips();

  useEffect(() => { closeButton.current?.focus(); }, []);
  useEffect(() => { if (scroller.current) scroller.current.scrollTop = 0; }, [regionId]);

  /** Bring a category heading to the top, below the tabs when they sit across the page. */
  const jumpTo = (kind) => {
    const box = scroller.current;
    const section = box.querySelector(`section[data-kind="${kind}"]`);
    const covered = window.matchMedia('(min-width: 1024px)').matches ? 0 : tabs.current.offsetHeight;
    box.scrollTop += section.getBoundingClientRect().top - box.getBoundingClientRect().top - covered;
  };

  return (
    <div role="dialog" aria-modal="true" aria-label="Names Book" data-testid="name-codex"
      className="absolute inset-0 z-[70] flex flex-col bg-[#2a170a] text-left sm:p-3"
      style={{ paddingTop: 'max(env(safe-area-inset-top), 0px)', paddingBottom: 'env(safe-area-inset-bottom)' }}>
      <div data-testid="name-codex-book"
        className="mx-auto flex min-h-0 w-full max-w-7xl flex-1 flex-col border-[8px] border-solid bg-[#fbf0cf] sm:border-[16px]"
        style={{ ...PIXELS, borderImage: `url(${ART}/book_frame.png) 8 stretch` }}>
        <div className="flex items-center gap-2 border-b-2 border-[#3b2212] bg-[#7a4523] px-2 py-2">
          {region && (
            <button type="button" onClick={() => setRegionId(null)}
              aria-label="Back to regions"
              className={`${BUTTON} bg-[#f3e2b8] px-3 text-[#3b2212]`}>Back</button>
          )}
          <span className="hidden sm:block"><Glyph name="book" /></span>
          <h1 className="flex-1 truncate text-base font-bold text-[#fff6da] sm:text-xl">Names Book</h1>
          <button ref={closeButton} type="button" onClick={onClose}
            className={`${BUTTON} bg-[#f3e2b8] px-4 text-[#3b2212]`}>Close</button>
        </div>

        <div ref={scroller} data-testid="name-codex-scroll" className="min-h-0 flex-1 overflow-y-auto"
          style={{ touchAction: 'pan-y', overscrollBehavior: 'contain' }}>
          {!region && (
            <div className="grid min-h-full grid-cols-1 content-start lg:content-stretch lg:grid-cols-[1fr_2fr]">
              <div className="flex items-center gap-3 p-3 sm:p-4 lg:flex-col lg:justify-center lg:border-r-4 lg:border-double lg:border-[#c99560] lg:text-center">
                <Glyph name="book" size={64} />
                <p className="text-[18px] text-[#3b2212] lg:text-2xl">Pick a part of the world to see its names.</p>
              </div>
              <ul className="grid grid-cols-1 content-center gap-2 p-3 pt-0 sm:grid-cols-2 sm:gap-3 sm:p-4">
                {regions.map((r, i) => (
                  <li key={r.id}>
                    <button type="button" data-region-id={r.id} onClick={() => setRegionId(r.id)}
                      className={`${BUTTON} flex w-full items-center justify-between gap-2 bg-[#fffaea] py-2 pl-5 pr-4 text-left text-[18px] text-[#2a170a] lg:min-h-[72px]`}
                      style={{ boxShadow: `inset 10px 0 0 ${RIBBONS[i % RIBBONS.length]}` }}>
                      <span>{r.title}</span>
                      <span className="text-[14px] font-normal text-[#6b4a2c]">
                        {r.count === 1 ? '1 name' : `${r.count} names`}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {region && (
            <div className="grid min-h-full grid-cols-1 content-start lg:grid-cols-[17rem_1fr] lg:grid-rows-[auto_1fr]">
              <div className="p-3 sm:p-4 lg:col-start-1 lg:row-start-1 lg:border-r-4 lg:border-double lg:border-[#c99560]">
                <h2 className="text-2xl font-bold text-[#2a170a]">{region.title}</h2>
                <p className="mt-1 text-[14px] leading-snug text-[#6b4a2c]">
                  “Not checked yet” means we have not found a good source for this word.
                  “Waiting for a speaker to check” means a person who speaks the language still needs to read it.
                </p>
              </div>
              {region.count > 0 && (
                <div className="sticky top-0 z-10 lg:static lg:col-start-1 lg:row-start-2 lg:border-r-4 lg:border-double lg:border-[#c99560] lg:px-4 lg:pb-4">
                  <nav ref={tabs} aria-label="Jump to a kind of name"
                    className="flex gap-1 border-b-2 border-[#3b2212] bg-[#f3e2b8] p-1 lg:sticky lg:top-3 lg:flex-col lg:gap-2 lg:border-0 lg:bg-transparent lg:p-0">
                    {region.groups.map((group) => (
                      <button key={group.kind} type="button" data-jump={group.kind} onClick={() => jumpTo(group.kind)}
                        className={`${BUTTON} flex flex-1 flex-col items-center justify-center gap-0.5 bg-[#fffaea] px-0 py-1 text-[12px] tracking-normal text-[#2a170a] sm:text-[15px] lg:flex-none lg:flex-row lg:justify-start lg:gap-3 lg:px-3 lg:text-[18px]`}
                        style={{ boxShadow: `inset 0 -5px 0 ${KIND_COLOR[group.kind]}` }}>
                        <Glyph name={group.kind} />
                        <span>{group.title}</span>
                      </button>
                    ))}
                  </nav>
                </div>
              )}
              <div className="min-w-0 px-3 pb-4 sm:px-4 lg:col-start-2 lg:row-span-2 lg:row-start-1">
                {region.groups.map((group) => (
                  <section key={group.kind} data-kind={group.kind} className="pt-4">
                    <h3 className="mb-2 flex items-center gap-2 border-b-4 pb-1 text-lg font-bold text-[#2a170a]"
                      style={{ borderColor: KIND_COLOR[group.kind] }}>
                      <Glyph name={group.kind} />
                      {group.title}
                    </h3>
                    <ul className="grid grid-cols-1 items-start gap-2 md:grid-cols-2">
                      {group.entries.map((entry) => (
                        <NameEntry key={entry.id} entry={entry} onPlay={play} muted={muted} />
                      ))}
                    </ul>
                  </section>
                ))}
                {region.count === 0 && <p className="mt-4 text-[16px] text-[#3b2212]">No names here yet.</p>}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
