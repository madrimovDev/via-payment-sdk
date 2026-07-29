const { ViaApiError, ViaClient, ViaError } = require('../dist/index.cjs');

const via = new ViaClient({ clientId: 'smoke', clientSecret: 'smoke' });
if (typeof via.contracts?.create !== 'function') {
  throw new Error('contracts namespace is missing');
}
if (!(ViaApiError.prototype instanceof ViaError)) {
  throw new Error('ViaApiError must extend ViaError');
}
console.log('CJS smoke OK (node)');
