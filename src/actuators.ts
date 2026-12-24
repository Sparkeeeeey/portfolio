/** Everything the Actuators page shows. The 3D parts come from Onshape (public/models/*.bin, gzipped JSON). */
export type ActuatorId = 'planetary' | 'cycloidal' | 'capstan'

/** How a part moves: still, with the motor, with the output, or a gear in between. Also sets its color. */
export type Role = 'fixed' | 'motor' | 'input' | 'gear' | 'output' | 'bearing' | 'hardware' | 'rope'

export const roles: { id: Role; label: string; color: string }[] = [
  { id: 'fixed', label: 'Stays still', color: '#d4d2ca' },
  { id: 'motor', label: 'Motor', color: '#34363a' },
  { id: 'input', label: 'Turns with the motor', color: '#f0692b' },
  { id: 'gear', label: 'Reduction stage', color: '#e9b63a' },
  { id: 'output', label: 'Output', color: '#2d63e8' },
  { id: 'bearing', label: 'Bearings', color: '#8d98a5' },
  { id: 'rope', label: 'Dyneema rope', color: '#ffffff' },
]

/** One group of parts that moves together in the exploded view, listed from the motor end to the output end. */
export type Slot = { match: string; label?: string; gap?: number; x?: [number, number]; ghost?: boolean; up?: boolean }

export type Actuator = {
  id: ActuatorId
  name: string
  ratio: number
  how: string
  slots: Slot[]
  specs: [string, string][]
  strength: string
  tradeoff: string
}

const motorEnd: Slot[] = [
  { match: 'M3x16 flat head screw \\(mounting|motor mount' },
  { match: '^Backplate', label: 'Base plate' },
  { match: '5010 motor base', label: 'Motor stator' },
  { match: '5010 motor rotor', label: 'Motor rotor', gap: 12 },
  { match: '^Rotor adapter', label: 'Rotor adapter' },
  { match: 'insert \\(adapter|screw \\(rotor adapter' },
]

