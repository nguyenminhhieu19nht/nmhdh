import {describe,it,expect,vi} from 'vitest';
import {reconcileSession,sessionExpired,draftValue} from '../src/session-state';
import {createSession} from '../src/engine';
import type {Question} from '../src/types';
const q={id:'q',type:'choice',choices:[{id:'a'},{id:'b'}],answer:'a'} as Question;
const make=()=>createSession([q],{mode:'exam',title:'Test',shuffleChoices:false,shuffleQuestions:false,minutes:1},1000);
describe('restored sessions',()=>{
 it('repairs unknown IDs, stale choices, invalid answers and clamps position',()=>{const s=make();s.questionIds.push('deleted');s.position=9;s.choiceOrder.q=['old','b'];s.answers={q:'old',deleted:'x'};s.checked=['q'];expect(reconcileSession(s,[q])).toMatchObject({questionIds:['q'],position:0,answers:{},checked:[],choiceOrder:{q:['b','a']}});});
 it('drops empty unavailable catalogs',()=>expect(reconcileSession(make(),[])).toBeNull());
 it('expires exactly at absolute deadline, not after submission',()=>{const s=make();expect(sessionExpired(s,60999)).toBe(false);expect(sessionExpired(s,61000)).toBe(true);s.submittedAt=61000;expect(sessionExpired(s,62000)).toBe(false);});
 it('retains feedback in memory if sessionStorage is blocked',()=>{vi.stubGlobal('sessionStorage',{getItem(){throw Error();},setItem(){throw Error();},removeItem(){throw Error();}});draftValue('test','hello');expect(draftValue('test')).toBe('hello');draftValue('test',null);expect(draftValue('test')).toBe('');vi.unstubAllGlobals();});
});
