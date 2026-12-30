export interface MosaicTile {
  id: string;
  row: number;
  col: number;
  src: string;
  alt: string;
  isHero?: boolean;
  /** Maps this tile into one of the 8 City Carousel cards during Stage 4 */
  cityIndex?: number;
  /** Subtle organic tilt in Stage 3 (degrees) */
  tilt: number;
}

export interface CityItem {
  id: string;
  name: string;
  areas: string[];
  img: string;
  alt: string;
}

export const HERO_IMAGE =
  'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=1920&q=85';

export const CITIES: CityItem[] = [
  {
    id: 'bengaluru',
    name: 'Bengaluru',
    areas: ['Koramangala', 'HSR', 'Indiranagar'],
    img: 'https://images.unsplash.com/photo-1596176530529-78163a4f7af2?auto=format&fit=crop&w=900&q=80',
    alt: 'Vidhana Soudha landmark in Bengaluru',
  },
  {
    id: 'pune',
    name: 'Pune',
    areas: ['Viman Nagar', 'Hinjewadi', 'Kothrud'],
    img: 'https://images.unsplash.com/photo-1605649487212-47bdab064df8?auto=format&fit=crop&w=900&q=80',
    alt: 'Historic arch landmark in Pune',
  },
  {
    id: 'hyderabad',
    name: 'Hyderabad',
    areas: ['Gachibowli', 'Madhapur', 'Kondapur'],
    img: 'https://images.unsplash.com/photo-1605007493699-ce65834f8a00?auto=format&fit=crop&w=900&q=80',
    alt: 'Charminar landmark in Hyderabad',
  },
  {
    id: 'mumbai',
    name: 'Mumbai',
    areas: ['Andheri', 'Powai', 'Bandra'],
    img: 'https://images.unsplash.com/photo-1570168007204-dfb528c6958f?auto=format&fit=crop&w=900&q=80',
    alt: 'Gateway of India landmark in Mumbai',
  },
  {
    id: 'delhi',
    name: 'Delhi',
    areas: ['North Campus', 'Hauz Khas', 'Saket'],
    img: 'https://images.unsplash.com/photo-1587474260584-136574528ed5?auto=format&fit=crop&w=900&q=80',
    alt: 'India Gate landmark in Delhi',
  },
  {
    id: 'gurugram',
    name: 'Gurugram',
    areas: ['Cyber City', 'DLF Ph 3', 'Sector 44'],
    img: 'https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?auto=format&fit=crop&w=900&q=80',
    alt: 'Modern skyline in Gurugram',
  },
  {
    id: 'noida',
    name: 'Noida',
    areas: ['Sector 62', 'Sector 18', 'Sector 137'],
    img: 'https://images.unsplash.com/photo-1480714378408-67cf0d13bc1b?auto=format&fit=crop&w=900&q=80',
    alt: 'City skyline in Noida',
  },
  {
    id: 'chennai',
    name: 'Chennai',
    areas: ['OMR', 'Adyar', 'Velachery'],
    img: 'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=900&q=80',
    alt: 'Coastal and heritage skyline in Chennai',
  },
];

// 4 columns x 3 rows = 12 room & lifestyle tiles.
// Hero image becomes tile [row 1, col 1] (matches the recording).
// 8 tiles carry cityIndex 0..7 so they continuously cross-fade & glide into the curved city arc.
export const MOSAIC_TILES: MosaicTile[] = [
  // Row 0
  {
    id: 'r0c0',
    row: 0,
    col: 0,
    src: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=800&q=80',
    alt: 'Bright furnished PG bedroom',
    cityIndex: 6, // Noida (outer left)
    tilt: -5.5,
  },
  {
    id: 'r0c1',
    row: 0,
    col: 1,
    src: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=800&q=80',
    alt: 'Students studying together at desk',
    cityIndex: 7, // Chennai (inner left)
    tilt: 3.2,
  },
  {
    id: 'r0c2',
    row: 0,
    col: 2,
    src: 'https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=800&q=80',
    alt: 'Modern dining and lounge space',
    cityIndex: 1, // Pune (inner right)
    tilt: -3.5,
  },
  {
    id: 'r0c3',
    row: 0,
    col: 3,
    src: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=800&q=80',
    alt: 'Quiet sunlit reading nook',
    cityIndex: 2, // Hyderabad (outer right)
    tilt: 5,
  },
  // Row 1 (Center row: hero sits at col 1)
  {
    id: 'r1c0',
    row: 1,
    col: 0,
    src: 'https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?auto=format&fit=crop&w=800&q=80',
    alt: 'Minimal wooden study desk by window',
    tilt: -4,
  },
  {
    id: 'r1c1',
    row: 1,
    col: 1,
    src: HERO_IMAGE,
    alt: 'Bright PG bedroom with panelled wall and large window',
    isHero: true,
    cityIndex: 0, // Bengaluru (center hero card!)
    tilt: -1.8,
  },
  {
    id: 'r1c2',
    row: 1,
    col: 2,
    src: 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=800&q=80',
    alt: 'Greenery-filled balcony terrace',
    cityIndex: 3, // Mumbai
    tilt: 2.8,
  },
  {
    id: 'r1c3',
    row: 1,
    col: 3,
    src: 'https://images.unsplash.com/photo-1540518614846-7eded433c457?auto=format&fit=crop&w=800&q=80',
    alt: 'Twin sharing bedroom',
    tilt: 4.5,
  },
  // Row 2
  {
    id: 'r2c0',
    row: 2,
    col: 0,
    src: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=800&q=80',
    alt: 'Cozy bedroom with warm lighting',
    cityIndex: 5, // Gurugram
    tilt: 4.2,
  },
  {
    id: 'r2c1',
    row: 2,
    col: 1,
    src: 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=800&q=80',
    alt: 'Residents hanging out together',
    tilt: -2.6,
  },
  {
    id: 'r2c2',
    row: 2,
    col: 2,
    src: 'https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=800&q=80',
    alt: 'Quiet bedroom corner with lamp',
    cityIndex: 4, // Delhi
    tilt: 3.1,
  },
  {
    id: 'r2c3',
    row: 2,
    col: 3,
    src: 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=800&q=80',
    alt: 'Shared co-living lounge',
    tilt: -4.8,
  },
];
