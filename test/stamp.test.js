import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Document, NodeIO } from '@gltf-transform/core';
import { canonicalHash, readStamp, stamp } from '../src/stamp.js';

const LICENSE = {
  licenseId: 'lic-1',
  holder: 'GAAZI4TCR3TY5OJHCTJC2A4QSY6CJWJH5IAJTGKIN2ER7LBNVKOCCWN7',
  contract: 'CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC',
  network: 'testnet',
};

async function triangleGlb(z = 0) {
  const doc = new Document();
  const buffer = doc.createBuffer();
  const position = doc
    .createAccessor()
    .setType('VEC3')
    .setArray(new Float32Array([0, 0, z, 1, 0, z, 0, 1, z]))
    .setBuffer(buffer);
  const mesh = doc.createMesh('triangle').addPrimitive(doc.createPrimitive().setAttribute('POSITION', position));
  doc.createScene('scene').addChild(doc.createNode('triangle').setMesh(mesh));
  return new NodeIO().writeBinary(doc);
}

test('stamp writes a license that readStamp returns', async () => {
  const stamped = await stamp(await triangleGlb(), LICENSE);
  assert.deepEqual(await readStamp(stamped), LICENSE);
});

test('unstamped file has no stamp', async () => {
  assert.equal(await readStamp(await triangleGlb()), null);
});

test('stamped copy has the same canonical hash as the original', async () => {
  const original = await triangleGlb();
  const stamped = await stamp(original, LICENSE);
  assert.equal(await canonicalHash(stamped), await canonicalHash(original));
});

test('copies stamped for different licenses share one canonical hash', async () => {
  const original = await triangleGlb();
  const first = await stamp(original, LICENSE);
  const second = await stamp(original, { ...LICENSE, licenseId: 'lic-2' });
  assert.equal(await canonicalHash(first), await canonicalHash(second));
});

test('restamping replaces the previous stamp', async () => {
  const first = await stamp(await triangleGlb(), LICENSE);
  const second = await stamp(first, { ...LICENSE, licenseId: 'lic-2' });
  assert.equal((await readStamp(second)).licenseId, 'lic-2');
});

test('changed geometry changes the canonical hash', async () => {
  assert.notEqual(await canonicalHash(await triangleGlb(0)), await canonicalHash(await triangleGlb(1)));
});

test('canonical hash is stable across calls', async () => {
  const bytes = await triangleGlb();
  assert.equal(await canonicalHash(bytes), await canonicalHash(bytes));
});

test('invalid holder address is rejected', async () => {
  await assert.rejects(stamp(await triangleGlb(), { ...LICENSE, holder: 'not-an-address' }), /holder/);
});