export const actuators: Actuator[] = [
  {
    id: 'planetary',
    name: 'Planetary',
    ratio: 9,
    how: 'The motor turns a small sun gear. Three planet gears roll between it and a fixed ring gear, and the frame that carries them turns the output 9 times slower.',
    slots: [
      ...motorEnd,
      { match: '^Sun gear', label: 'Sun gear, 10T' },
      { match: 'screw \\(sun gear', gap: -22 },
      { match: 'insert \\(housing', x: [0, 20], gap: 24 },
      { match: '^Housing', label: 'Housing and ring gear, 80T', ghost: true, gap: 3 },
      { match: '^6805', x: [0, 50], label: '6805 bearing' },
      { match: '^Rear carrier', label: 'Rear carrier' },
      { match: 'insert \\(carrier', x: [0, 60] },
      { match: 'end spacer', x: [0, 55] },
      { match: '^623ZZ', x: [0, 57], label: '623ZZ bearings' },
      { match: '^Planet gear', label: 'Planet gears, 35T' },
      { match: 'middle spacer' },
      { match: '^623ZZ', x: [57, 70] },
      { match: 'end spacer', x: [60, 70] },
      { match: '^Front carrier', label: 'Output carrier', gap: 10 },
      { match: 'planet shaft|insert \\(carrier' },
      { match: '^6805', label: '6805 bearing' },
      { match: 'insert \\(housing', gap: -7 },
      { match: '^Front cover', label: 'Front cover', ghost: true, gap: 10 },
      { match: 'screw \\(front cover' },
    ],
    specs: [
      ['Reduction', '9:1'],
      ['Calculated peak torque', '2.4 N·m at 10 A'],
      ['Size', '81 mm diameter × 81 mm long'],
      ['Gears', '10T sun, three 35T planets, 80T ring'],
      ['Gear play allowance', '0.4 mm'],
      ['Output bearings', 'Two 6805-2RS'],
      ['Planet bearings', 'Six 623ZZ'],
      ['Travel', 'Unlimited'],
      ['Printed parts', '19, PETG'],
      ['Status', 'Parts ordered, test gears next'],
    ],
    strength: 'Simple parts that are easy to print, check and replace',
    tradeoff: 'Gear teeth need some play, so the output has a little slop',
  },
  {
    id: 'cycloidal',
    name: 'Cycloidal',
    ratio: 15,
    how: 'An off-center cam pushes two lobed discs around inside a housing with one extra lobe. Each motor turn moves the discs back by one lobe, and rollers pass that slow rotation to the output.',
    slots: [
      ...motorEnd,
      { match: '^Input shaft', label: 'Input shaft' },
      { match: 'screw \\(input shaft\\)$', x: [0, 40], gap: -22 },
      { match: 'insert \\(housing', x: [0, 20], gap: 24 },
      { match: '^Cycloid housing', label: 'Housing, 16 lobes', ghost: true, gap: 3 },
      { match: '^6805', x: [0, 50], label: '6805 bearing' },
      { match: '^Rear carrier', label: 'Rear carrier' },
      { match: 'insert \\(carrier', x: [0, 60] },
      { match: 'spacer 1.5', x: [0, 57] },
      { match: '^Cycloid disc', x: [0, 58], label: 'Cycloid disc 1' },
      { match: '^623ZZ|^6803', x: [0, 58], label: 'Rollers' },
      { match: 'spacer 3 mm|^Eccentric', label: 'Cams' },
      { match: '^623ZZ|^6803', x: [58, 64] },
      { match: '^Cycloid disc', label: 'Cycloid disc 2' },
      { match: 'spacer 1.5|^Shaft washer|insert \\(input' },
      { match: '^623ZZ' },
      { match: '^Front carrier', label: 'Output carrier', gap: 10 },
      { match: 'roller pin|insert \\(carrier|Thin washer' },
      { match: 'socket head screw \\(input' },
      { match: '^6805', label: '6805 bearing' },
      { match: 'insert \\(housing', gap: -7 },
      { match: '^Front cover', label: 'Front cover', ghost: true, gap: 10 },
      { match: 'screw \\(front cover' },
    ],
    specs: [
      ['Reduction', '15:1'],
      ['Calculated peak torque', '4.0 N·m at 10 A'],
      ['Size', '81 mm diameter × 81 mm long'],
      ['Discs', 'Two, 15 lobes each, set 180° apart'],
      ['Eccentricity', '1.1 mm'],
      ['Output bearings', 'Two 6805-2RS'],
      ['Cam and roller bearings', 'Two 6803-2RS, nine 623ZZ'],
      ['Travel', 'Unlimited'],
      ['Printed parts', '24, PETG'],
      ['Status', 'CAD done, strength not checked yet'],
    ],
    strength: 'Highest reduction in the same size, with load shared across many lobes',
    tradeoff: 'Most parts, and the discs only run well if the print is accurate',
  },
  {
    id: 'capstan',
    name: 'Capstan',
    ratio: 8,
    how: 'A 1 mm Dyneema rope wraps five times around a grooved shaft on the motor, then around a drum 8 times larger. When the shaft turns, the rope pulls the drum. There are no gear teeth.',
    slots: [
      ...motorEnd,
      { match: 'screw \\(frame|insert \\(housing', gap: 6 },
      { match: '^Capstan rear frame', label: 'Rear frame', gap: 10 },
      { match: '^6805', x: [0, 40] },
      { match: '^Capstan shaft|^Output drum|insert \\(drum|tension|^Dyneema', label: 'Drum, shaft and rope', gap: 16, up: true },
      { match: 'screw \\(capstan shaft\\)$', x: [0, 40], gap: -30 },
      { match: 'insert \\(capstan', gap: 34 },
      { match: '^Shaft washer', gap: 4 },
      { match: '^623ZZ', label: '623ZZ bearing', up: false },
      { match: '^6805', label: '6805 bearing', up: true },
      { match: 'insert \\(front', gap: 8 },
      { match: '^Capstan front plate', label: 'Front plate', up: false, ghost: true, gap: 6 },
      { match: '^Thin washer' },
      { match: 'socket head screw' },
    ],
    specs: [
      ['Reduction', '8:1'],
      ['Calculated peak torque', '2.1 N·m at 10 A'],
      ['Size', '117 × 153 × 72 mm'],
      ['Rope', '1 mm SK78 Dyneema, 5 wraps'],
      ['Rope tension', 'About 35 N, set with a screw'],
      ['Drum and shaft', '104 mm and 13 mm effective diameter'],
      ['Output bearings', 'Two 6805-2RS'],
      ['Travel', '270°'],
      ['Printed parts', '9, PETG'],
      ['Status', 'CAD done, strength not checked yet'],
    ],
    strength: 'No teeth, so almost no slop, and easy to push by hand',
    tradeoff: 'Travel is limited and the rope needs tension checks',
  },
]

