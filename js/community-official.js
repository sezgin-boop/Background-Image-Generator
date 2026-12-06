// Hueloop's own creator profile and posts on the community, made by tools/make-official-posts.mjs
// (don't edit the posts by hand: change the list there and run it again). The server
// (functions/api/community) puts them on the wall once each, under @hueloop, a handle nobody else
// can take, copying each picture from the site into the database as if it had been shared (so the
// wall works the same for them); the pages show a check beside that name. A post taken down on
// /stats stays down.

export const OFFICIAL = {
  userId: 'hueloop-official',
  handle: 'hueloop',
  name: 'Hueloop',
  bio: 'Looks and pictures from the Hueloop team, made with Hueloop Edit. Try any look on your own photo.',
  links: { website: 'https://hueloop.app' },
  avatar: '/icons/icon-192.png',
};

/** When they were posted: the first is the newest (a minute apart, so the wall keeps this order). */
export const OFFICIAL_POSTED = 1796580000000;

export const OFFICIAL_POSTS = [
  {
    id: '7c24ecdc07ce',
    name: 'Jellyfish city',
    description: 'Giant jellyfish glowing over a city at night, with Sky letters on their light.',
    pic: '/pictures/community/hueloop-jellyfish-city.webp',
    w: 1080,
    h: 1350,
    base: 'ascii-color',
    pro: false,
    data: 'e=eyJzdHlsZSI6ImFzY2lpLWNvbG9yIiwic2l6ZSI6MTAsInAxIjoxLCJwMiI6MSwicDMiOjAsInA0IjowLCJicmlnaHQiOjAuMTUsImNvbnRyYXN0IjowLjI1LCJzYXQiOjAuOCwiYmciOiJkaW0iLCJiZ0Ftb3VudCI6MC43LCJsaWdodHMiOjAuNTUsImxpZ2h0c1NvZnQiOjAuMywibGlmdCI6MSwiYmxlbmQiOiJzY3JlZW4iLCJjb3ZlcmFnZSI6MC42LCJjaGFycyI6ImN1c3RvbSIsInRleHQiOiIgLjp4K1gwUzgjQCIsImFzcGVjdCI6MC44LCJtYXRjaCI6MC4yLCJzY2F0dGVyIjowLjM1LCJmeEJsb29tIjowLjI1LCJmeEdyYWluIjowLjEyfQ'
  },
  {
    id: '3d97dd1577b9',
    name: 'Planet sea',
    description: 'A car sinking into a dark sea under a rising planet, seen as if under water.',
    pic: '/pictures/community/hueloop-planet-sea.webp',
    w: 1280,
    h: 720,
    base: 'water',
    pro: false,
    data: 'e=eyJzdHlsZSI6IndhdGVyIiwic2l6ZSI6MzAsInAxIjowLjcsInAyIjowLjgsInA3IjowLCJwOCI6MCwiZnhCbG9vbSI6MC4yNSwiZnhWaWduZXR0ZSI6MC4zNSwiZnhUaW50IjowLjMsImZ4VGludENvbG9yIjoiIzJiYjVjOSJ9'
  },
  {
    id: '697e5c0353cd',
    name: 'Moon stairs',
    description: 'A staircase of light rising out of the sea into the moon, its light turned into dots.',
    pic: '/pictures/community/hueloop-moon-stairs.webp',
    w: 1280,
    h: 720,
    base: 'halftone-color',
    pro: false,
    data: 'e=eyJzdHlsZSI6ImhhbGZ0b25lLWNvbG9yIiwic2l6ZSI6OSwiZGV0YWlsIjowLjA1LCJwMSI6MC45LCJwMiI6MC4zLCJwMyI6MCwicDQiOjAsInNhdCI6MS4yNSwiaW5rIjoiIzExMTExMSIsInBhcGVyIjoiIzBhMGEwYyIsImJnIjoiZGltIiwiYmdBbW91bnQiOjAuNSwibGlnaHRzIjowLjQ4LCJsaWdodHNTb2Z0IjowLjE2LCJsaWZ0IjoxLCJyZXN0IjowLjEsImJsZW5kIjoic2NyZWVuIiwiZnhCbG9vbSI6MC4zLCJmeEJsb29tU2l6ZSI6MC40fQ'
  },
  {
    id: 'c403afff2a1d',
    name: 'Monolith',
    description: 'A mirror monolith holding a galaxy on the salt flats at dawn, soft as a night screen.',
    pic: '/pictures/community/hueloop-monolith.webp',
    w: 1280,
    h: 720,
    base: 'dream',
    pro: false,
    data: 'e=eyJzdHlsZSI6ImRyZWFtIiwiZGV0YWlsIjowLCJwMSI6MC4xNSwicDIiOjAuNCwicDUiOjAuNDcsInA2IjowLCJwNyI6MCwiZnhTdHJlYWsiOjAuNCwiZnhTdHJlYWtMZW4iOjAuMywiZnhTdHJlYWtBbmdsZSI6OTAsImZ4Qmxvb20iOjAuMzUsImZ4Q2hyb21hIjowLjMsImZ4VmlnbmV0dGUiOjAuNTUsImZ4Tm9pc2UiOjAuMSwiZnhEb3RzIjowLjU1LCJmeFNhdCI6MS4zLCJmeEJyaWdodCI6LTAuMX0'
  },
  {
    id: '6773101cc025',
    name: 'Sky whale',
    description: 'A whale gliding through sunset clouds over a lighthouse, the sky written in letters.',
    pic: '/pictures/community/hueloop-sky-whale.webp',
    w: 1280,
    h: 720,
    base: 'ascii-color',
    pro: false,
    data: 'e=eyJzdHlsZSI6ImFzY2lpLWNvbG9yIiwic2l6ZSI6MTAsInAxIjoxLCJwMiI6MSwicDMiOjAsInA0IjowLCJicmlnaHQiOjAuMTUsImNvbnRyYXN0IjowLjI1LCJzYXQiOjAuOCwiYmciOiJkaW0iLCJiZ0Ftb3VudCI6MC43LCJsaWdodHMiOjAuNTUsImxpZ2h0c1NvZnQiOjAuMywibGlmdCI6MSwiYmxlbmQiOiJzY3JlZW4iLCJjb3ZlcmFnZSI6MC42LCJjaGFycyI6ImN1c3RvbSIsInRleHQiOiIgLjp4K1gwUzgjQCIsImFzcGVjdCI6MC44LCJtYXRjaCI6MC4yLCJzY2F0dGVyIjowLjM1LCJmeEJsb29tIjowLjI1LCJmeEdyYWluIjowLjEyfQ'
  },
  {
    id: '37b688f28c86',
    name: 'Rings of light',
    description: 'Rings of light spiralling over a flower field, with long light trails.',
    pic: '/pictures/community/hueloop-rings-of-light.webp',
    w: 1280,
    h: 720,
    base: 'dream',
    pro: false,
    data: 'e=eyJzdHlsZSI6ImRyZWFtIiwiZGV0YWlsIjowLCJwMSI6MC4yLCJwMiI6MC4zNSwicDUiOjAuNDcsInA2IjowLCJwNyI6MCwiZnhTdHJlYWsiOjAuOSwiZnhTdHJlYWtMZW4iOjAuNywiZnhTdHJlYWtDb2xvciI6MSwiZnhCbG9vbSI6MC4zLCJmeEJsb29tU2l6ZSI6MC43LCJmeENocm9tYSI6MC4xNSwiZnhWaWduZXR0ZSI6MC40LCJmeEdyYWluIjowLjEsImZ4QnJpZ2h0IjotMC4xMiwiZnhDb250cmFzdCI6MC4xNX0'
  },
  {
    id: '9bd2360e0c39',
    name: 'Door to the stars',
    description: 'An open door on a flower hill with the night sky inside it, in a violet haze.',
    pic: '/pictures/community/hueloop-door-to-the-stars.webp',
    w: 1280,
    h: 720,
    base: 'gradmap',
    pro: false,
    data: 'e=eyJzdHlsZSI6ImdyYWRtYXAiLCJwMSI6MC4xLCJwMiI6MCwicDMiOjAsInA0IjowLCJjb2xvck1vZGUiOiJtYXAiLCJtYXAiOiJhdXJhLWNvc21pYyIsImZ4Qmxvb20iOjAuNiwiZnhHcmFpbiI6MC4yLCJmeEJsdXIiOjAuMzV9'
  },
  {
    id: '15ebf0ccf9bd',
    name: 'Falling',
    description: 'An astronaut falling through deep blue water toward the light, with glowing crosses.',
    pic: '/pictures/community/hueloop-falling.webp',
    w: 1280,
    h: 720,
    base: 'plus',
    pro: false,
    data: 'e=eyJzdHlsZSI6InBsdXMiLCJzaXplIjoxNiwiZGV0YWlsIjowLjA1LCJwMSI6MC43OCwicDIiOjAuMDUsInAzIjowLCJwNCI6MCwic2F0IjoxLjMsImJnIjoiZGltIiwiYmdBbW91bnQiOjAuNTUsImxpZ2h0cyI6MC40NSwibGlnaHRzU29mdCI6MC4xNiwibGlmdCI6MSwicmVzdCI6MC40NSwiYmxlbmQiOiJsaWdodGVyIiwiZnhCbG9vbSI6MC42LCJmeEJsb29tU2l6ZSI6MC41NSwiZnhWaWduZXR0ZSI6MC4zfQ'
  },
  {
    id: 'f2e348842d1a',
    name: 'Sunflowers',
    description: 'An astronaut among giant sunflowers, in sunset tones.',
    pic: '/pictures/community/hueloop-sunflowers.webp',
    w: 1280,
    h: 720,
    base: 'gradmap',
    pro: false,
    data: 'e=eyJzdHlsZSI6ImdyYWRtYXAiLCJwMSI6MC4yNSwicDIiOjAsInAzIjowLCJwNCI6MCwiY29sb3JNb2RlIjoibWFwIiwibWFwIjoic3ludGgtc3Vuc2V0IiwiZnhCbG9vbSI6MC4zNSwiZnhWaWduZXR0ZSI6MC4yNSwiZnhHcmFpbiI6MC4xMn0'
  },
  {
    id: '9be6c9af8c11',
    name: 'Floating island',
    description: 'A floating island with a pond and a tree over the dunes, with light dots.',
    pic: '/pictures/community/hueloop-floating-island.webp',
    w: 1280,
    h: 720,
    base: 'halftone-color',
    pro: false,
    data: 'e=eyJzdHlsZSI6ImhhbGZ0b25lLWNvbG9yIiwic2l6ZSI6OSwiZGV0YWlsIjowLjA1LCJwMSI6MC45LCJwMiI6MC4zLCJwMyI6MCwicDQiOjAsInNhdCI6MS4yNSwiaW5rIjoiIzExMTExMSIsInBhcGVyIjoiIzBhMGEwYyIsImJnIjoiZGltIiwiYmdBbW91bnQiOjAuNSwibGlnaHRzIjowLjQ4LCJsaWdodHNTb2Z0IjowLjE2LCJsaWZ0IjoxLCJyZXN0IjowLjEsImJsZW5kIjoic2NyZWVuIiwiZnhCbG9vbSI6MC4zLCJmeEJsb29tU2l6ZSI6MC40fQ'
  },
  {
    id: 'b72c893ba3f1',
    name: 'Glass sphere',
    description: 'A glass sphere of light over oak hills at golden hour, with light trails.',
    pic: '/pictures/community/hueloop-glass-sphere.webp',
    w: 1280,
    h: 720,
    base: 'dream',
    pro: false,
    data: 'e=eyJzdHlsZSI6ImRyZWFtIiwiZGV0YWlsIjowLCJwMSI6MC4yLCJwMiI6MC4zNSwicDUiOjAuNDcsInA2IjowLCJwNyI6MCwiZnhTdHJlYWsiOjAuOSwiZnhTdHJlYWtMZW4iOjAuNywiZnhTdHJlYWtDb2xvciI6MSwiZnhCbG9vbSI6MC4zLCJmeEJsb29tU2l6ZSI6MC43LCJmeENocm9tYSI6MC4xNSwiZnhWaWduZXR0ZSI6MC40LCJmeEdyYWluIjowLjEsImZ4QnJpZ2h0IjotMC4xMiwiZnhDb250cmFzdCI6MC4xNX0'
  },
  {
    id: '6528ef0fcb9c',
    name: 'Cloud train',
    description: 'A monorail crossing a sea of pink clouds at dawn, the sky in letters.',
    pic: '/pictures/community/hueloop-cloud-train.webp',
    w: 1280,
    h: 720,
    base: 'ascii-color',
    pro: false,
    data: 'e=eyJzdHlsZSI6ImFzY2lpLWNvbG9yIiwic2l6ZSI6MTAsInAxIjoxLCJwMiI6MSwicDMiOjAsInA0IjowLCJicmlnaHQiOjAuMTUsImNvbnRyYXN0IjowLjI1LCJzYXQiOjAuOCwiYmciOiJkaW0iLCJiZ0Ftb3VudCI6MC43LCJsaWdodHMiOjAuNTUsImxpZ2h0c1NvZnQiOjAuMywibGlmdCI6MSwiYmxlbmQiOiJzY3JlZW4iLCJjb3ZlcmFnZSI6MC42LCJjaGFycyI6ImN1c3RvbSIsInRleHQiOiIgLjp4K1gwUzgjQCIsImFzcGVjdCI6MC44LCJtYXRjaCI6MC4yLCJzY2F0dGVyIjowLjM1LCJmeEJsb29tIjowLjI1LCJmeEdyYWluIjowLjEyfQ'
  }
];
