'use client';
import { useState } from 'react';
import { DraftBar, useDraft } from './drafts';
import { readProfileUpload, prepareProfileDraft } from './profile-images';
import type { Doctor } from './model';
import s from './community.module.css';
import c from './creator.module.css';
type Public = { alias: string; bio: string; avatar?: string; background?: string };
export function ProfileEditor({
  doctor,
  profile,
  save,
  busy,
}: {
  doctor: Doctor;
  profile: Public;
  save: (data: object) => Promise<boolean>;
  busy: boolean;
}) {
  const [form, set] = useState<Record<string, string>>({
    alias: profile.alias,
    bio: profile.bio,
    name: doctor.name,
    hospital: doctor.hospital,
    specialty: doctor.specialty,
    age: String(doctor.age ?? ''),
    gender: doctor.gender || '',
  });
  const [error, fail] = useState(''),
    [reading, wait] = useState(false);
  const draft = useDraft<Record<string, string>>(doctor.profileId, 'profile', '个人资料', set);
  function patch(key: string, value: string) {
    const next = { ...form, [key]: value };
    set(next);
    draft.write(next);
  }
  const fields = (key: string, label: string, maxLength: number, required = false) => (
    <label>
      {label}
      <input
        required={required}
        name={key}
        className={c.input}
        maxLength={maxLength}
        value={form[key]}
        onChange={(e) => patch(key, e.target.value)}
      />
    </label>
  );
  if (!draft.ready) return <p>读取草稿中…</p>;
  return (
    <form
      className={c.form}
      onSubmit={async (e) => {
        e.preventDefault();
        if (!confirm('确定保存个人资料？过去的评论也会更新署名。')) return;
        wait(true);
        fail('');
        try {
          const payload = { ...form };
          // Older drafts stored the original photo. Resize before submitting, too.
          for (const role of ['avatar', 'background'] as const)
            if (payload[role] !== undefined) payload[role] = await prepareProfileDraft(payload[role], role);
          if (await save({ ...payload, identity: doctor.id === 'staff:primary' ? 'staff' : 'doctor' }))
            await draft.clear();
        } catch (err) {
          fail((err as Error).message);
        } finally {
          wait(false);
        }
      }}
    >
      <DraftBar status={draft.status} save={() => draft.write(form, true)} />
      <fieldset disabled={busy || reading} className={c.form}>
        {fields('alias', '个人昵称', 32, true)}
        {fields('bio', '一句话简介', 90)}
        <div className={s.pair}>
          {(['avatar', 'background'] as const).map((k) => {
            const src = form[k] ?? profile[k],
              avatar = k === 'avatar';
            return (
              <div key={k}>
                <label>
                  {avatar ? '头像 · 建议正方形' : '主页背景 · 建议 3200 × 840'}
                  <input
                    className={c.input}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (!file) return;
                      wait(true);
                      fail('');
                      try {
                        patch(k, await readProfileUpload(file, k));
                      } catch (err) {
                        fail((err as Error).message);
                      } finally {
                        wait(false);
                      }
                    }}
                  />
                </label>
                {src && (
                  <>
                    <img
                      style={{
                        width: avatar ? 84 : '100%',
                        height: 84,
                        objectFit: 'cover',
                        borderRadius: avatar ? 50 : 10,
                      }}
                      src={src}
                      alt="更换预览"
                    />
                    <button type="button" onClick={() => patch(k, '')}>
                      恢复默认
                    </button>
                  </>
                )}
              </div>
            );
          })}
        </div>
        <p>头像、背景、昵称和简介公开可见。可选 PNG、JPG 或 WebP，原图每张最多 20 MB；自动优化高清图片，无需手动压缩。请勿上传患者资料。</p>
        {doctor.id !== 'staff:primary' && (
          <details className={c.entry}>
            <summary>完善身份卡（选填，仅本人可见）</summary>
            {fields('name', '姓名', 36)}
            {fields('hospital', '所在医院', 100)}
            {fields('specialty', '所属专科', 48)}
            <label>
              年龄
              <input
                name="age"
                type="number"
                className={c.input}
                min={18}
                max={110}
                value={form.age}
                onChange={(e) => patch('age', e.target.value)}
              />
            </label>
            <label>
              性别
              <select
                name="gender"
                className={c.input}
                value={form.gender}
                onChange={(e) => patch('gender', e.target.value)}
              >
                <option value="">不填写</option>
                <option>女</option>
                <option>男</option>
                <option>其他</option>
              </select>
            </label>
          </details>
        )}
        {error && <p role="alert">{error}</p>}
        <button className={s.primary}>保存个人资料</button>
      </fieldset>
    </form>
  );
}
