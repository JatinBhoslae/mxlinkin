'use client'
import { useEffect, useState } from 'react'
import { PHONE_COUNTRIES, splitPhone } from '@/lib/qa-validation'
// QA: country code and digits are separate controls; server validates the complete international format.
export function PhoneNumberInput({value,onChange,name='contactPhone',invalid=false}:{value:string;onChange:(v:string)=>void;name?:string;invalid?:boolean}) {
 const [code,setCode]=useState(()=>splitPhone(value).code); const [number,setNumber]=useState(()=>splitPhone(value).national);
 useEffect(()=>{if(value){const p=splitPhone(value);setCode(p.code);setNumber(p.national)}else setNumber('')},[value]);
 const max=Math.max(...(PHONE_COUNTRIES.find(c=>c.code===code)?.lengths || [15]));
 function update(c:string,n:string){setCode(c);setNumber(n);onChange(n?`+${c}${n}`:'')}
 return <div className="flex gap-2"><select aria-label="Country calling code" value={code} onChange={e=>update(e.target.value,number.slice(0,Math.max(...(PHONE_COUNTRIES.find(c=>c.code===e.target.value)?.lengths||[15]))))} className="max-w-[45%] rounded-lg border border-gray-300 bg-white px-2 py-2"><option value="" disabled>Select code</option>{PHONE_COUNTRIES.map(c=><option key={c.code} value={c.code}>+{c.code} {c.label}</option>)}</select><input type="tel" inputMode="numeric" name={name} aria-label="National phone number" aria-invalid={invalid} aria-describedby={`${name}-error`} value={number} onChange={e=>update(code,e.target.value.replace(/\D/g,'').slice(0,max))} className="min-w-0 w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-gray-900" placeholder="Phone number" autoComplete="tel-national"/></div>
}
