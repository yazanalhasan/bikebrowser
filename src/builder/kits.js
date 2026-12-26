/**
 * Upgrade-kit validation. Every part and required adapter is run through
 * checkBuild against the selected base bike. Missing or draft data never
 * counts as Verified Compatible.
 */

import { checkBuild } from './engine.js';

const WORKSHOP_NOTES = new Set([
  'chain-length-on-bike',
  'tire-clearance-not-checked',
  'brake-cutoff-on-bike',
  'ebike-class-not-checked',
]);

function partsIndex(partsById) {
  if (partsById instanceof Map) return partsById;
  if (Array.isArray(partsById)) return new Map(partsById.map((part) => [part.id, part]));
  if (partsById && typeof partsById === 'object') {
    if (Array.isArray(partsById.parts)) return new Map(partsById.parts.map((part) => [part.id, part]));
    return new Map(Object.entries(partsById));
  }
  return new Map();
}

function ruleList(rules) {
  if (Array.isArray(rules)) return rules;
  return rules?.rules || [];
}

function catalogFrom(partsById) {
  return { parts: [...partsIndex(partsById).values()] };
}

function draftReason(part) {
  if (!part) return null;
  if (part.reviewStatus === 'draft' || part.reviewStatus == null || part.reviewStatus === '') {
    return `${part.id} is still draft and needs a grown-up to confirm the numbers.`;
  }
  if (part.confidenceTier === 'draft') {
    return `${part.id} is marked draft.`;
  }
  return null;
}

/**
 * @param {object} kit
 * @param {object} baseBike
 * @param {Map|object[]|object} partsById
 * @param {object[]|{rules: object[]}} rules
 */
export function validateUpgradeKit(kit, baseBike, partsById, rules) {
  const reasons = [];
  const blockers = [];
  const byId = partsIndex(partsById);

  if (!kit || typeof kit !== 'object') {
    return {
      status: 'needs_verification',
      label: 'Needs Verification',
      reasons: ['No upgrade kit was selected.'],
      blockers: [],
      findings: [],
      build: null,
    };
  }
  if (!baseBike || typeof baseBike !== 'object') {
    return {
      status: 'needs_verification',
      label: 'Needs Verification',
      reasons: ['Pick a base bike before this kit can be checked.'],
      blockers: [],
      findings: [],
      build: null,
    };
  }

  const allowed = Array.isArray(kit.baseBikeIds) ? kit.baseBikeIds : [];
  if (allowed.length > 0 && !allowed.includes(baseBike.id)) {
    blockers.push(`${kit.name || kit.id} is not listed for ${baseBike.name || baseBike.id}.`);
  }

  const partIds = [...(kit.parts || []), ...(kit.requiredAdapters || [])];
  if (partIds.length === 0) {
    reasons.push('This kit lists no parts, so it cannot pass.');
  }

  for (const id of partIds) {
    const part = byId.get(id);
    if (!part) {
      reasons.push(`Part id "${id}" is not in the catalog. An unknown part does not pass.`);
      continue;
    }
    const draft = draftReason(part);
    if (draft) reasons.push(draft);
  }

  if (kit.confidenceTier === 'draft' || kit.confidenceTier == null) {
    reasons.push(`${kit.name || kit.id} is still a draft kit.`);
  }

  const slots = { ...(baseBike.slots || {}), ...(kit.slots || {}) };
  for (const adapterId of kit.requiredAdapters || []) {
    const adapter = byId.get(adapterId);
    if (!adapter) continue;
    const slot = adapter.kitSlot || adapter.category;
    if (slot && !slots[slot]) slots[slot] = adapterId;
  }

  const build = {
    ...baseBike,
    name: `${baseBike.name || 'Bike'} + ${kit.name || kit.id}`,
    bikeType: baseBike.bikeType,
    slots,
  };
  const result = checkBuild(build, catalogFrom(byId), ruleList(rules));

  for (const finding of result.findings) {
    if (finding.severity === 'incompatible') {
      blockers.push(finding.messageAdult || finding.messageKid || finding.ruleId);
    } else if (finding.severity === 'cannot_verify' && !WORKSHOP_NOTES.has(finding.ruleId)) {
      reasons.push(finding.messageAdult || finding.messageKid || finding.ruleId);
    } else if (finding.severity === 'warning') {
      reasons.push(finding.messageAdult || finding.messageKid || finding.ruleId);
    }
  }

  const unique = (list) => [...new Set(list.filter(Boolean))];
  const cleanBlockers = unique(blockers);
  const cleanReasons = unique(reasons);

  if (cleanBlockers.length > 0) {
    return {
      status: 'incompatible',
      label: 'Incompatible',
      reasons: cleanReasons,
      blockers: cleanBlockers,
      findings: result.findings,
      build,
      result,
    };
  }
  if (cleanReasons.length > 0) {
    return {
      status: 'needs_verification',
      label: 'Needs Verification',
      reasons: cleanReasons,
      blockers: [],
      findings: result.findings,
      build,
      result,
    };
  }
  return {
    status: 'verified_compatible',
    label: 'Verified Compatible',
    reasons: [],
    blockers: [],
    findings: result.findings,
    build,
    result,
  };
}

export default { validateUpgradeKit };
