const exactKeys = (object, keys) => object !== null && typeof object === 'object' && !Array.isArray(object) && Object.keys(object).length === keys.length && keys.every(key => Object.hasOwn(object,key));
export function validateOutput(raw, usedChunks) {
  let value;
  try { value = JSON.parse(raw); } catch { return {valid:false, reason:'invalid_json'}; }
  if (!exactKeys(value, ['risk','mitigation','limitations','references'])) return {valid:false, reason:'invalid_fields'};
  if (!['risk','mitigation','limitations'].every(key => typeof value[key] === 'string' && value[key].trim()) || !Array.isArray(value.references) || value.references.length === 0) return {valid:false, reason:'invalid_structure'};
  if (!value.references.every(reference => exactKeys(reference,['sourceId','revision','chunkId']) && ['sourceId','revision','chunkId'].every(key => typeof reference[key] === 'string' && reference[key].length > 0) && usedChunks.some(chunk => ['sourceId','revision','chunkId'].every(key => chunk[key] === reference[key])))) return {valid:false, reason:'invalid_or_unused_reference'};
  return {valid:true, reason:'structurally_valid', value};
}
