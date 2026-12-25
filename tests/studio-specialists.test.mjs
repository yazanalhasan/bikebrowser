// Offline contract tests only. No board operations or external commands.
// This helper checks example phrases and host restrictions. It is not a selector.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const json = f => JSON.parse(readFileSync(new URL(f, import.meta.url),'utf8'));
const registry = json('../studio/registry.json');
const bundle = json('../studio/specialists.json');
const schema = json('../studio/specialists.schema.json');
const fixtures = json('./fixtures/studio-specialists.json');
const book = bundle.profiles;
const byId = new Map(registry.specialists.map(s => [s.id, s]));
const all = Object.keys(book).sort();
const qa = 'bikebrowser-qa-playtester';
const lead = 'bikebrowser-lead';
const sci = 'scientific-accuracy-reviewer';
const allRuns = ['art','audit','build','playtest','triage'];
const normalize = s => ' ' + s.normalize('NFKC').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).join(' ') + ' ';
const cue = (p,title) => p.cues.some(c => normalize(title).includes(normalize(c)));
import {resolve,ownersFor,phasesFor,routing} from '../studio/resolve.mjs';
import {examplePacket,coversScience} from './fixtures/studio-packet-example.mjs';
import {probe,summarize} from './fixtures/studio-probe.mjs';
const sha=bundle.source.commit;
const trust={authorized:true,sha,independent:true,scienceModelChanged:false};
const card=(owner,phase,ids)=>({project:'bikebrowser',revision:sha,owner,phase,body:'Profiles: '+ids.join(', ')});
test('v1 additive companion covers every registry ID and no other ID', () => {
  assert.equal(registry.version, bundle.source.registryVersion);
  assert.equal(bundle.project, 'bikebrowser');
  assert.equal(bundle.version, 1);
  assert.equal(all.length,80);
  assert.deepEqual(all,registry.specialists.map(s => s.id).sort());
  assert.deepEqual(all,fixtures.map(x => x.id).sort());
  assert.deepEqual(all,[...schema.properties.profiles.required].sort());
  assert.deepEqual(registry.functions.map(f=>registry.specialists.filter(r=>r.function===f.number).length),[0,8,11,12,6,7,12,9,4,11]);
});
test('all selection cues and all behavior and mutation cases are distinct', () => {
  const profiles = Object.values(book);
  for (const entries of [profiles.flatMap(p=>p.cues.map(normalize)),profiles.map(p=>p.test),profiles.map(p=>p.mutation)]) {
    assert.equal(new Set(entries).size, entries.length);
  }
});
test('Lead default and QA-only reviewer exception are both preserved',()=>{
  assert.equal(byId.get(sci).defaultOwner,lead);
  assert.deepEqual(ownersFor(byId.get(sci)),[qa]);
  assert.deepEqual(phasesFor(byId.get(sci)),['audit','playtest']);
  assert.ok(book[sci].ownerException);
  assert.ok(resolve(card(lead,'build',[sci])).blocked);
});
test('external art path stays separate from internal art production',()=>{
  for(const p of Object.values(book)){
    assert.ok(!p.allowedOwners.includes('chatgpt-art-director'));
    assert.ok(!p.allowedOwners.includes('executive-brain-3'));
  }
  assert.ok(examplePacket(card('chatgpt-art-director','art',['character-artist']),trust).blocked);
});
for(const f of fixtures){
  const p=book[f.id];
  const r=byId.get(f.id);
  test(f.id+' / required work, evidence, tests and boundaries',()=>{
    assert.deepEqual(Object.keys(p).sort(),[...schema.$defs.profile.required].sort());
    for (const [key,rule] of Object.entries(schema.$defs.profile.properties)) {
      if(rule.type==='string') assert.ok(p[key].trim(),key);
      if(rule.type==='array'){
        assert.ok(p[key].length >= rule.minItems,key);
        assert.equal(new Set(p[key]).size,p[key].length,key);
        assert.ok(p[key].every(x=>typeof x==='string' && x.trim()),key);
      }
      if(rule.enum) assert.ok(rule.enum.includes(p[key]),key);
    }
    assert.ok(all.some(id=>id!==f.id && p.excludeWhen.includes(id)), 'missing alternative specialist');
    assert.ok(r.job && r.deliverable);
    assert.equal(p.owner, f.id===sci ? qa : r.defaultOwner);
    assert.deepEqual(p.allowedOwners,ownersFor(r));
    assert.deepEqual(p.runTypes,phasesFor(r));
    assert.equal(Boolean(p.ownerException),f.id===sci);
    assert.deepEqual([...p.runTypes,...p.prohibitedRunTypes].sort(),allRuns);
    assert.equal(p.mode==='repo-readonly', p.writeCeiling.length===0);
    if([qa,lead].includes(p.owner))assert.deepEqual(p.writeCeiling,[]);
    if(p.writeCeiling.length){assert.ok(p.runTypes.includes('build'));assert.equal(p.writeOwner,p.owner);}else assert.equal(p.writeOwner,null);
    for(const pattern of p.writeCeiling){
      assert.ok(!pattern.includes('..') && !pattern.includes('\\') && !pattern.startsWith('/'));
      assert.match(pattern,/^(src\/(renderer\/game|game\/assets)\/|tests\/|scripts\/(art\/|generate-act1-art-registry\.mjs$)|public\/(layouts\/|assets\/|game\/audio\/)|docs\/act1-art-manifest\.json$)/);
      if(p.owner==='bikebrowser-audio-voice')assert.match(pattern,/^(public\/game\/audio\/|src\/renderer\/game\/audio\/audioManifest\.js$)/);
      if(p.owner==='bikebrowser-engine-gameplay')assert.doesNotMatch(pattern,/^(public\/assets\/|public\/game\/audio\/|src\/renderer\/game\/audio\/)/);
    }
    assert.ok(p.resources.contextTargetTokens>0);
    assert.ok(p.test.length>60 && p.mutation.length>35);
  });
  test(f.id+' / title, near miss, denied owner and denied phase',()=>{
    assert.equal(f.owner,p.owner);
    assert.equal(f.registryOwnerOverride,Boolean(p.ownerException));
    assert.ok(resolve(card(f.forbiddenOwner,f.runType,[f.id])).blocked);
    assert.ok(resolve(card(f.owner,f.forbiddenRun,[f.id])).blocked);
    for (const run of p.prohibitedRunTypes) assert.ok(resolve(card(f.owner,run,[f.id])).blocked);
    assert.deepEqual(all.filter(id=>cue(book[id],f.positive)),[f.id]);
    assert.equal(cue(p,f.nearMiss),false);
  });
  test(f.id+' / pinned selector and isolated packet across permitted hosts',()=>{
    for(const owner of ownersFor(r))for(const phase of phasesFor(r)){
      const request=card(owner,phase,[f.id]);
      const plan=resolve(request);
      assert.deepEqual(plan.selected,[f.id]);
      const packet=examplePacket(request,trust);
      assert.deepEqual(packet.instructions.map(x=>x.id),[f.id]);
      const role=packet.instructions[0];
      assert.equal(role.job,r.job);
      assert.equal(role.deliverable,r.deliverable);
      assert.deepEqual(role.acceptance,p.acceptance);
      assert.deepEqual(role.steps,p.steps);
      if (phase!=='build'||owner!==p.writeOwner){
        assert.equal(role.mode,'repo-readonly');
        assert.deepEqual(role.writeCeiling,[]);
      }
      if(owner===qa)assert.ok(examplePacket(request,{...trust,independent:false}).blocked);
    }
  });
}
test('offline title probe uses the actual resolver and leaves trigger data unchanged',t=>{
  const original=structuredClone(routing.triggers);
  const output=probe();
  assert.deepEqual(routing.triggers,original);
  const result=summarize(output);
  t.diagnostic(JSON.stringify(result));
  assert.equal(result.n,80);
  assert.equal(result.proposedIncludesTarget,result.n);
  assert.ok(result.proposedAdjacentOverlap<=result.originalAdjacentOverlap);
  assert.equal(result.additionalIncludesTarget,result.additionalExamples);
});
test('explicit list split, malformed fields, unrelated project and stale revision',()=>{
  const c=card(lead,'triage',fixtures.slice(0,5).map(f=>f.id));
  assert.equal(resolve(c).selected.length,5); // pinned behavior, not authority
  for(const bad of [c,{...c,body:'Profiles: '},{...c,body:'Profiles: quest-designer\nProfiles: puzzle-designer'},
    {...c,body:'Profiles: made-up'},{...c,project:'other'},{...c,revision:'a'.repeat(40)}]){
    assert.ok(examplePacket(bad,trust).blocked);
  }
});
test('a scientific model needs both independent roles on the same candidate in the example',()=>{
  const physics='physics-validation-tester';
  const facts={...trust,scienceModelChanged:true};
  const request=ids=>examplePacket(card(qa,'audit',ids),facts);
  assert.ok(request([sci]).blocked);
  assert.ok(request([physics]).blocked);
  assert.deepEqual(request([sci,physics]).selected,[sci,physics]);
  const ev=[sci,physics].map(id=>({sha,id,owner:qa,phase:'audit',reviewer:'q',outcome:'pass',evidence:[id+'-fixture']}));
  const ok=x=>coversScience(sha,x,['p']);
  assert.equal(ok(ev),true);
  assert.equal(ok(ev.slice(1)),false);
  for(const change of [{phase:'playtest'},{outcome:'fail'},{sha:'d'.repeat(40)},{reviewer:'p'},{evidence:[]},{owner:lead}])
    assert.equal(ok([{...ev[0],...change},ev[1]]),false);
});
test('e-bike model work carries downstream review requirements without adding reviewers to P1',()=>{
  const b=card('bikebrowser-engine-gameplay','build',['electrical-engineering-expert','vehicle-dynamics-engineer']);
  const packet=examplePacket(b,{...trust,scienceModelChanged:true});
  assert.deepEqual(packet.requirements,[sci,'physics-validation-tester']);
  assert.deepEqual(packet.selected,['electrical-engineering-expert','vehicle-dynamics-engineer']);
  assert.deepEqual(packet.instructions[0].writeCeiling,[]);
  assert.ok(packet.instructions[1].writeCeiling.length>0);
});
test('flat-tire playtest has only requested instructions and no repository write access',()=>{
  const ids=['exploratory-playtester','quest-continuity-tester','mobile-compatibility-tester'];
  const packet=examplePacket(card(qa,'playtest',ids),trust);
  assert.deepEqual(packet.instructions.map(p=>p.id),ids);
  assert.ok(packet.instructions.every(p=>p.mode==='repo-readonly'));
});

