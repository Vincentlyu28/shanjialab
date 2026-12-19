'use client';

import {useState} from 'react';
import CuratedTools from './v4/CuratedTools';

export default function HospitalDirectory(){
  const [q,setQ]=useState('');
  return <CuratedTools q={q} setQ={setQ}/>;
}
