import type {Question,Session} from './types';

/** Reconcile restored IDs/orders with the current catalog, never add unseen questions. */
export function reconcileSession(session:Session|null,questions:Question[]):Session|null {
  if(!session)return null;
  const catalog=new Map(questions.map(q=>[q.id,q]));
  const questionIds=session.questionIds.filter(id=>catalog.has(id));
  if(!questionIds.length)return null;
  const answers:Record<string,string>={};const choiceOrder:Record<string,string[]>={};
  for(const id of questionIds){const q=catalog.get(id)!;const answer=session.answers[id];
    if(q.type==='choice'){
      const ids=q.choices!.map(c=>c.id);const saved=session.choiceOrder[id]||[];
      choiceOrder[id]=[...new Set([...saved.filter(c=>ids.includes(c)),...ids])];
      if(ids.includes(answer))answers[id]=answer;
    }else if(typeof answer==='string'&&Array.from(answer).length<=4)answers[id]=answer;
  }
  return {...session,questionIds,answers,choiceOrder,checked:session.mode==='exam'?[]:session.checked.filter(id=>questionIds.includes(id)&&!!answers[id]),position:Math.max(0,Math.min(session.position,questionIds.length-1))};
}
export function sessionExpired(session:Session|null,now=Date.now()):boolean{return !!session&&!session.submittedAt&&session.deadline!==null&&session.deadline<=now;}
const drafts=new Map<string,string>();
/** Feedback still works in memory when browser storage is unavailable. */
export function draftValue(key:string,value?:string|null):string {
  try{if(value===null)sessionStorage.removeItem(key);else if(value!==undefined)sessionStorage.setItem(key,value);else return sessionStorage.getItem(key)??drafts.get(key)??'';}catch{}
  if(value===null)drafts.delete(key);else if(value!==undefined)drafts.set(key,value);
  return drafts.get(key)??'';
}
