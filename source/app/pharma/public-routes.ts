import {medicines} from '@/lib/pharma-catalog';
import {modules} from './shared';
export const pharmaSlugs=[...modules,...medicines.map(d=>d.slug),'search'];
export const pharmaPublicPaths=['/pharma/',...pharmaSlugs.filter(x=>x!=='search').map(x=>'/pharma/'+x+'/')];
