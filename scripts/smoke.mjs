import { ViaApiError, ViaClient, ViaError } from '../dist/index.js';

const via = new ViaClient({ clientId: 'smoke', clientSecret: 'smoke' });
if (typeof via.contracts?.create !== 'function') {
  throw new Error('contracts namespace is missing');
}
if (!(ViaApiError.prototype instanceof ViaError)) {
  throw new Error('ViaApiError must extend ViaError');
}
console.log(`ESM smoke OK (${typeof Bun === 'undefined' ? 'node' : 'bun'})`);
