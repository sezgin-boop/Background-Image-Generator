// Edit: photos to start from, so the styles can be tried without one of your own. Made for
// Hueloop with an image model (free to use here and in what people make with them): each has one
// clear subject, strong light and plain surroundings, which is what the styles show best on.
// The files are in /samples/edit: <id>.webp, and <id>-thumb.webp (360 × 450) for the tiles. The first
// twelve are surreal, futuristic scenes (most of them wide, 1280 × 720), made to show the styles off.

export const SAMPLES = [
  { id: 'jelly-city', name: 'Jellyfish city' },
  { id: 'planet-sea', name: 'Planet sea' },
  { id: 'moon-stairs', name: 'Moon stairs' },
  { id: 'monolith', name: 'Monolith' },
  { id: 'whale', name: 'Sky whale' },
  { id: 'rings', name: 'Rings of light' },
  { id: 'door', name: 'Door to the stars' },
  { id: 'falling', name: 'Falling' },
  { id: 'sunflowers', name: 'Sunflowers' },
  { id: 'island', name: 'Floating island' },
  { id: 'sphere', name: 'Glass sphere' },
  { id: 'monorail', name: 'Cloud train' },
  { id: 'dancer', name: 'Dancer' },
  { id: 'astronaut', name: 'Astronaut' },
  { id: 'tokyo', name: 'Tokyo rain' },
  { id: 'jellyfish', name: 'Jellyfish' },
  { id: 'concert', name: 'Concert' },
  { id: 'statue', name: 'Marble bust' },
  { id: 'portrait', name: 'Portrait' },
  { id: 'peony', name: 'Peony' },
  { id: 'car', name: 'Night drive' },
  { id: 'neon', name: 'Neon portrait' },
  { id: 'cat', name: 'Cat' },
  { id: 'skater', name: 'Skater' },
  { id: 'cafe', name: 'Café' },
  { id: 'mountain', name: 'Mountain lake' },
  { id: 'wave', name: 'Wave' },
];

export const sampleUrl = (id) => `/samples/edit/${id}.webp`;
export const sampleThumb = (id) => `/samples/edit/${id}-thumb.webp`;
export const sampleById = (id) => SAMPLES.find((s) => s.id === id) || SAMPLES[0];
