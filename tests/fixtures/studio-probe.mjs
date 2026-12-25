// Run only in an isolated Node process against the pinned, reviewed selector.
// Trigger proposals are tested in memory and restored, with no file or board writes.
import { readFileSync } from 'node:fs';
import { resolve, routing } from '../../studio/resolve.mjs';
const load = f => JSON.parse(readFileSync(new URL(f,import.meta.url),'utf8'));
const fixtures=load('./studio-specialists.json');
const proposed=load('./studio-trigger-suggestions.json');
const card=(x,title)=>({project:'bikebrowser',owner:x.owner,phase:x.runType,title});
export function probe() {
  const old = routing.triggers;
  const result=fixtures.map(x=>({id:x.id,positive:x.positive,nearMiss:x.nearMiss,
    auto:resolve(card(x,x.positive)).selected,
    adjacent:resolve(card(x,x.nearMiss)).selected}));
  try {
    const copy=structuredClone(old);
    for(const [id,extra] of Object.entries(proposed.additions)){
      copy[id]=[...new Set([...copy[id],...extra])];
    }
    routing.triggers=copy;
    for (const [i,x] of fixtures.entries()){
      const y=result[i];
      y.withSuggestions=resolve(card(x,x.positive)).selected;
      y.adjacentWithSuggestions=resolve(card(x,x.nearMiss)).selected;
      if (Object.hasOwn(proposed.additionalExamples,x.id)) {
        y.extra=proposed.additionalExamples[x.id];
        y.extraResult=resolve(card(x,y.extra)).selected;
      }
    }
  } finally { routing.triggers=old; }
  return result;
}
export function summarize(r) {
  return {n:r.length,originalIncludesTarget:r.filter(y=>y.auto.includes(y.id)).length,
    proposedIncludesTarget:r.filter(y=>y.withSuggestions.includes(y.id)).length,
    originalAdjacentOverlap:r.filter(y=>y.adjacent.includes(y.id)).length,
    proposedAdjacentOverlap:r.filter(y=>y.adjacentWithSuggestions.includes(y.id)).length,
    additionalExamples:r.filter(y=>y.extra).length,additionalIncludesTarget:r.filter(y=>y.extraResult?.includes(y.id)).length};
}
