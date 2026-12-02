#!/usr/bin/env node
import { readFile, writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { canonicalHash, readStamp, stamp } from './stamp.js';

const USAGE = `Usage:
  meshright-stamp hash <file.glb>
  meshright-stamp inspect <file.glb>
  meshright-stamp stamp <in.glb> <out.glb> --license-id <id> --holder <G...> --contract <C...> [--network testnet|mainnet]`;

async function main() {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
      'license-id': { type: 'string' },
      holder: { type: 'string' },
      contract: { type: 'string' },
      network: { type: 'string', default: 'testnet' },
    },
  });
  const [command, input, output] = positionals;

  if (command === 'hash' && input) {
    console.log(await canonicalHash(await readFile(input)));
    return;
  }

  if (command === 'inspect' && input) {
    const bytes = await readFile(input);
    const result = { canonicalHash: await canonicalHash(bytes), stamp: await readStamp(bytes) };
    console.log(JSON.stringify(result, null, 2));
    return;
  }

  if (command === 'stamp' && input && output) {
    const license = {
      licenseId: values['license-id'],
      holder: values.holder,
      contract: values.contract,
      network: values.network,
    };
    await writeFile(output, await stamp(await readFile(input), license));
    console.log(`stamped ${output}`);
    return;
  }

  console.error(USAGE);
  process.exitCode = 1;
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
