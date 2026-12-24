// Minimal stub: drpy2 only uses node-rsa for rules that need RSA (none of the bundled JS sites do).
export default class NodeRSA {
  constructor() { this.b = 2048; }
  setOptions() {}
  importKey() { return this; }
  importPublicKey() { return this; }
  setPublicKey() { return this; }
  encrypt() { return Buffer.from(''); }
  decrypt() { return Buffer.from(''); }
  encryptPrivateKey() { return Buffer.from(''); }
}
