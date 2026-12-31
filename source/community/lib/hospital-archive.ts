import { execFile } from 'node:child_process';
import { check, Invalid } from './community-server';

const repo = process.env.HOSPITAL_ARCHIVE_REPO || '';
const branch = 'hospital/tools';
// The repository, branch, file name and CLI arguments are never supplied by the contributor.
function github(path: string, method = 'GET', body?: object): Promise<any> {
  return new Promise((resolve, reject) => {
    const child = execFile(
      'gh',
      [
        'api',
        '--hostname',
        'github.com',
        '--method',
        method,
        'repos/' + repo + path,
        ...(body ? ['--input', '-'] : []),
      ],
      { windowsHide: true, timeout: 25000, maxBuffer: 24000000 },
      (err, out) => {
        if (err)
          return reject(
            new Invalid('GitHub 同步失败。请检查开发机的 GitHub CLI 登录、网络和仓库写入权限后重试。'),
          );
        try {
          resolve(JSON.parse(out));
        } catch {
          reject(new Invalid('未能确认 GitHub 写入结果，请重试。'));
        }
      },
    );
    child.stdin?.on('error', () => {});
    child.stdin?.end(body ? JSON.stringify(body) : undefined);
  });
}
export async function archive(
  id: string,
  version: number,
  html: string,
  artifact: 'index.html' | 'work.json' | 'video.mp4' = 'index.html',
) {
  check(/^[a-f0-9-]{36}$/.test(id) && Number.isSafeInteger(version) && version > 0, '无效版本。');
  check(!process.env.RENDER && process.env.HOSPITAL_HOSTED !== 'true' && /^[a-zA-Z0-9_-]+\/[a-zA-Z0-9_.-]+$/.test(repo), '未启用本地归档。');
  const info = await github('');
  check(
    info.private === true &&
      info.full_name === repo &&
      info.default_branch !== branch &&
      !info.has_pages &&
      (await github('/actions/permissions')).enabled === false,
    '请确认目标是关闭 Pages 和 Actions 的山甲私有开发库。',
  );
  const refs = await github('/git/matching-refs/heads/' + branch);
  if (!refs.some((r: { ref: string }) => r.ref === 'refs/heads/' + branch)) {
    const base = await github('/git/ref/heads/hospital/dev');
    await github('/git/refs', 'POST', { ref: 'refs/heads/' + branch, sha: base.object.sha });
  }
  const path = '/contents/community-tools/' + id + '/v' + version + '/' + artifact;
  const content = Buffer.from(html, artifact === 'video.mp4' ? 'base64' : 'utf8').toString('base64');
  let sha;
  try {
    const created = await github(path, 'PUT', {
      message: 'Archive reviewed hospital tool ' + id + ' v' + version,
      branch,
      content,
    });
    sha = created.content.sha;
  } catch (error) {
    // A successful write may have lost its acknowledgement. Never overwrite another file.
    const existing = await github(path + '?ref=' + encodeURIComponent(branch));
    const blob = existing.content ? existing : await github('/git/blobs/' + existing.sha);
    if (blob.content?.replace(/\s/g, '') !== content) throw error;
    sha = existing.sha;
  }
  check(typeof sha === 'string' && /^[0-9a-f]{40,64}$/.test(sha), '请重试确认文件同步结果。');
  return sha;
}