/** What moves how, by part name. First match wins. */
export function roleOf(name: string, x: number): Role {
  if (/^Dyneema/.test(name)) return 'rope'
  if (/5010 motor/.test(name)) return 'motor'
  if (/bearing/.test(name)) return 'bearing'
  if (/screw|insert/.test(name)) return 'hardware'
  if (/^Planet gear|^Cycloid disc/.test(name)) return 'gear'
  if (/^Rotor adapter|^Sun gear|^Input shaft|^Eccentric|^Capstan shaft/.test(name)) return 'input'
  if (/^Shaft washer|^Thin washer/.test(name)) return x > 0 ? 'input' : 'fixed'
  if (/carrier|^Output drum|spacer|tension block/i.test(name)) return 'output'
  return 'fixed'
}

/** Shared by all three. Seller-listed values are marked. */
export const motorSpecs: [string, string][] = [
  ['Motor', '5010 outrunner, 360 KV'],
  ['Motor size', '50 mm diameter, 26 mm tall (seller listing)'],
  ['Winding resistance', '67 mΩ (seller listing)'],
  ['Torque constant', '0.0265 N·m per amp, from the KV rating'],
  ['Controller', 'XDrive Mini, based on ODrive 3.6'],
  ['Position sensor', 'AS5047P magnetic encoder on the controller board'],
  ['Peak current limit', '10 A, under a minute'],
  ['Continuous current', 'About 3 A, limited by heat'],
]

/** Ideal numbers: torque constant x current x ratio, with no friction taken off. */
export const performance: { label: string; values: [string, string, string] }[] = [
  { label: 'Reduction', values: ['9:1', '15:1', '8:1'] },
  { label: 'Peak torque at 10 A', values: ['2.4 N·m', '4.0 N·m', '2.1 N·m'] },
  { label: 'Continuous torque at 3 A', values: ['0.7 N·m', '1.2 N·m', '0.6 N·m'] },
  { label: 'Peak load on a 200 mm arm', values: ['1.2 kg', '2.0 kg', '1.1 kg'] },
  { label: 'No-load output speed at 12 V', values: ['480 rpm', '288 rpm', '540 rpm'] },
  { label: 'Range of motion', values: ['Unlimited', 'Unlimited', '270°'] },
  { label: 'Printed parts', values: ['19', '24', '9'] },
  { label: 'Bearings', values: ['8', '13', '3'] },
  { label: 'Added cost for this gearbox', values: ['Included', 'About $12', 'About $5'] },
]

export const costs: [string, string][] = [
  ['5010 motor', '$20.91'],
  ['XDrive Mini controller', '$40.37'],
  ['Bearings', '$11.46'],
  ['Screws and heat-set inserts', '$13.77'],
  ['Shipping', '$3.47'],
  ['Sales tax', '$7.98'],
  ['PETG filament (estimate)', '$20.00'],
  ['Wood screws (estimate)', '$6.00'],
]
export const costTotal = '$123.96'

export const checks: { what: string; result: string }[] = [
  { what: 'Fit', result: 'No parts overlap in any of the three CAD models.' },
  { what: 'Gear teeth (planetary)', result: '26 MPa of tooth stress at 10 A, against about 45 MPa for PETG. At 20 A it fails, which sets the 10 A limit.' },
  { what: 'Gear play (planetary)', result: 'The first version would have jammed on a 0.04 mm print error, so the play was raised to 0.4 mm.' },
  { what: 'Rope grip (capstan)', result: 'Dyneema is slippery, so it needs five wraps and at least 27 N of tension to hold at 10 A. The target is 35 N.' },
  { what: 'Rope strength (capstan)', result: 'About 53 N peak in a rope that holds about 680 N at a knot.' },
  { what: 'Motion', result: 'Ratios confirmed in CAD: 9:1, 15:1 and 8:1.' },
]

export const tests: { what: string; expect: string }[] = [
  { what: 'Output torque', expect: 'Lever arm and scale at 3, 6 and 10 A. Friction should bring it in under the calculated values above.' },
  { what: 'Slop at the output', expect: 'Dial indicator on a 200 mm arm. The capstan should have the least and the planetary the most.' },
  { what: 'Ease of back-driving', expect: 'Force needed to push the output by hand. The capstan should be the easiest.' },
  { what: 'Heat', expect: 'Motor temperature at 3 A for 10 minutes. PETG softens near 80 °C, so the motor has to stay well below that.' },
]
