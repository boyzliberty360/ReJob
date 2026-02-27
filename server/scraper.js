const fetch = require('node-fetch');
const cheerio = require('cheerio');

// This is a tiny starter aggregator. It returns sample data and can be
// extended to fetch/parse real job boards. For legal/safety reasons we
// keep the default implementation using curated sample jobs.

async function fetchRemoteExample(url) {
  try {
    const res = await fetch(url, { timeout: 5000 });
    const text = await res.text();
    const $ = cheerio.load(text);
    // Example parsing -- sites differ widely. This is a placeholder.
    const list = [];
    $('a').slice(0, 5).each((i, el) => {
      const title = $(el).text().trim() || `Remote job ${i}`;
      const href = $(el).attr('href');
      list.push({ id: `remote-${i}`, title, company: 'Remote', location: 'Abuja', source: url, url: href || url, posted_at: new Date().toISOString() });
    });
    return list;
  } catch (err) {
    return [];
  }
}

module.exports.getJobs = async function getJobs({ location = 'Abuja', keyword = '' } = {}) {
  // Sample curated dataset for quick API responses
  const samples = [
    { id: 's1', title: 'Frontend Developer (React)', company: 'Naija Devs', location: 'Abuja', source: 'sample', url: '', posted_at: '2026-02-20' },
    { id: 's2', title: 'UI/UX Designer', company: 'DesignWorks', location: 'Abuja', source: 'sample', url: '', posted_at: '2026-02-21' },
    { id: 's3', title: 'Backend Developer (Node.js)', company: 'APISolutions', location: 'Lagos', source: 'sample', url: '', posted_at: '2026-02-22' },
    { id: 's4', title: 'Mobile Engineer (React Native)', company: 'AppHouse', location: 'Abuja', source: 'sample', url: '', posted_at: '2026-02-23' },
    { id: 's5', title: 'Technical Writer', company: 'DocsCo', location: 'Abuja', source: 'sample', url: '', posted_at: '2026-02-24' },
  ];

  // Optionally attempt to scrape a public job board if environment enables it
  const enableScrape = process.env.ENABLE_SCRAPE === '1';
  let remote = [];
  if (enableScrape) {
    // Example: try to grab some links from a public page -- replace with real boards
    remote = await fetchRemoteExample('https://example.com');
  }

  const combined = [...samples, ...remote];

  // Apply lightweight filtering
  const keywordLower = String(keyword || '').toLowerCase();
  const locationLower = String(location || '').toLowerCase();

  return combined.filter(j => j.title.toLowerCase().includes(keywordLower) && j.location.toLowerCase().includes(locationLower));
};
