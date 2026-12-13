'use client';

import { useState } from 'react';

function domainOf(website: string | null | undefined) {
  if (!website) return null;
  try {
    return new URL(website.startsWith('http') ? website : `https://${website}`).hostname.replace(/^www\./, '');
  } catch {
    return null;
  }
}

/**
 * Company logo: the saved logo if there is one, else the icon published on the company's website,
 * else a monogram. Falls through to the next option when an image fails to load.
 */
export default function Logo({
  name,
  logoUrl,
  website,
  size,
}: {
  name: string;
  logoUrl?: string | null;
  website?: string | null;
  size?: 'lg';
}) {
  const domain = domainOf(website);
  const sources = [logoUrl, domain && `https://www.google.com/s2/favicons?domain=${domain}&sz=128`].filter(Boolean) as string[];
  const [i, setI] = useState(0);
  const cls = `logo${size === 'lg' ? ' lg' : ''}`;
  if (i >= sources.length) return <span className={cls} aria-hidden="true">{name.slice(0, 1)}</span>;
  return <img src={sources[i]} alt="" className={cls} loading="lazy" onError={() => setI(i + 1)} />;
}
