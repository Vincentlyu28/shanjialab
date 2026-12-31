export const agreementVersion = '1.3';
export const specialties = [
  '医学形态学',
  '病理科',
  '跨专科',
  '口腔科',
  '心内科',
  '急诊科',
  '重症医学',
  '皮肤科',
  '眼科',
  '神经内科',
  '精神科',
  '影像科',
  '儿科',
  '新生儿科',
  '全科',
  '内科',
  '其他',
];
export const fields = {
  url: ['工具网址', 500],
  name: ['工具名称', 48],
  author: ['公开署名', 48],
  title: ['一句话定位', 64],
  desc: ['功能介绍', 360],
  safety: ['数据处理与使用限制', 300],
} as const;
export type Submission = Record<keyof typeof fields, string> & {
  medium?: 'post' | 'video';
  kind: string;
  specialty: string;
  image: string;
  source?: 'file' | 'web';
  coverMode?: 'auto' | 'custom';
  html?: string;
  id?: string;
  version?: number;
  archived?: boolean;
  archivable?: boolean;
  creatorId?: string;
  creatorAlias?: string;
  legacy?: boolean;
  customKind?: string;
  customSpecialty?: string;
};
export type Entry = Submission & {
  id: string;
  version: number;
  status: 'pending' | 'approved' | 'returned' | 'withdrawn' | 'replaced';
  stats?: Stats;
  reason?: string;
  created: number;
  self?: boolean;
};
export const blank: Submission = {
  url: '',
  name: '',
  author: '',
  title: '',
  desc: '',
  kind: '',
  specialty: '',
  safety: '',
  image: '',
};
export type Doctor = {
  id: string;
  email: string;
  name: string;
  alias: string;
  hospital: string;
  profileId: string;
  specialty: string;
  age: number | null;
  gender: string | null;
  created: number;
};
export type Stats = {
  counts: Record<string, number>;
  active: string[];
  comments: { profileId?: string; id: string; alias: string; body: string; created: number }[];
};
export const fileAgreement = 'file-1.0';
export const labels = {
  views: '浏览',
  clicks: '工具打开',
  follows: '作者粉丝',
  comments: '评论',
  shares: '分享',
  hearts: '喜欢',
  likes: '点赞',
  saves: '收藏',
};
export const statuses = {
  pending: '待审核',
  approved: '已展示',
  returned: '已退回',
  withdrawn: '已撤回',
  replaced: '历史版本',
};
export async function request(action: string, data: object = {}) {
  const response = await fetch('/api/hospital/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, ...data }),
    cache: 'no-store',
  });
  const result = await response.json().catch(() => ({ error: '服务不可用，请重试。' }));
  if (!response.ok || result.error) throw Error(result.error || '请求失败');
  return result;
}
