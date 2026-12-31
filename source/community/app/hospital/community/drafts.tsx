'use client';
import { useEffect, useRef, useState } from 'react';
import { type Doctor } from './model';
import { useDoctor } from './display';
import { Frame } from './frame';
import s from './community.module.css';
type RecordData = { key: string; owner: string; label: string; link: string; time: number; value: unknown };
let connection: Promise<IDBDatabase> | undefined;
function open() {
  return (connection ??= new Promise((resolve, reject) => {
    const op = indexedDB.open('sj-doctor-drafts', 1);
    op.onupgradeneeded = () => {
      op.result.createObjectStore('entries', { keyPath: 'key' }).createIndex('owner', 'owner');
    };
    op.onsuccess = () => resolve(op.result);
    op.onerror = () => reject(op.error);
  }));
}
function transact<T>(db: IDBDatabase, run: (store: IDBObjectStore) => IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction('entries', 'readwrite');
    const op = run(tx.objectStore('entries'));
    tx.oncomplete = () => resolve(op.result);
    tx.onabort = () => reject(tx.error);
  });
}
export function useDraft<T>(owner: string, slot: string, label: string, restore: (val: T) => void) {
  const key = owner + '|' + slot;
  const [status, tell] = useState(''),
    [loaded, set] = useState('');
  const save = useRef<(value: T, immediate: boolean) => void>(() => {});
  const discard = useRef<() => Promise<void>>(async () => {});
  const last = useRef(label);
  last.current = label;
  useEffect(() => {
    if (!owner || !slot) return;
    const link = location.pathname + location.search + location.hash;
    let active = true,
      flush = () => {},
      timer: ReturnType<typeof setTimeout>;
    const failed = () => {
      if (active) tell('浏览器无法保存草稿，请检查存储空间和权限。');
    };
    open()
      .then(async (db) => {
        const row: RecordData = await transact(db, (s) => s.get(key));
        if (!active) return;
        if (row) {
          restore(row.value as T);
          tell('已恢复上次草稿');
        } else tell('自动保存到此浏览器');
        let pending: T | undefined;
        flush = () => {
          clearTimeout(timer);
          if (!pending) return;
          const data: RecordData = {
            owner,
            key,
            label: last.current,
            link,
            time: Date.now(),
            value: pending,
          };
          pending = undefined;
          void transact(db, (s) => s.put(data))
            .then(() => {
              if (active && !pending) tell('草稿已保存 · ' + new Date(data.time).toLocaleTimeString('zh-CN'));
            })
            .catch(failed);
        };
        save.current = (value, immediate) => {
          pending = value;
          clearTimeout(timer);
          tell('保存中…');
          if (immediate) flush();
          else timer = setTimeout(flush, 300);
        };
        discard.current = async () => {
          pending = undefined;
          clearTimeout(timer);
          await transact(db, (s) => s.delete(key)).catch(failed);
        };
        set(key);
      })
      .catch(() => {
        if (active) {
          failed();
          set(key);
        }
      });
    const hide = () => {
      if (document.hidden) flush();
    };
    const leave = () => flush();
    document.addEventListener('visibilitychange', hide);
    window.addEventListener('pagehide', leave);
    return () => {
      active = false;
      flush();
      save.current = () => {};
      discard.current = async () => {};
      document.removeEventListener('visibilitychange', hide);
      window.removeEventListener('pagehide', leave);
    };
  }, [owner, slot]);
  return {
    ready: loaded === key,
    status,
    write: (v: T, now = false) => save.current(v, now),
    clear: () => discard.current(),
  };
}
export function DraftBar({ status, save }: { status: string; save: () => void }) {
  return (
    <div className={s.line}>
      <small role="status">{status}</small>
      <button type="button" onClick={save}>
        保存草稿
      </button>
      <a href="/hospital/drafts/">草稿箱 ↗</a>
    </div>
  );
}
export function EditorGate({ children }: { children: (d: Doctor) => React.ReactNode }) {
  const { doctor, error } = useDoctor();
  useEffect(() => {
    if (doctor === null)
      location.replace(
        '/hospital/join/?next=' + encodeURIComponent(location.pathname + location.search) + '#register',
      );
  }, [doctor]);
  return doctor ? (
    <div key={doctor.profileId}>{children(doctor)}</div>
  ) : (
    <Frame title="">
      <p>{error || '正在确认账号…'}</p>
    </Frame>
  );
}
export function DraftBox() {
  const { doctor, error } = useDoctor();
  const [rows, set] = useState<RecordData[]>(),
    [note, tell] = useState('');
  useEffect(() => {
    let live = true;
    if (doctor)
      open()
        .then((db) => transact(db, (s) => s.index('owner').getAll(doctor.profileId)))
        .then((list) => {
          if (live) set(list.sort((a, b) => b.time - a.time));
        })
        .catch(() => tell('无法读取此浏览器的草稿'));
    return () => {
      live = false;
    };
  }, [doctor?.profileId]);
  return (
    <Frame title="草稿箱">
      <p className={s.lead}>
        草稿仅保存在当前设备的此浏览器，清除网站数据会一并删除。共用电脑请在完成后删除草稿。
      </p>
      <section className={s.history}>
        {(note || error) && <p role="alert">{note || error}</p>}
        {doctor === null ? (
          <a href="/hospital/join/">请登录后查看</a>
        ) : (
          doctor &&
          rows
            ?.filter((r) => r.owner === doctor.profileId)
            .map((r) => (
              <div className={s.line} key={r.key}>
                <a href={r.link}>{r.label} · 继续编辑</a>
                <small>{new Date(r.time).toLocaleString('zh-CN')}</small>
                <button
                  onClick={async () => {
                    if (!confirm('确定删除这份草稿？')) return;
                    try {
                      await transact(await open(), (s) => s.delete(r.key));
                      set((old) => old?.filter((x) => x.key !== r.key));
                    } catch {
                      tell('删除失败');
                    }
                  }}
                >
                  删除
                </button>
              </div>
            ))
        )}
        {rows?.length === 0 && <p>暂无草稿。编辑个人资料或作品时会自动保存。</p>}
        <a href="/hospital/profile/">我的主页</a>
      </section>
    </Frame>
  );
}
export function readUpload(f: File, video = false) {
  return new Promise<string>((resolve, reject) => {
    if (
      video
        ? f.type !== 'video/mp4' || f.size > 12000000
        : !['image/png', 'image/jpeg', 'image/webp'].includes(f.type) || f.size > 2500000
    )
      return reject(
        Error(video ? '请选择不超过 12 MB 的 MP4。' : '请选择不超过 2.5 MB 的 PNG、JPG 或 WebP。'),
      );
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(Error('读取失败，请重新选择。'));
    reader.readAsDataURL(f);
  });
}
