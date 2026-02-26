import 'react-native-url-polyfill/auto';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import axios from 'axios';
import type { Database } from '@/types/supabase';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

/**
 * Custom fetch using axios. Supabase auth on React Native Android can fail with
 * "Network request failed" when using the default fetch (whatwg-fetch polyfill).
 * Using axios avoids that and uses the native networking stack.
 */
async function customFetch(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
  const method = (init?.method ?? 'GET').toUpperCase();
  const headers: Record<string, string> = {};
  if (init?.headers) {
    const h = init.headers instanceof Headers ? init.headers : new Headers(init.headers);
    h.forEach((value, key) => {
      headers[key] = value;
    });
  }
  try {
    const result = await axios({
      url,
      method,
      headers,
      data: init?.body !== undefined ? init.body : undefined,
      validateStatus: () => true,
      responseType: 'text',
    });
    const responseBody =
      typeof result.data === 'object' && result.data !== null
        ? JSON.stringify(result.data)
        : String(result.data ?? '');
    const responseHeaders = new Headers();
    if (result.headers && typeof result.headers === 'object') {
      Object.entries(result.headers).forEach(([key, value]) => {
        if (value != null) responseHeaders.append(key, String(value));
      });
    }
    return new Response(responseBody, {
      status: result.status,
      statusText: result.statusText ?? '',
      headers: responseHeaders,
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Network request failed' }),
      { status: 0, statusText: 'Network request failed' }
    );
  }
}

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  global: { fetch: customFetch },
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
