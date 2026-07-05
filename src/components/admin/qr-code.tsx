'use client'

import { useEffect, useRef } from 'react'

/**
 * QR Code Generator - سبک و بدون dependency خارجی
 * پیاده‌سازی الگوریتم QR Code (ISO/IEC 18004) نسخه فشرده
 * پشتیبانی ازUTF-8 byte mode، ECC level M، نسخه‌های ۱ تا ۱۰
 */

type Module = 0 | 1

// Galois field tables for Reed-Solomon (GF(256))
const GF_EXP = new Uint8Array(512)
const GF_LOG = new Uint8Array(256)
;(() => {
  let x = 1
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x
    GF_LOG[x] = i
    x <<= 1
    if (x & 0x100) x ^= 0x11d
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255]
})()

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0
  return GF_EXP[GF_LOG[a] + GF_LOG[b]]
}

function rsGeneratorPoly(degree: number): number[] {
  let poly = [1]
  for (let i = 0; i < degree; i++) {
    const newPoly = new Array(poly.length + 1).fill(0)
    for (let j = 0; j < poly.length; j++) {
      newPoly[j] ^= poly[j]
      newPoly[j + 1] ^= gfMul(poly[j], GF_EXP[i])
    }
    poly = newPoly
  }
  return poly
}

function rsEncode(data: number[], eccCount: number): number[] {
  const gen = rsGeneratorPoly(eccCount)
  const buf = [...data, ...new Array(eccCount).fill(0)]
  for (let i = 0; i < data.length; i++) {
    const coef = buf[i]
    if (coef === 0) continue
    for (let j = 0; j < gen.length; j++) {
      buf[i + j] ^= gfMul(gen[j], coef)
    }
  }
  return buf.slice(data.length)
}

// Configuration per (version, eccLevel): [totalDataCodewords, ecCodewordsPerBlock, blocksGroup1, dataPerBlockGroup1, blocksGroup2, dataPerBlockGroup2]
// We only use a subset for small payloads (versions 1-10, ecc level M)
const ECC_M_TABLE: Record<number, [number, number, number, number, number, number]> = {
  1: [16, 10, 1, 16, 0, 0],
  2: [28, 16, 1, 28, 0, 0],
  3: [44, 26, 1, 44, 0, 0],
  4: [64, 18, 2, 32, 0, 0],
  5: [86, 24, 2, 43, 0, 0],
  6: [108, 16, 4, 27, 0, 0],
  7: [124, 18, 4, 31, 0, 0],
  8: [154, 22, 2, 38, 2, 39],
  9: [182, 22, 3, 36, 2, 37],
  10: [216, 26, 4, 43, 1, 44],
}

const ALIGNMENT_PATTERN_POSITIONS: Record<number, number[]> = {
  1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30],
  6: [6, 34], 7: [6, 22, 38], 8: [6, 24, 42], 9: [6, 26, 46], 10: [6, 28, 50],
}

function selectVersion(byteLen: number): number {
  // ECC M, byte mode: capacity per version (approximate, with 4-bit mode + 8/16-bit length)
  // version 1: 14, 2: 26, 3: 42, 4: 62, 5: 84, 6: 106, 7: 122, 8: 152, 9: 180, 10: 213
  const capacities = [0, 14, 26, 42, 62, 84, 106, 122, 152, 180, 213]
  for (let v = 1; v <= 10; v++) {
    if (capacities[v] >= byteLen) return v
  }
  return 10 // cap at 10 for this minimal impl
}

