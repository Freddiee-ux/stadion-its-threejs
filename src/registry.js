// Komponen kode sebelumnya dan lapangan baru; scene utama memakai tribun Blender.
import { createRoof } from './assets/roof.js?v=field-20261202';
import { createStructureFrame } from './assets/structureFrame.js?v=field-20261202';
import { createSeating } from './assets/seating.js?v=field-20261202';
import { createGroundFloor } from './assets/groundFloor.js?v=field-20261202';
import { createStairs } from './assets/stairs.js?v=field-20261202';
import { createRailing } from './assets/railing.js?v=field-20261202';
import { createGrandstand } from './assets/grandstand.js?v=field-20261202';

import { createField } from './assets/field.js?v=field-20261202';

export const ASSETS = [
  { id: 'atap', file: 'roof.js', label: 'Atap tribun', group: 'Struktur awal', create: () => createRoof() },
  { id: 'struktur', file: 'structureFrame.js', label: 'Pilar dan balok', group: 'Struktur awal', create: () => createStructureFrame() },
  { id: 'tempat-duduk', file: 'seating.js', label: 'Dudukan tribun', group: 'Struktur awal', create: () => createSeating() },
  { id: 'lantai-dasar', file: 'groundFloor.js', label: 'Alas tribun polos', group: 'Struktur awal', create: () => createGroundFloor() },
  { id: 'tangga', file: 'stairs.js', label: 'Tangga akses dan bordes', group: 'Progress lanjutan', create: () => createStairs() },
  { id: 'railing', file: 'railing.js', label: 'Railing depan tribun', group: 'Progress lanjutan', create: () => createRailing({ length: 24 }) },
  { id: 'tribun', file: 'grandstand.js', label: 'Tribun awal (versi kode)', group: 'Versi kode sebelumnya', create: () => createGrandstand() },
  { id: 'lapangan', file: 'field.js', label: 'Lapangan sepak bola 105 x 68 m', group: 'Progress lapangan', create: () => createField() },
];
