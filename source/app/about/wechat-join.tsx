'use client';

import {useRef,useState} from 'react';
import {ArrowRight,Check,Copy,Download,ScanLine,X} from 'lucide-react';

const note='山甲医生';
const qr='/assets/vincent-wechat.webp';

export function WeChatJoin({locale,label}:{locale:'zh'|'en';label:string}){
  const en=locale==='en';
  const trigger=useRef<HTMLButtonElement>(null), dialog=useRef<HTMLDialogElement>(null), input=useRef<HTMLInputElement>(null);
  const [state,setState]=useState<'idle'|'done'|'manual'>('idle');
  const [opened,setOpened]=useState(false);
  async function copy(){
    try{await navigator.clipboard.writeText(note);setState('done')}
    catch{input.current?.focus();input.current?.select();setState('manual')}
  }
  return <>
    <button type="button" ref={trigger} className="sj-about-button" aria-haspopup="dialog" onClick={()=>{setState('idle');setOpened(true);dialog.current?.showModal();}}>{label}<ArrowRight size={17} aria-hidden="true"/></button>
    <dialog ref={dialog} className="sj-about-wechat" aria-labelledby="sj-about-wechat-title" aria-describedby="sj-about-wechat-help"
      onClose={()=>trigger.current?.focus({preventScroll:true})} onClick={e=>{if(e.target===e.currentTarget)e.currentTarget.close()}}>
      <div className="sj-about-wechat-body">
        <header className="sj-about-wechat-head">
          <button autoFocus type="button" className="sj-about-wechat-close" onClick={()=>dialog.current?.close()} aria-label={en?'Close':'关闭'}><X size={20} aria-hidden="true"/></button>
          <span className="sj-about-wechat-emblem" aria-hidden="true"><ScanLine size={23} strokeWidth={1.7}/></span>
          <p className="sj-about-kicker">PANGOLINLAB / COMMUNITY</p>
          <h2 id="sj-about-wechat-title">{en?'Become a Pangolin Lab collaborator':'成为山甲医生'}</h2>
          <p id="sj-about-wechat-help">{en?'Add Vincent on WeChat to help shape healthcare AI evaluations.':'添加吕坤微信，一起用临床问题检验医疗 AI。'}</p>
        </header>
        <div className="sj-about-wechat-steps">
          <section className="sj-about-wechat-step" aria-labelledby="sj-about-wechat-note-title">
            <span className="sj-about-step-no" aria-hidden="true">01</span>
            <h3 id="sj-about-wechat-note-title">{en?'Copy the note':'先复制备注'}</h3>
            <label htmlFor="sj-about-verification">{en?'Required when sending the friend request':'发送好友申请时填写'}</label>
            <div className="sj-about-copy-row"><input id="sj-about-verification" value={note} readOnly ref={input} onFocus={e=>e.currentTarget.select()}/>
              <button type="button" onClick={copy}>{state==='done'?<Check size={15} aria-hidden="true"/>:<Copy size={15} aria-hidden="true"/>}{state==='done'?(en?'Copied':'已复制'):(en?'Copy note':'复制备注')}</button>
            </div>
            <p className="sj-about-copy-status" role="status">{state==='done'?(en?'Copied: 山甲医生.':'已复制「山甲医生」。'):state==='manual'?(en?'The note is selected. Copy it manually.':'已选中备注，请手动复制。'):''}</p>
          </section>
          <section className="sj-about-wechat-step sj-about-wechat-scan" aria-labelledby="sj-about-wechat-scan-title">
            <span className="sj-about-step-no" aria-hidden="true">02</span>
            <h3 id="sj-about-wechat-scan-title">{en?'Scan in WeChat':'再扫码添加'}</h3>
            <div className="sj-about-qr-tile">{opened&&<img className="sj-about-code" src={qr} alt={en?'Vincent Lyu’s WeChat QR code':'吕坤的微信二维码'} width="148" height="189"/>}</div>
            <a className="sj-about-qr-save" href={qr} download="山甲医生-微信二维码.webp"><Download size={15} aria-hidden="true"/>{en?'Save QR code':'保存二维码'}</a>
          </section>
        </div>
        <p className="sj-about-qr-tip">{en?'On your phone, save the image and scan it from your album in WeChat.':'用手机浏览？保存图片后，在微信「扫一扫」里从相册识别。'}</p>
      </div>
    </dialog>
  </>;
}
