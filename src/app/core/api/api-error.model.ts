/** Normalized API error surfaced by ApiService when a request fails. */
export interface ApiError {
  status: number;
  errorCode: string;
  message: string;
  operation: string;
}
