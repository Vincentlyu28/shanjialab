export const originalSources: Record<string,string> = {
  "healthbench-professional": "https://openai.com/index/making-chatgpt-better-for-clinicians/",
  "oaip-healthcare-ai-sandbox-2026": "https://ai.utah.gov/",
  "flu-risk-communication-2026": "https://www.nature.com/articles/s41562-026-02603-4"
};
// Keep external source substitutions for images and downloads not included in the public build.
export function sitePath<T>(value:T):T {
  if(typeof value !== 'string' || !/^\/(?!\/)/.test(value)) return value;
  const id=value.split('/')[3];
  if(value.startsWith('/papers/assets/') && Object.hasOwn(originalSources,id)) return originalSources[id] as T;
  return value;
}
