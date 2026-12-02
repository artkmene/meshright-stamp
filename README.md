# meshright-stamp

Stamp a license record into a GLB file, and compute a content hash that ignores the stamp.

This is the file-handling core of Meshright, an on-chain licensing layer for 3D design assets on Stellar. When a buyer downloads a licensed model, their copy carries the license ID, their Stellar address and the licensing contract. Any copy can later be traced back to the license it came from, and to the original model it was made from.

## How it works

- **Stamp**: the license is written into the glTF root `extras` under the `meshright` key. Geometry, materials and textures are untouched.
- **Canonical hash**: the file is read, the stamp is removed, the generator string is fixed, and the result is written back and hashed with SHA-256. An original file and every stamped copy of it share one canonical hash; any change to the model's content produces a different one.

The canonical hash is what gets registered on-chain, so a stamped copy can be matched to its registration even after the stamp is stripped. A copy that has been re-exported or edited will not match.

## Usage

```bash
npm install
node src/cli.js hash model.glb
node src/cli.js stamp model.glb licensed.glb --license-id lic-1 --holder G... --contract C... --network testnet
node src/cli.js inspect licensed.glb
```

`inspect` prints the canonical hash and the stamp, if any.

## Tests

```bash
npm test
```

## Status

Prototype. Address checks are format-only; on-chain lookup of the license comes with the Meshright contract.
