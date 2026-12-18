'use client';
import {useEffect,useRef,type ReactNode} from 'react';
import {X} from 'lucide-react';
export function ReaderDialog({title,description,onClose,children}:{title:string;description:string;onClose:()=>void;children:ReactNode}){
  const dialog=useRef<HTMLDialogElement>(null);
  useEffect(()=>{const node=dialog.current;if(!node)return;node.showModal();return()=>{if(node.open)node.close();};},[]);
  return <dialog className="reader-dialog" ref={dialog} aria-labelledby="reader-dialog-title" aria-describedby="reader-dialog-description" onCancel={event=>{event.preventDefault();onClose();}}><header><div><h2 id="reader-dialog-title">{title}</h2><p id="reader-dialog-description">{description}</p></div><button type="button" className="reader-icon" aria-label="关闭窗口" onClick={onClose}><X size={19}/></button></header>{children}</dialog>;
}
