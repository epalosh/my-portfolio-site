import { llmsTxt } from '@/lib/seo/profile';

/* /llms.txt: the page as plain text for AI readers. No request data is read, so it is prerendered at build. */
export function GET() {
  return new Response(llmsTxt(), { headers: { 'content-type': 'text/plain; charset=utf-8' } });
}
