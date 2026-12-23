// The words on the template pages (tools/make-template-pages.mjs): one page per line of work and
// per format. Counts ({n}) are filled in from the templates themselves.

/** A page per niche kit (by the kit's id in js/layout/niches.js). */
export const NICHE_PAGES = {
  fitness: {
    slug: 'fitness', word: 'fitness', short: 'Fitness',
    title: 'Fitness & Gym Instagram Templates, Free',
    desc: '{n} free fitness and gym templates: class schedules, transformations, challenges and offers. Bold and cinematic, ready for your photos.',
    h1: 'Fitness & gym post templates',
    lede: 'Bold, cinematic posts for gyms, personal trainers, yoga and pilates studios and run clubs: class schedules, transformations, offers and challenges.',
    intro: [
      'Huge condensed titles that lean forward, words echoed in outline, dark photos with a shade and slanted labels: the look of the gym posters people save. Every template is ready for your photos and your words.',
      'Post your weekly timetable, a new PR, a member’s results, a six-week challenge or a class drop-in offer. Each design rearranges itself for posts, stories, reels covers and carousels, and keeps its text readable on the background you pick.',
    ],
    make: 'Class schedules and timetables, transformation and before-and-after posts, new PRs, challenges and membership offers, workout tips, coach introductions and reviews, plus carousels for workouts and tips.',
  },
  beauty: {
    slug: 'beauty', word: 'beauty', short: 'Beauty',
    title: 'Beauty & Makeup Instagram Templates, Free',
    desc: '{n} free beauty and makeup templates: launches, before-and-afters, price lists and tutorials. Edit online, add your photos and post.',
    h1: 'Beauty & makeup post templates',
    lede: 'Launches, before-and-afters, price lists and tutorials for makeup artists, skincare brands, lash and brow studios and nail techs.',
    intro: [
      'Soft serif titles, script accents and glowing pastel backgrounds: a kit made for beauty feeds. Show a new serum, a bridal look, this week’s open appointments or a three-step routine.',
      'Every template lays itself out again for posts, stories, reels covers and carousels, and your photos drop straight into the frames.',
    ],
    make: 'Product launches, before-and-after posts, price lists with open booking days, step-by-step tutorials and routines, reviews and giveaways, plus tutorial carousels.',
  },
  salon: {
    slug: 'hair-salon', word: 'hair salon', short: 'Hair & nails',
    title: 'Hair Salon, Barber & Nail Templates, Free',
    desc: '{n} free hair salon, barber and nail templates: price lists, open appointments and transformations. Edit online and post in minutes.',
    h1: 'Hair salon, barber & nail templates',
    lede: 'Price lists, open appointments, transformations and new-look posts for hair salons, barbershops and nail studios.',
    intro: [
      'Fill your chairs: post the days you still have free, a clear price list, a fresh color, a fade or a set of nails, and the reviews that bring new clients in.',
      'Designs go from a square post to a story or a carousel in one click, and your name, handle and logo are filled in for you from your brand kit.',
    ],
    make: 'Price lists and menus, open appointments and booking days, before-and-after transformations, new-look posts, care tips, reviews and team introductions.',
  },
  food: {
    slug: 'restaurant', word: 'restaurant', short: 'Food & café',
    title: 'Restaurant & Café Templates: Menus & Specials',
    desc: '{n} free restaurant and café templates: menus, daily specials, opening hours and events. Edit online, add your food photos and post.',
    h1: 'Restaurant & café post templates',
    lede: 'Menus, daily specials, opening hours, events and recipes for restaurants, cafés, bakeries and food trucks.',
    intro: [
      'A newspaper-style special, a chalk-board menu, a price tag on a plate or a “this or that” poll: templates that make people hungry, with room for your best food photos.',
      'Change the dish, the price and the day, pick a background that moves, and post the same design as a feed post, a story or a carousel of your menu.',
    ],
    make: 'Daily specials, menus and price lists, opening hours, new dishes, events and tastings, recipes, reviews and polls, plus menu carousels.',
  },
  realestate: {
    slug: 'real-estate', word: 'real estate', short: 'Real estate',
    title: 'Real Estate Templates: Just Listed & Open House',
    desc: '{n} free real estate templates: just listed, open house, sold and market updates. Edit online, add your listing photos and post.',
    h1: 'Real estate post templates',
    lede: 'Just listed, open house, sold and market-update posts for agents, brokers and property managers.',
    intro: [
      'Show the home first: big photo frames, the price, beds and baths at a glance, and a clear “book a viewing” button. Add an open-house date or mark it sold.',
      'Every listing template works as a post, a story, a reel cover or a carousel tour of the rooms, with your name, logo and colors from your brand kit.',
    ],
    make: 'Just listed and featured listings, open houses, sold and under-offer posts, neighbourhood guides, market updates, buyer and seller tips, and listing-tour carousels.',
  },
  fashion: {
    slug: 'fashion', word: 'fashion', short: 'Fashion',
    title: 'Fashion & Boutique Instagram Templates, Free',
    desc: '{n} free fashion and boutique templates: drops, lookbooks, sales and size guides. Edit online, add your photos and post in minutes.',
    h1: 'Fashion & boutique post templates',
    lede: 'New collections, lookbooks, sales and drops for boutiques, designers, resellers and fashion creators.',
    intro: [
      'Editorial layouts with big type and tall photo frames: announce a drop, style three looks, run a sale or share a size guide.',
      'Each design fits posts, stories, reels covers and carousels, and every font, color and frame can be changed to match your label.',
    ],
    make: 'New collection and drop announcements, lookbooks and outfit posts, sales and discount codes, size guides and shop info, polls and reviews.',
  },
  wedding: {
    slug: 'wedding', word: 'wedding', short: 'Weddings',
    title: 'Wedding Templates: Save the Date & Invites',
    desc: '{n} free wedding and event templates: save the dates, invitations, countdowns and love stories. Edit online and share in minutes.',
    h1: 'Wedding & event templates',
    lede: 'Save the dates, invitations, countdowns and love stories for couples, planners, photographers and venues.',
    intro: [
      'Elegant serifs, script names and soft backgrounds for the big day: a save-the-date in big numbers, an invitation card, a countdown or the story of how you met.',
      'Share them as posts and stories, or make a carousel of the day with your photos. Planners and venues can show their packages and reviews the same way.',
    ],
    make: 'Save the dates, invitations and RSVP cards, countdowns, love-story posts, the day’s schedule, and packages and reviews for planners, photographers and venues.',
  },
  business: {
    slug: 'small-business', word: 'small business', short: 'Small business',
    title: 'Small Business & Coach Templates, Free',
    desc: '{n} free small business and coach templates: launches, services, testimonials and tips. Edit online with your logo and colors.',
    h1: 'Small business & coach templates',
    lede: 'Launches, services, testimonials and tips for small businesses, coaches, consultants and freelancers.',
    intro: [
      'Clear, confident layouts that explain what you do: a service and its price, three steps to work with you, a client’s words, a quote or a quick tip.',
      'Add your logo, colors and fonts once in the brand kit and every post looks like yours, from a feed post to a LinkedIn carousel.',
    ],
    make: 'Launch and offer posts, services and prices, how-it-works steps, testimonials and case studies, quotes and tips, plus teaching carousels.',
  },
  travel: {
    slug: 'travel', word: 'travel', short: 'Travel',
    title: 'Travel Templates: Postcards & Itineraries, Free',
    desc: '{n} free travel templates: postcards, itineraries, top-five lists and stays. Edit online, add your photos and post in minutes.',
    h1: 'Travel post templates',
    lede: 'Postcards, itineraries, top-five lists and stays for travel creators, agencies, hotels and tour guides.',
    intro: [
      'Postcards with a stamp, a boarding-pass itinerary, a map of your route or a list of the five places not to miss: templates that make people want to go.',
      'Share them as posts, stories or a carousel trip diary, with your photos in the frames and a background that moves like the sky.',
    ],
    make: 'Destination postcards, itineraries and day plans, top-five and packing lists, hotel and stay posts, travel tips and trip-diary carousels.',
  },
  creator: {
    slug: 'content-creator', word: 'content creator', short: 'Creators',
    title: 'Content Creator & Social Media Manager Templates, Free',
    desc: '{n} free templates for creators and social media managers: notes-app posts, search-bar hooks, client chats, scrapbooks and seamless carousels.',
    h1: 'Content creator & social media templates',
    lede: 'Notes-app lists, search-bar hooks, client chats, scrapbook polaroids and seamless carousels for creators, UGC creators and social media managers.',
    intro: [
      'The looks people stop for now: a checklist in the phone’s Notes app, a question typed into a search bar, a client chat in message bubbles, polaroids taped into a scrapbook. Each one is ready for your words and photos.',
      'The content-pillars carousel is seamless: one line runs through every slide, so people keep swiping to follow it. Rates, results and reviews are there for the business side.',
    ],
    make: 'Notes-app checklists and plans, search-bar hooks, client chats, scrapbook posts, hook lists, monthly results, packages and rates, launches and reviews, plus notes, tips and seamless content-pillar carousels.',
  },
  wellness: {
    slug: 'wellness-therapy', word: 'wellness', short: 'Wellness',
    title: 'Wellness, Therapy & Coaching Templates, Free',
    desc: '{n} free templates for therapists, psychologists and coaches: gentle reminders, tips, sessions, myth vs fact and affirmation carousels.',
    h1: 'Wellness, therapy & coaching templates',
    lede: 'Gentle reminders, tips, how sessions work, myth vs fact and affirmations for psychologists, therapists, coaches, yoga and breathwork teachers.',
    intro: [
      'Calm serif type, soft cards and earth-tone backgrounds that move slowly: posts that feel safe to read. Share a gentle reminder, the signs someone needs rest, a breathing exercise or how your sessions work.',
      'The myth vs fact carousel answers what people get wrong about therapy, and the affirmations carousel runs one thin line through every slide, a word for each day.',
    ],
    make: 'Gentle reminders and quotes, signs and checklists, breathing and self-care tips, how sessions work, workshops, therapist introductions and kind words, plus myth vs fact, affirmation and self-care carousels.',
  },
  finance: {
    slug: 'finance-professionals', word: 'finance', short: 'Finance & pros',
    title: 'Financial Advisor, Accountant & Photographer Templates, Free',
    desc: '{n} free templates for financial advisors, accountants, consultants and photographers: newspaper posts, big numbers, myths and film-strip portfolios.',
    h1: 'Finance & professional templates',
    lede: 'Newspaper front pages, big numbers, money myths, services and fees, and film-strip portfolios for advisors, accountants, consultants, lawyers and photographers.',
    intro: [
      'Trust comes first: a newspaper front page with your own masthead, three numbers that matter in big serif figures, a myth vs fact carousel and a clear list of services and fees.',
      'For photographers, a film strip runs across every slide of a seamless portfolio carousel, its holes lining up at each join, with a frame for a photo on each slide.',
    ],
    make: 'Newspaper-style posts and editorial carousels, big-number posts, money tips and checklists, services and fees, advisor introductions and client reviews, money myth carousels and film-strip portfolios.',
  },
  photo: {
    slug: 'photographers', word: 'photographer', short: 'Photographers',
    title: 'Photographer Instagram Templates, Free',
    desc: '{n} free templates for photographers: contact sheets, film strips, what to wear, packages, open dates and seamless portfolio carousels.',
    h1: 'Photographer templates',
    lede: 'Contact sheets, film strips, what-to-wear guides, packages, open dates and seamless carousels for portrait, wedding, family and brand photographers.',
    intro: [
      'Film and paper: a contact sheet from your shoot with the favorite circled in red grease pencil, a film strip of recent sessions, a what-to-wear palette with do’s and don’ts, your packages and the dates still open.',
      'Two carousels are seamless. In one a film strip runs across every slide; in the other, prints taped down page after page, one across every join, tell the story of a wedding day.',
    ],
    make: 'Contact sheets, film-strip portfolios, what-to-wear guides, before and after edits, session packages, open dates, reviews and quotes, plus film, behind-the-scenes, session-guide and photo-myth carousels.',
  },
  ugc: {
    slug: 'ugc-creators', word: 'UGC creator', short: 'UGC creators',
    title: 'UGC Creator Templates: Media Kit, Rates & Portfolio, Free',
    desc: '{n} free templates for UGC creators: a media kit, a phone mockup, the brands you work with, rates, ad results and a phone portfolio carousel.',
    h1: 'UGC creator templates',
    lede: 'A media kit, phone mockups, a brand wall, rates, ad results and pitching carousels for UGC creators and influencers, in pink or in black.',
    intro: [
      'Everything a brand asks for in one place: a media kit card with your niches and numbers, a phone with your video on it, a wall of brands you’ve worked with, your rates and what one video did for a client.',
      'The phone portfolio carousel gives each video its own slide with the brand and the result, and the process carousel runs one line from the brief to the finished video.',
    ],
    make: 'Media kits, phone mockups, brand walls, UGC rates and packages, ad results, studio ad vs UGC comparisons, search-bar hooks, brand DMs and reviews, plus portfolio, process and pitching carousels.',
  },
  marketing: {
    slug: 'social-media-marketing', word: 'social media marketing', short: 'Social media & marketing',
    title: 'Social Media Manager & Marketing Templates, Free',
    desc: '{n} free templates for social media managers and marketers: analytics cards, a weekly content plan, the best time to post, case studies and audit carousels.',
    h1: 'Social media & marketing templates',
    lede: 'Analytics cards, content plans, best-time heatmaps, case studies, services and audit carousels for social media managers, coaches and digital marketers.',
    intro: [
      'Proof in numbers: an analytics card with a bar for each day, a week of posts with a colored tag for each kind of post, the best time to post as a heatmap, and a case study in big figures.',
      'For clients, compare doing it yourself with hiring you, share algorithm news on a newspaper front page, and post a free audit, a 30-day plan along one line or the myths people still believe.',
    ],
    make: 'Analytics and reach cards, weekly content plans, best-time heatmaps, comparisons, algorithm news, search-bar hooks, services and prices, case studies and reviews, plus audit, 30-day plan and myth carousels.',
  },
  lifestyle: {
    slug: 'lifestyle-bloggers', word: 'lifestyle', short: 'Lifestyle & summer',
    title: 'Lifestyle & Summer Instagram Templates, Free',
    desc: '{n} free templates for lifestyle creators: currently lists, a day in the life, postcards, photo dumps, bucket lists and seamless scrapbook carousels.',
    h1: 'Lifestyle & summer templates',
    lede: 'Currently lists, a day in the life, postcards, photo dumps, bucket lists and scrapbook carousels for lifestyle and travel creators, moms, students and personal brands.',
    intro: [
      'Warm and personal: what you’re reading, watching and loving right now, a day in your life down a thin line, a postcard from your trip with a stamp and a postmark, and a photo dump of tumbled prints.',
      'The scrapbook carousel is seamless: photos are taped down slide after slide, one across every join, so the whole summer reads as one long page.',
    ],
    make: 'Currently lists, day-in-the-life timelines, postcards, photo dumps, bucket lists, scrapbook posts, this-or-that polls, gentle reminders and quotes, plus scrapbook, Sunday-reset and bucket-list carousels.',
  },
  trends: {
    slug: 'trending-carousels', word: 'carousel', short: 'Trending carousels',
    title: 'Trending Instagram Carousel Templates, Free',
    desc: '{n} free carousel templates in the formats people post now: split photos, things I find incredibly chic, red cards, gift guides, golden rules, life lately and more.',
    h1: 'Trending carousel templates',
    lede: 'The carousel formats people make now, ready for your photos and words: split photos under a huge title, chic lists, red cards, just checking if…, golden rules, gift guides and life lately.',
    intro: [
      'Two photos side by side under one huge condensed title, an editorial list in an oversized serif with photos cropped where you wouldn’t expect, a red card held up for the things that deserve one, and a white note that’s just checking if you drank any water today.',
      'The golden rules I don’t believe in strike each rule through in red, the gift guide puts a price on every photo and a Shop button on every page, and my life lately lays your photos down as prints with their dates written under them.',
    ],
    make: 'Split-photo stories and carousels, incredibly-chic lists, red cards, just-checking notes, golden rules, gift guides, life lately prints, things I’ve said out loud and starter packs.',
  },
  newyear: {
    slug: 'new-year', word: 'New Year', short: 'New Year',
    title: 'Happy New Year 2027 Templates for Instagram, Free',
    desc: '{n} free New Year 2027 templates: Happy New Year posts and stories over moving fireworks, party invitations, goals, in and out lists, and a 2026 recap carousel. Edit online and post.',
    h1: 'New Year 2027 templates',
    lede: 'Happy New Year posts and stories over moving fireworks, New Year’s Eve invitations, 2027 goals, in and out lists, and your 2026 as a recap carousel, month by month or in numbers.',
    intro: [
      'The year in huge light numerals with golden fireworks bursting behind it, goodbye 2026 struck through over hello 2027, or a wish written across your own photo. The backgrounds move, so a story or a reel exports as a video, and a post as a still.',
      'For the days before: an invitation on black and gold satin, and a story that counts the days left by itself. For the days after: goals with a box to tick, what’s in and what’s out, one word for the year, your 2026 in numbers and in six photos, and a thank-you with your holiday opening hours.',
    ],
    make: 'Happy New Year posts and stories, goodbye 2026, photo wishes, New Year’s Eve invitations, days-left stories, 2027 goals, in and out lists, word of the year, 2026 in numbers, photo grids and thank-you posts with opening hours, plus a 2026 month-by-month carousel and a 2026 wrapped carousel.',
  },
  daily: {
    slug: 'daily-stories', word: 'daily story', short: 'Daily stories',
    title: 'Daily Instagram Story Templates with Today’s Date, Free',
    desc: '{n} free daily story templates: good morning, status, dateline, now playing, weekend mode, good night and more, with today’s day, date and time filled in.',
    h1: 'Daily story templates',
    lede: 'Good morning over the week, the time over the weekday, a dateline, now playing, weekend mode, good night and more: your photo with today written on it.',
    intro: [
      'The stories people post every day: a photo filling the page and the day written over it, in big bold capitals, a quiet serif or a hand. The day, the date and the time fill themselves in, so a story you saved last week shows today when you open it again.',
      'Good morning marks today in the row of weekdays by itself. There is also a music player, a weekend switch, a location stamp, an orange film date in the corner, a day count for a challenge, hello to the new month and a mood slider, plus a my-week carousel with a page for every day.',
    ],
    make: 'Good morning, status, dateline, “and just like that it’s Monday again”, now playing, weekend mode, location, film date, good night, day count, hello month and mood slider stories, plus a my-week carousel.',
  },
};

