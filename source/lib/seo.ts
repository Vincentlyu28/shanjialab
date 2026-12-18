// Public identity shared by metadata, structured data and the sitemap.
export const SITE_ORIGIN = 'https://www.shanjialab.com';
export const SITE_NAME = '山甲实验室 · Shanjia Lab';
export const SITE_DESCRIPTION = '山甲实验室（Shanjia Lab）是独立医疗AI测评与研究平台，实时发布前沿模型和垂直产品在医患诊疗、医药营销的测评结果。我们帮助药企做好AI搜索营销，也期待提升医疗AGI诊疗能力。';
export const siteUrl = (path: string) => new URL(path, SITE_ORIGIN).href;
