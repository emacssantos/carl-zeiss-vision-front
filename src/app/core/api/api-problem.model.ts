export interface ApiProblem {
  status: number;
  title?: string;
  detail: string;
  extensions?: { code?: number | string; errorCode?: string; [key: string]: unknown };
}