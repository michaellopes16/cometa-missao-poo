'use client';
import { useI18n } from './LanguageProvider';
export default function SubjectPicker({choices,selected,onChange}:{choices:{name:string;count?:number}[];selected?:string[];onChange:(value:string[]|undefined)=>void}){
 const {t}=useI18n();
 const names=choices.map(c=>c.name),current=selected??names;
 return <fieldset className="subject-picker"><legend>{t('Assuntos desta partida')}</legend><p>{t('Escolha os assuntos antes de iniciar. Só as questões e insígnias dos conteúdos selecionados entram na missão.')}</p><div className="subject-picker-actions"><button type="button" className="button ghost" onClick={()=>onChange(undefined)}>{t('Selecionar todos')}</button><button type="button" className="button ghost" onClick={()=>onChange([])}>{t('Limpar seleção')}</button></div><div className="subject-picker-grid">{choices.map(({name,count})=><label key={name}><input type="checkbox" checked={current.includes(name)} onChange={e=>onChange(e.target.checked?[...new Set([...current,name])]:current.filter(n=>n!==name))}/><span>{t(name)}{count!==undefined&&<small>{count} {t('questões')}</small>}</span></label>)}</div>{!current.length&&<p role="alert">{t('Selecione ao menos um assunto para a partida.')}</p>}</fieldset>;
}
