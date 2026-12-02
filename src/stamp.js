import { createHash } from 'node:crypto';
import { NodeIO } from '@gltf-transform/core';

// Key under the glTF root `extras` object that holds the license stamp.
export const STAMP_KEY = 'meshright';

// Fixed generator string so the canonical form does not depend on which tool wrote the file.
const CANONICAL_GENERATOR = 'meshright-canonical';

const STELLAR_ACCOUNT = /^G[A-Z2-7]{55}$/;
const STELLAR_CONTRACT = /^C[A-Z2-7]{55}$/;

const io = new NodeIO();

/**
 * Checks the shape of a license stamp. Addresses are checked for format only, not checksum.
 * @param {{ licenseId: string, holder: string, contract: string, network: string }} license
 */
export function validateLicense(license) {
  if (typeof license?.licenseId !== 'string' || license.licenseId.length === 0) {
    throw new Error('licenseId must be a non-empty string');
  }
  if (!STELLAR_ACCOUNT.test(license.holder ?? '')) {
    throw new Error('holder must be a Stellar account address (G...)');
  }
  if (!STELLAR_CONTRACT.test(license.contract ?? '')) {
    throw new Error('contract must be a Stellar contract address (C...)');
  }
  if (!['testnet', 'mainnet'].includes(license.network)) {
    throw new Error('network must be "testnet" or "mainnet"');
  }
}

/**
 * Writes the license into the root extras and returns the new GLB bytes.
 * An existing stamp is replaced; any other extras are kept.
 * @param {Uint8Array} bytes
 * @param {{ licenseId: string, holder: string, contract: string, network: string }} license
 * @returns {Promise<Uint8Array>}
 */
export async function stamp(bytes, license) {
  validateLicense(license);
  const doc = await io.readBinary(bytes);
  const root = doc.getRoot();
  const { licenseId, holder, contract, network } = license;
  root.setExtras({ ...root.getExtras(), [STAMP_KEY]: { licenseId, holder, contract, network } });
  return io.writeBinary(doc);
}

/**
 * Returns the license stamp of a GLB file, or null if it has none.
 * @param {Uint8Array} bytes
 */
export async function readStamp(bytes) {
  const doc = await io.readBinary(bytes);
  return doc.getRoot().getExtras()[STAMP_KEY] ?? null;
}

/**
 * SHA-256 of the file after removing the stamp and normalising the generator string.
 * A stamped copy and its original produce the same hash; any change to geometry,
 * materials or textures produces a different one.
 * @param {Uint8Array} bytes
 * @returns {Promise<string>} hex digest
 */
export async function canonicalHash(bytes) {
  const doc = await io.readBinary(bytes);
  const root = doc.getRoot();
  const extras = { ...root.getExtras() };
  delete extras[STAMP_KEY];
  root.setExtras(extras);
  root.getAsset().generator = CANONICAL_GENERATOR;
  const canonical = await io.writeBinary(doc);
  return createHash('sha256').update(canonical).digest('hex');
}
