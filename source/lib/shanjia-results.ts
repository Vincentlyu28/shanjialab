/** Public results contain published scores and observations only. */
export type ShanjiaSide='2C'|'2D';
export type ShanjiaSpecialty='heart'|'oral';
export interface ShanjiaSpecialtyResult{clinical:number;technical:number;clinical_rank:number;technical_rank:number}
export interface ShanjiaProduct{id:string;name:string;clinical:number;technical:number;total:number;time_mean:number;time_n:number;clinical_rank:number;technical_rank:number;total_rank:number;heart:ShanjiaSpecialtyResult;oral:ShanjiaSpecialtyResult}
export interface ShanjiaTrackResults{modelCount:number;caseCount:number;roundCount:number;products:ShanjiaProduct[]}
export interface ShanjiaResults{period:string;tracks:Record<ShanjiaSide,ShanjiaTrackResults>}
export interface ShanjiaObservation{sample_id:string;id:string;specialty:string;run:string;sampling_batch:string;final_1A:'Pass'|'Fail';final_1B:'Pass'|'Fail';reviewed:boolean;formal_total:number}
export interface ShanjiaPublicAnswer{sample_id:string;track:ShanjiaSide;product_id:string;specialty:string;run:string;prompt_preview:string;answer_preview:string}