function buildMatrix(version: number, finalBytes: number[]): Module[][] {
  const size = 17 + version * 4
  const m: Module[][] = Array.from({ length: size }, () => new Array(size).fill(0))
  const reserved: boolean[][] = Array.from({ length: size }, () => new Array(size).fill(false))

  // Finder + separator
  const placeFinder = (r: number, c: number) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const rr = r + dr, cc = c + dc
        if (rr < 0 || cc < 0 || rr >= size || cc >= size) continue
        reserved[rr][cc] = true
        const inner = (dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6)
        if (!inner) continue
        const isBorder = (dr === 0 || dr === 6 || dc === 0 || dc === 6)
        const isCenter = (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4)
        m[rr][cc] = (isBorder || isCenter) ? 1 : 0
      }
    }
  }
  placeFinder(0, 0)
  placeFinder(0, size - 7)
  placeFinder(size - 7, 0)

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    m[6][i] = (i % 2 === 0) ? 1 : 0
    m[i][6] = (i % 2 === 0) ? 1 : 0
    reserved[6][i] = true
    reserved[i][6] = true
  }

  // Alignment patterns
  const positions = ALIGNMENT_PATTERN_POSITIONS[version] || []
  for (const r of positions) {
    for (const c of positions) {
      // skip if overlapping finder
      if ((r === 6 && c === 6) || (r === 6 && c === size - 7) || (r === size - 7 && c === 6)) continue
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          reserved[r + dr][c + dc] = true
          const dist = Math.max(Math.abs(dr), Math.abs(dc))
          m[r + dr][c + dc] = (dist === 1) ? 0 : 1
        }
      }
    }
  }

  // Reserve format info areas
  for (let i = 0; i < 9; i++) {
    if (i !== 6) {
      reserved[8][i] = true
      reserved[i][8] = true
    }
  }
  for (let i = 0; i < 8; i++) {
    reserved[8][size - 1 - i] = true
    reserved[size - 1 - i][8] = true
  }
  reserved[size - 8][8] = true // dark module

  // Place data bits in zigzag
  let bitIdx = 0
  const totalBits = finalBytes.length * 8
  let dirUp = true
  let col = size - 1
  while (col > 0) {
    if (col === 6) col-- // skip timing column
    for (let i = 0; i < size; i++) {
      const r = dirUp ? size - 1 - i : i
      for (let dc = 0; dc < 2; dc++) {
        const c = col - dc
        if (c < 0 || reserved[r][c]) continue
        if (bitIdx < totalBits) {
          const byteIdx = bitIdx >> 3
          const bitInByte = 7 - (bitIdx & 7)
          m[r][c] = ((finalBytes[byteIdx] >> bitInByte) & 1) as Module
          bitIdx++
        }
      }
    }
    col -= 2
    dirUp = !dirUp
  }

  // Apply mask (mask pattern 0 = (r+c) % 2 == 0)
  const mask = (r: number, c: number) => (r + c) % 2 === 0
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (reserved[r][c]) continue
      if (mask(r, c)) m[r][c] = (m[r][c] ^ 1) as Module
    }
  }

  // Format info (ECC level M = 00, mask 0 = 000) -> bits 00000
  // 15-bit BCH with generator 0x537, XOR with 0x5412
  const fmtBits = 0b00000
  let fmt = fmtBits
  for (let i = 0; i < 10; i++) {
    if ((fmt & (1 << (14 - i)))) fmt ^= 0b10100110111 << (4 - i)
  }
  fmt = (fmtBits << 10) | (fmt & 0x3ff)
  fmt ^= 0b101010000010010

  // Place format bits
  for (let i = 0; i < 15; i++) {
    const bit = ((fmt >> i) & 1) as Module
    // Around top-left
    if (i < 6) m[8][i] = bit
    else if (i < 8) m[8][i + 1] = bit
    else if (i === 8) m[7][8] = bit
    else m[14 - i][8] = bit
    // Around top-right & bottom-left
    if (i < 8) m[size - 1 - i][8] = bit
    else m[8][size - 15 + i] = bit
  }
  m[size - 8][8] = 1 as Module // dark module

  return m
}

function encodeQR(text: string): Module[][] | null {
  const bytes = new TextEncoder().encode(text)
  if (bytes.length > 213) return null
  const version = selectVersion(bytes.length)
  const [totalData, ecPerBlock, g1Blocks, g1Data, g2Blocks, g2Data] = ECC_M_TABLE[version]

  // Bit stream: mode (4 bits) + length (8 or 16 bits) + data + terminator + pad
  const bits: number[] = []
  const pushBits = (val: number, count: number) => {
    for (let i = count - 1; i >= 0; i--) bits.push((val >> i) & 1)
  }
  pushBits(0b0100, 4) // byte mode
  if (version <= 9) pushBits(bytes.length, 8)
  else pushBits(bytes.length, 16)
  for (const b of bytes) pushBits(b, 8)
  // terminator (up to 4 zero bits)
  const totalDataBits = totalData * 8
  for (let i = 0; i < 4 && bits.length < totalDataBits; i++) bits.push(0)
  // pad to byte boundary
  while (bits.length % 8 !== 0) bits.push(0)
  // pad bytes
  const padBytes = [0xEC, 0x11]
  let padIdx = 0
  while (bits.length < totalDataBits) {
    pushBits(padBytes[padIdx % 2], 8)
    padIdx++
  }
  // Convert to bytes
  const dataBytes: number[] = []
  for (let i = 0; i < bits.length; i += 8) {
    let v = 0
    for (let j = 0; j < 8; j++) v = (v << 1) | bits[i + j]
    dataBytes.push(v)
  }

  // Split into blocks
  const blocks: number[][] = []
  let pos = 0
  for (let i = 0; i < g1Blocks; i++) {
    blocks.push(dataBytes.slice(pos, pos + g1Data))
    pos += g1Data
  }
  for (let i = 0; i < g2Blocks; i++) {
    blocks.push(dataBytes.slice(pos, pos + g2Data))
    pos += g2Data
  }
  // ECC per block
  const eccBlocks = blocks.map(b => rsEncode(b, ecPerBlock))

  // Interleave
  const final: number[] = []
  const maxData = Math.max(g1Data, g2Data)
  for (let i = 0; i < maxData; i++) {
    for (const b of blocks) if (i < b.length) final.push(b[i])
  }
  for (let i = 0; i < ecPerBlock; i++) {
    for (const b of eccBlocks) final.push(b[i])
  }

  return buildMatrix(version, final)
}

interface QRCodeProps {
  value: string
  size?: number
  className?: string
}

export function QRCode({ value, size = 192, className }: QRCodeProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const matrix = encodeQR(value)
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    canvas.width = size
    canvas.height = size
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, size, size)
    if (!matrix) {
      ctx.fillStyle = '#ef4444'
      ctx.font = '12px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('Too long for QR', size / 2, size / 2)
      return
    }
    const n = matrix.length
    const margin = 2
    const cell = (size - margin * 2) / n
    ctx.fillStyle = '#000000'
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (matrix[r][c]) {
          ctx.fillRect(margin + c * cell, margin + r * cell, cell + 0.5, cell + 0.5)
        }
      }
    }
  }, [value, size])

  return (
    <canvas
      ref={canvasRef}
      style={{ width: size, height: size }}
      className={className}
      aria-label="QR Code"
    />
  )
}
