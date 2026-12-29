// Shared schema.org objects. Stable @ids let per-page blocks reference these and merge cleanly.
const SITE = 'https://www.my4mlife.com';
export const ORG_ID = `${SITE}/#organization`;
export const WEBSITE_ID = `${SITE}/#website`;
export const PERSON_ID = `${SITE}/#drtj`;

export const organization = {
  '@type': 'Organization',
  '@id': ORG_ID,
  name: 'My4MLife',
  legalName: 'My4MLIFE LLC',
  url: SITE,
  logo: `${SITE}/logos/emblem/emblem.png`,
};

export const website = {
  '@type': 'WebSite',
  '@id': WEBSITE_ID,
  name: 'My4MLife',
  url: SITE,
  publisher: { '@id': ORG_ID },
};

export const siteGraph = { '@context': 'https://schema.org', '@graph': [organization, website] };

export const person = {
  '@type': 'Person',
  '@id': PERSON_ID,
  name: 'Dr. TJ Mundheim',
  url: `${SITE}/about`,
  sameAs: [
    'https://www.linkedin.com/in/drtjmundheim/',
    'https://www.instagram.com/drtjmundheim/',
    'https://www.facebook.com/tj.mundheim',
  ],
  worksFor: { '@id': ORG_ID },
};

export const personSchema = { '@context': 'https://schema.org', ...person };

export function bookSchema(b: { name: string; image: string; amazonId: string; alternateName?: string }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Book',
    name: b.name,
    ...(b.alternateName ? { alternateName: b.alternateName } : {}),
    author: { '@type': 'Person', '@id': PERSON_ID, name: 'Dr. TJ Mundheim', url: `${SITE}/about` },
    image: `${SITE}${b.image}`,
    url: `https://www.amazon.com/dp/${b.amazonId}`,
  };
}
