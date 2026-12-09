import { createClient } from '@supabase/supabase-js';

// Accepts a bare URL, or a value that was accidentally pasted with extra
// formatting (quotes, whitespace, a Markdown link like "[url](url)"), and
// returns the first http(s) URL found in it.
export function getSupabaseUrl() {
  const raw = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim();
  const match = raw.match(/https?:\/\/[^\s\])"'<>]+/);
  return match ? match[0].replace(/\/+$/, '') : raw;
}

let browserClient = null;

function getClient() {
  if (!browserClient) {
    browserClient = createClient(getSupabaseUrl(), process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  }
  return browserClient;
}

// Created lazily on first use so that importing this module (e.g. while
// Next.js pre-renders pages at build time) never fails on missing or
// malformed configuration.
export const supabase = new Proxy(
  {},
  {
    get(_target, prop) {
      const client = getClient();
      const value = client[prop];
      return typeof value === 'function' ? value.bind(client) : value;
    },
  }
);
