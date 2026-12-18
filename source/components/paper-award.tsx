
import {sitePath} from '@/lib/site-path';
import { ExternalLink, Trophy } from 'lucide-react';
import type { Paper } from '@/lib/papers';
import './paper-award.css';

export function PaperAward({ award }: { award: NonNullable<Paper['award']> }) {
  return <a className="paper-award" href={sitePath(award.url)} target="_blank" rel="noreferrer" aria-label={`${award.label}，查看${award.sourceLabel}`}>
    <Trophy size={16} aria-hidden="true" />
    <span>{award.label}</span>
    <ExternalLink size={12} aria-hidden="true" />
  </a>;
}
