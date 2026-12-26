// Build only. Uses the meshoptimizer 1.1.1 simplifier shipped with this project.
// Each rigid part stays in its own bind space. The result references a subset
// of the original 12-byte vertex records, never interpolated colors or normals.
const mesh = require('./性能/meshopt-simplifier.cjs')

function reducePart(name, part) {
  const [pivot,, vertices, faces] = part
  const packed = Buffer.from(vertices, 'base64')
  const raw = Buffer.from(faces, 'base64')
  const count = packed.length / 12
  if (!count || !raw.length) return

  const indices = new Uint32Array(raw.buffer, raw.byteOffset, raw.length / 4)
  const coords = new Float32Array(count * 3)
  const attrs = new Float32Array(count * 6)
  const locked = new Uint8Array(count)
  const limits = Array(6).fill(-Infinity), extrema = []
  const colors = new Set()
  let farthest = 0, maxDistance = -1

  for (let i = 0; i < count; i++) {
    const base = i * 12
    let distance = 0
    for (let j = 0; j < 3; j++) {
      const p = packed.readInt16LE(base + 2 * j) / 1800
      coords[3 * i + j] = p
      attrs[6 * i + j] = packed.readInt8(base + 6 + j) / 127
      attrs[6 * i + j + 3] = packed[base + 9 + j] / 255
      if (p > limits[j]) { limits[j] = p; extrema[j] = i }
      if (-p > limits[j + 3]) { limits[j + 3] = -p; extrema[j + 3] = i }
      distance += (p - pivot[j]) ** 2
    }
    colors.add(packed.readUIntLE(base + 9, 3))
    if (distance > maxDistance) { maxDistance = distance; farthest = i }
  }

  // Protect extrema and the farthest point used by the blade trail. Keep open
  // edges fixed and use a stricter tolerance for the face, fingers and swords.
  for (const i of extrema) locked[i] = 1
  locked[farthest] = 1
  const tolerance = /颈部|旋翼刀|指/.test(name) ? .0035 : .006
  const [reduced] = mesh.simplifyWithAttributes(
    indices, coords, 3, attrs, 6, [.025, .025, .025, 1, 1, 1],
    locked, 0, tolerance, ['ErrorAbsolute', 'LockBorder']
  )

  // Blender's rounded shells contain collapsed triangles after quantization.
  // Test in exact integer coordinates so even the thinnest visible edge stays.
  let n = 0
  for (let t = 0; t < reduced.length; t += 3) {
    const a = reduced[t] * 12, b = reduced[t + 1] * 12, c = reduced[t + 2] * 12
    const x = packed.readInt16LE(a), y = packed.readInt16LE(a+2), z = packed.readInt16LE(a+4)
    const bx = packed.readInt16LE(b)-x, by = packed.readInt16LE(b+2)-y, bz = packed.readInt16LE(b+4)-z
    const cx = packed.readInt16LE(c)-x, cy = packed.readInt16LE(c+2)-y, cz = packed.readInt16LE(c+4)-z
    if (by*cz === bz*cy && bz*cx === bx*cz && bx*cy === by*cx) continue
    reduced[n++] = reduced[t]
    reduced[n++] = reduced[t+1]
    reduced[n++] = reduced[t+2]
  }
  if (!n || n >= indices.length) return

  const kept = reduced.subarray(0, n)
  const [remap, unique] = mesh.compactMesh(kept)
  const result = Buffer.alloc(unique * 12)
  const retained = new Set()
  for (let i = 0; i < remap.length; i++) {
    if (remap[i] >= unique) continue
    const base = i * 12
    result.set(packed.subarray(base, base + 12), remap[i] * 12)
    retained.add(packed.readUIntLE(base + 9, 3))
  }
  // If a future export has an unsupported seam, retain the source part.
  if (retained.size !== colors.size || !(remap[farthest] < unique)) return
  part[2] = result.toString('base64')
  part[3] = Buffer.from(kept.buffer, kept.byteOffset, kept.byteLength).toString('base64')
}

module.exports = hero => {
  for (const [name, part] of Object.entries(hero[1])) reducePart(name, part)
}
