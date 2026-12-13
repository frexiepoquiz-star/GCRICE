// ============================================================
//  PRODUCT LIST  -  this is the only file you need to edit to
//  add, remove or change products and prices.
//
//  The 3 entries below are SAMPLES for testing the design.
//  They are NOT real inventory or real prices.
//  Delete them (and the isSample line) when you add real products.
//
//  FIELDS
//  id            unique number or text (never repeat it)
//  name          product name / rice variety
//  description   short description ('' if none yet)
//  category      e.g. 'Regular Rice', 'Premium Rice'  (null if not sure)
//  image         photo path inside public/images, e.g. 'images/jasmine.jpg'
//                (null = shows the temporary placeholder)
//  pricePerKg    number like 52 or 52.5   (null = 'Price to be updated')
//  pricePerSack  number like 1300         (null = not shown)
//  sackWeightKg  number like 25 or 50     (null = not shown)
//  availability  'available' | 'limited' | 'out' | null (null = not shown)
// ============================================================

export const products = [
  {
    id: 'sample-1',
    isSample: true,
    name: 'Sample Rice A',
    description: 'Sample description. Replace with the real description of this rice.',
    category: 'Regular Rice',
    image: null,
    pricePerKg: 50,
    pricePerSack: 1250,
    sackWeightKg: 25,
    availability: 'available',
  },
  {
    id: 'sample-2',
    isSample: true,
    name: 'Sample Rice B',
    description: 'Sample description. Replace with the real description of this rice.',
    category: 'Premium Rice',
    image: null,
    pricePerKg: 62.5,
    pricePerSack: null,
    sackWeightKg: null,
    availability: 'limited',
  },
  {
    id: 'sample-3',
    isSample: true,
    name: 'Sample Rice C',
    description: 'Price and category are not yet known for this one, so the site shows placeholders.',
    category: null,
    image: null,
    pricePerKg: null,
    pricePerSack: null,
    sackWeightKg: null,
    availability: null,
  },
]
