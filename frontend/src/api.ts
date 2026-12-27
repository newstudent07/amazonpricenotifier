export type WatchStatus = "watching" | "notified" | "error" | "pending";

export interface Watch {
  id: number;
  email: string;
  product_url: string;
  store?: string;
  title: string | null;
  target_price: number;
  currency?: string;
  last_price: number | null;
  status: WatchStatus;
  last_checked_at?: string | null;
  last_error?: string | null;
}

export interface CreateWatchInput {
  email: string;
  product_url: string;
  target_price: number;
}

interface ApiErrorBody {
  error?: string;
  message?: string;
}

async function parseErrorMessage(response: Response): Promise<string> {
  try {
    const data = (await response.json()) as ApiErrorBody;
    return data.error || data.message || `Request failed (${response.status})`;
  } catch {
    return `Request failed (${response.status})`;
  }
}

export async function createWatch(input: CreateWatchInput): Promise<Watch> {
  const response = await fetch("/api/watches", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }

  return (await response.json()) as Watch;
}

export async function getWatchesByEmail(email: string): Promise<Watch[]> {
  const query = new URLSearchParams({ email });
  const response = await fetch(`/api/watches?${query.toString()}`);

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }

  const data = (await response.json()) as Watch[] | { watches: Watch[] };
  return Array.isArray(data) ? data : data.watches;
}
