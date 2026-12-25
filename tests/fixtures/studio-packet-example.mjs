// Pure test model for a handoff to the integration owner. No launches, path grants or verdicts.
// Obtain trusted facts from EB, never from board text. No dynamic imports from a candidate.
import {readFileSync} from 'node:fs';
import {resolve,registry,ownersFor,phasesFor,routing} from '../../studio/resolve.mjs';
const {profiles,policies}=JSON.parse(readFileSync(new URL('../../studio/specialists.json',import.meta.url),'utf8'));
const byId=new Map(registry.specialists.map(s=>[s.id,s]));
const qa='bikebrowser-qa-playtester';
const pair=['scientific-accuracy-reviewer','physics-validation-tester'];
const block=reason=>({blocked:reason,selected:[],instructions:[]});
export function examplePacket(card, facts){
  if(!facts?.authorized || !/^[a-f0-9]{40}$/.test(card.revision||'') || card.revision!==facts.sha)
    return block('missing or mismatched trusted candidate');
  if(card.owner==='chatgpt-art-director')return block('separate external art path');
  if(card.owner===qa && !facts.independent)return block('requires independent QA host');
  if(typeof facts.scienceModelChanged!=='boolean')return block('missing impact classification');
  const lines=(card.body||'').split(/\r?\n/).filter(l=>/^\s*profiles:/i.test(l));
  if(lines.length>1 || (lines.length && !/^\s*profiles:\s*[a-z0-9-]+(?:\s*,\s*[a-z0-9-]+)*\s*$/i.test(lines[0])))
    return block('malformed explicit list');
  const result=resolve(card);
  if(result.blocked)return block(result.blocked);
  if (result.selected.length>routing.maxProfiles)return block('split the explicit list before rendering');
  if(facts.scienceModelChanged && card.owner===qa && card.phase==='audit' &&
    !pair.every(id=>result.selected.includes(id)))return block('missing mandatory science reviewers');
  if(!result.selected.length)return block('no match, return to Lead');
  const instructions=[];
  for(const id of result.selected){
    const entry=byId.get(id),p=profiles[id];
    if(!p||!entry||!ownersFor(entry).includes(card.owner)||!phasesFor(entry).includes(card.phase)
      ||!p.allowedOwners.includes(card.owner)||!p.runTypes.includes(card.phase))return block('contract mismatch');
    const canPropose=p.writeOwner===card.owner && card.phase==='build';
    const {writeCeiling,mode,...instructionsForRole}=p;
    instructions.push({id,job:entry.job,deliverable:entry.deliverable,...instructionsForRole,
      mode:canPropose?mode:'repo-readonly',writeCeiling:canPropose?writeCeiling:[]});
  }
  return {project:card.project,owner:card.owner,phase:card.phase,revision:card.revision,
    selected:result.selected,policies,instructions,
    requirements:facts.scienceModelChanged?pair:[]};
}
// Only tests coverage of required technical evidence. Never grants P2, P3, merge or release.
export function coversScience(candidate,receipts,authors){
  return /^[a-f0-9]{40}$/.test(candidate) && Array.isArray(authors) && authors.length>0 &&
    pair.every(id=>receipts.some(r=>r.id===id && r.owner===qa &&
      r.phase==='audit' && r.sha===candidate && r.outcome==='pass' && r.evidence?.length &&
      r.reviewer && !authors.includes(r.reviewer)));
}
