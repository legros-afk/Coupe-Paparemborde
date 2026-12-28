export default function SourceAttribution() {
  return (
    <footer className="flex flex-wrap items-center justify-center gap-x-1 px-4 pb-20 pt-2 text-center text-[10px] leading-relaxed text-warm-gray">
      <span>Calendrier :</span>
      <a className="inline-flex min-h-11 min-w-11 items-center underline" href="https://en.wikipedia.org/wiki/2027_Rugby_World_Cup" target="_blank" rel="noreferrer">
        Wikipédia
      </a>
      <span aria-hidden="true">·</span>
      <a className="inline-flex min-h-11 min-w-11 items-center underline" href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">
        CC BY-SA 4.0
      </a>
      <span aria-hidden="true">·</span>
      <a className="inline-flex min-h-11 min-w-11 items-center underline" href="/logos/ATTRIBUTION.md" target="_blank" rel="noreferrer">
        Crédits blasons
      </a>
    </footer>
  )
}