/** A page per format: templates drawn at that size. */
export const FORMAT_PAGES = [
  {
    slug: 'instagram-post', format: 'ig-post', short: 'Instagram posts', word: 'Instagram post',
    title: 'Instagram Post Templates (1080×1350), Free',
    desc: '{n} free Instagram post templates in 4:5 (1080 × 1350): photo cards, quotes, promos and events. Edit online and post in minutes.',
    h1: 'Instagram post templates',
    lede: 'Portrait 4:5 posts, 1080 × 1350: the size that takes the most room in the feed.',
    intro: [
      'Photo cards, big quotes, announcements, events, product posts and magazine covers. Every template picks text colors that read on its background, and the background itself can move.',
      'Need it square? Switch the format and the layout rearranges itself, keeping your words and photos.',
    ],
    pick: 'general',
  },
  {
    slug: 'instagram-story', format: 'ig-story', short: 'Instagram stories', word: 'Instagram story',
    title: 'Instagram Story Templates (1080 × 1920), Free',
    desc: '{n} free Instagram story templates (1080 × 1920) with safe areas marked. Edit online, add photos or video, export a picture or MP4.',
    h1: 'Instagram story templates',
    lede: 'Full-screen 9:16 stories, 1080 × 1920, with the top and bottom kept clear of Instagram’s own buttons.',
    intro: [
      'New post alerts, link-in-bio stories, countdowns, questions and announcements. The safe areas are marked, so your title never hides behind the profile bar or the reply box.',
      'Export a picture, or an MP4 with the background moving and your videos playing.',
    ],
    pick: 'general',
  },
  {
    slug: 'instagram-carousel', format: 'ig-carousel', short: 'Instagram carousels', word: 'Instagram carousel',
    title: 'Instagram Carousel Templates, Free & Seamless',
    desc: '{n} free Instagram carousel templates: a cover, content pages and an end page, with seamless backgrounds. Edit online, export a ZIP.',
    h1: 'Instagram carousel templates',
    lede: 'Whole carousels in one go: a cover, content pages and a closing page, for as many pages as you need.',
    intro: [
      'Tips, lists, tutorials, before-and-afters, menus and listing tours. Choose the number of pages, give each its own background, or let one background run across all of them so the swipe feels seamless.',
      'Export a picture per page, or all of them in a ZIP.',
    ],
    pick: 'carousels',
  },
  {
    slug: 'tiktok', format: 'tiktok', short: 'TikTok', word: 'TikTok',
    title: 'TikTok Templates: Photo Posts & Covers, Free',
    desc: '{n} free TikTok templates (1080 × 1920) for photo posts and video covers, text kept clear of TikTok’s buttons. Edit online.',
    h1: 'TikTok templates',
    lede: '1080 × 1920 photo posts and video covers, with text kept clear of TikTok’s side buttons and caption.',
    intro: [
      'Bold titles, lists and announcements made for the For You feed. Your text stays inside the safe area, away from the like and share buttons on the right and the caption at the bottom.',
      'Export a still, or a short MP4 with the background moving behind your words.',
    ],
    pick: 'mix',
  },
  {
    slug: 'youtube-thumbnail', format: 'yt-thumb', short: 'YouTube thumbnails', word: 'YouTube thumbnail',
    title: 'YouTube Thumbnail Templates (1280 × 720), Free',
    desc: '{n} free YouTube thumbnail templates (1280 × 720) with big, readable titles. Edit online, add your photo and download.',
    h1: 'YouTube thumbnail templates',
    lede: '16:9 thumbnails, 1280 × 720, with big titles that stay readable at the size people browse.',
    intro: [
      'A photo on one side and a punchy title on the other, a big number, a before-and-after or a clean headline on a moving background.',
      'Every template also works as a video title card or a presentation slide.',
    ],
    pick: 'wide',
  },
  {
    slug: 'linkedin-carousel', format: 'li-carousel', short: 'LinkedIn carousels', word: 'LinkedIn carousel',
    title: 'LinkedIn Carousel Templates (PDF), Free',
    desc: '{n} free LinkedIn carousel templates, exported as the PDF LinkedIn asks for. Add your logo and colors, and edit online.',
    h1: 'LinkedIn carousel templates',
    lede: 'Document carousels for LinkedIn, 1080 × 1350 per page, exported as the PDF LinkedIn asks for.',
    intro: [
      'Teach something in six slides: a hook on the cover, one idea per page and a closing page that asks people to follow or repost.',
      'Add your logo, colors and fonts in the brand kit, and every carousel looks like yours.',
    ],
    pick: 'linkedin',
  },
  {
    slug: 'pinterest-pin', format: 'pin', short: 'Pinterest pins', word: 'Pinterest pin',
    title: 'Pinterest Pin Templates (1000×1500), Free',
    desc: '{n} free Pinterest pin templates (1000 × 1500) for recipes, guides and lists. Edit online, add your photos and your website.',
    h1: 'Pinterest pin templates',
    lede: 'Tall 2:3 pins, 1000 × 1500, with room for a photo, a clear title and your website.',
    intro: [
      'Recipes, guides, lists, quotes and product pins that stand out in a busy board.',
      'Your website from your brand kit is filled in for you, so every pin leads back to you.',
    ],
    pick: 'mix2',
  },
  {
    slug: 'photo-collage', format: 'ig-post', short: 'Photo collages', word: 'photo collage',
    title: 'Photo Collage Templates for Instagram, Free',
    desc: '{n} free photo collage templates for 2 to 16 photos: grids, stacked strips, slanted, wavy and zigzag collages, a heart, circle or diamond in the middle, polaroids and story collages. Edit online.',
    h1: 'Photo collage templates',
    lede: 'Grids, stacked strips, slanted and wavy cuts, a heart or a circle in the middle, polaroids and story collages for 2 to 16 photos.',
    intro: [
      'Drop your photos in and they fill the frames in order. Then change the collage: more or fewer photos, straight, slanted, wavy or zigzag edges, the shape in the middle, the spacing and the corners, or pick one of its variations.',
      'Every collage works as a post, a story or a carousel photo dump, on a background that can move.',
    ],
    pick: 'collages',
  },
];

/** Questions every page answers (after the page's own). */
export const FAQ = [
  ['Are these templates free?', 'Yes. Every template is free to edit in Hueloop Layouts, and you can export two designs a day for free. Hueloop Pro removes the daily limit.'],
  ['Can I use my own photos, logo and colors?', 'Yes. Drop your photos into the frames, and add your logo, colors and fonts once in the brand kit: every template you pick uses them and fills in your name and handle.'],
  ['Which sizes do the templates come in?', 'Every template fits Instagram posts, squares, stories and reels, TikTok, Facebook, LinkedIn, X, Pinterest pins and YouTube thumbnails. Change the format and the layout rearranges itself, keeping your words and photos.'],
  ['Do I need to install anything?', 'No. Hueloop runs in your browser on a computer, a tablet or a phone. Open a template, edit it and download a picture, a PDF or a video.'],
];
