// ─────────────────────────────────────────────────────────────────────────────
// BenchAtlas — AI News Sources
// Public RSS / Atom / JSON feeds aggregated into the /news page.
// Add a source here and it shows up automatically; a failing feed is skipped.
// ─────────────────────────────────────────────────────────────────────────────

export type NewsCategory = 'lab' | 'research' | 'media' | 'community';

export interface NewsSource {
  id: string;
  name: string;
  url: string;
  homepage: string;
  category: NewsCategory;
  format: 'rss' | 'hf-daily-papers';
  /** Max items to keep from this feed (high-volume feeds like arXiv are capped). */
  limit?: number;
  region?: string;
}

export const NEWS_CATEGORY_LABELS: Record<NewsCategory, string> = {
  lab: 'Frontier labs',
  research: 'Research papers',
  media: 'News',
  community: 'Researchers & community',
};

export const NEWS_SOURCES: NewsSource[] = [
  // ── Frontier & industry labs ──────────────────────────────────────────────
  { id: 'openai',      name: 'OpenAI',             category: 'lab', format: 'rss', url: 'https://openai.com/news/rss.xml',                         homepage: 'https://openai.com/news', region: 'US' },
  { id: 'deepmind',    name: 'Google DeepMind',    category: 'lab', format: 'rss', url: 'https://deepmind.google/blog/rss.xml',                    homepage: 'https://deepmind.google/discover/blog/', region: 'UK' },
  { id: 'google-ai',   name: 'Google AI',          category: 'lab', format: 'rss', url: 'https://blog.google/technology/ai/rss/',                  homepage: 'https://blog.google/technology/ai/', region: 'US' },
  { id: 'google-res',  name: 'Google Research',    category: 'lab', format: 'rss', url: 'https://research.google/blog/rss/',                       homepage: 'https://research.google/blog/', region: 'US' },
  { id: 'msr',         name: 'Microsoft Research', category: 'lab', format: 'rss', url: 'https://www.microsoft.com/en-us/research/feed/',          homepage: 'https://www.microsoft.com/en-us/research/blog/', region: 'US' },
  { id: 'huggingface', name: 'Hugging Face',       category: 'lab', format: 'rss', url: 'https://huggingface.co/blog/feed.xml',                    homepage: 'https://huggingface.co/blog', region: 'FR/US' },
  { id: 'nvidia',      name: 'NVIDIA',             category: 'lab', format: 'rss', url: 'https://blogs.nvidia.com/feed/',                          homepage: 'https://blogs.nvidia.com/', region: 'US', limit: 12 },
  { id: 'aws-ml',      name: 'AWS Machine Learning', category: 'lab', format: 'rss', url: 'https://aws.amazon.com/blogs/machine-learning/feed/',   homepage: 'https://aws.amazon.com/blogs/machine-learning/', region: 'US', limit: 10 },
  { id: 'bair',        name: 'Berkeley AI Research', category: 'lab', format: 'rss', url: 'https://bair.berkeley.edu/blog/feed.xml',               homepage: 'https://bair.berkeley.edu/blog/', region: 'US' },

  // ── Research papers ───────────────────────────────────────────────────────
  { id: 'hf-papers',   name: 'HF Daily Papers',    category: 'research', format: 'hf-daily-papers', url: 'https://huggingface.co/api/daily_papers', homepage: 'https://huggingface.co/papers', limit: 30 },
  { id: 'arxiv-cl',    name: 'arXiv cs.CL',        category: 'research', format: 'rss', url: 'https://rss.arxiv.org/rss/cs.CL',            homepage: 'https://arxiv.org/list/cs.CL/recent', limit: 15 },
  { id: 'arxiv-ai',    name: 'arXiv cs.AI',        category: 'research', format: 'rss', url: 'https://rss.arxiv.org/rss/cs.AI',            homepage: 'https://arxiv.org/list/cs.AI/recent', limit: 15 },
  { id: 'arxiv-lg',    name: 'arXiv cs.LG',        category: 'research', format: 'rss', url: 'https://rss.arxiv.org/rss/cs.LG',            homepage: 'https://arxiv.org/list/cs.LG/recent', limit: 10 },

  // ── News outlets ──────────────────────────────────────────────────────────
  { id: 'techcrunch',  name: 'TechCrunch',         category: 'media', format: 'rss', url: 'https://techcrunch.com/category/artificial-intelligence/feed/', homepage: 'https://techcrunch.com/category/artificial-intelligence/', region: 'US' },
  { id: 'verge',       name: 'The Verge',          category: 'media', format: 'rss', url: 'https://www.theverge.com/rss/ai-artificial-intelligence/index.xml', homepage: 'https://www.theverge.com/ai-artificial-intelligence', region: 'US' },
  { id: 'wired',       name: 'WIRED',              category: 'media', format: 'rss', url: 'https://www.wired.com/feed/tag/ai/latest/rss',  homepage: 'https://www.wired.com/tag/artificial-intelligence/', region: 'US' },
  { id: 'decoder',     name: 'The Decoder',        category: 'media', format: 'rss', url: 'https://the-decoder.com/feed/',                 homepage: 'https://the-decoder.com/', region: 'DE' },
  { id: 'aim',         name: 'Analytics India Magazine', category: 'media', format: 'rss', url: 'https://analyticsindiamag.com/feed', homepage: 'https://analyticsindiamag.com/', region: 'IN', limit: 12 },
  { id: 'ars',         name: 'Ars Technica',       category: 'media', format: 'rss', url: 'https://arstechnica.com/ai/feed/',              homepage: 'https://arstechnica.com/ai/', region: 'US' },
  { id: 'mit-tr',      name: 'MIT Technology Review', category: 'media', format: 'rss', url: 'https://www.technologyreview.com/topic/artificial-intelligence/feed', homepage: 'https://www.technologyreview.com/topic/artificial-intelligence/', region: 'US' },
  { id: 'mit-news',    name: 'MIT News',           category: 'media', format: 'rss', url: 'https://news.mit.edu/rss/topic/artificial-intelligence2', homepage: 'https://news.mit.edu/topic/artificial-intelligence2', region: 'US' },
  { id: 'guardian',    name: 'The Guardian',       category: 'media', format: 'rss', url: 'https://www.theguardian.com/technology/artificialintelligenceai/rss', homepage: 'https://www.theguardian.com/technology/artificialintelligenceai', region: 'UK' },

  // ── Researchers, newsletters & community ──────────────────────────────────
  { id: 'simonw',      name: 'Simon Willison',     category: 'community', format: 'rss', url: 'https://simonwillison.net/atom/everything/', homepage: 'https://simonwillison.net/', limit: 10 },
  { id: 'importai',    name: 'Import AI (Jack Clark)', category: 'community', format: 'rss', url: 'https://importai.substack.com/feed',     homepage: 'https://importai.substack.com/' },
  { id: 'raschka',     name: 'Sebastian Raschka',  category: 'community', format: 'rss', url: 'https://magazine.sebastianraschka.com/feed', homepage: 'https://magazine.sebastianraschka.com/' },
  { id: 'lilianweng',  name: "Lilian Weng (Lil'Log)", category: 'community', format: 'rss', url: 'https://lilianweng.github.io/index.xml', homepage: 'https://lilianweng.github.io/' },
  { id: 'hn',          name: 'Hacker News',        category: 'community', format: 'rss', url: 'https://hnrss.org/newest?q=LLM&points=100', homepage: 'https://news.ycombinator.com/', limit: 15 },
];
