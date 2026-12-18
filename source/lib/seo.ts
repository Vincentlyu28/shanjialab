// Public identity shared by metadata, structured data and the sitemap.
export const SITE_ORIGIN = 'https://www.shanjialab.com';
export const SITE_NAME = '山甲实验室 · Pangolin Lab';
export const SITE_DESCRIPTION = '山甲实验室（Pangolin Lab）是独立医疗 AI 测评与研究平台，发布患者端、医生端产品测评、排行榜、企业志与论文研读。Independent healthcare AI evaluation and research.';
export const siteUrl = (path: string) => new URL(path, SITE_ORIGIN).href;
