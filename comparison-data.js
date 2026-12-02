// Compare capture dates only. No architectural or causal relationship is inferred.
function comparisonDecades(year){const decade=Math.floor(Number(year)/10)*10;return {before:[decade-10],after:[decade+10,decade+20]}}
function comparisonPhotoDecade(photo){
 if(photo.imageType!=='Photograph')return null;
 const date=String(photo.date||'').trim();
 const decade=date.match(/^(?:c\.\s*)?(\d{4})s$/i);
 if(decade)return Number(decade[1]);
 if(/\b(?:undated|later|earlier|before|after|unverified|comparison|publication)\b/i.test(date)||/^c\./i.test(date))return null;
 const range=date.match(/^(\d{4})\s*[–—-]\s*(\d{4})$/);
 if(range){const start=Number(range[1]),end=Number(range[2]);return end>=start&&Math.floor(start/10)===Math.floor(end/10)?Math.floor(start/10)*10:null}
 const exact=date.match(/^(?:\d{1,2}\s+[A-Za-z]+\s+)?(\d{4})$/);
 return exact?Math.floor(Number(exact[1])/10)*10:null;
}
function comparisonPhotos(photos,decades){
 const buckets=decades.map(d=>photos.filter(p=>comparisonPhotoDecade(p)===d).sort((a,b)=>(a.year-b.year)||String(a.id).localeCompare(String(b.id))));
 const output=[];for(let i=0;i<Math.max(0,...buckets.map(b=>b.length));i++)for(const bucket of buckets)if(bucket[i])output.push(bucket[i]);return output;
}
// Only bounded capture intervals can be placed on one side of a reference year.
function captureInterval(photo){
 if(photo.imageType!=='Photograph')return null;
 const value=String(photo.date||'').trim(),decade=value.match(/^(?:c\.\s*)?(\d{4})s$/i);if(decade)return [+decade[1],+decade[1]+9];
 if(/\b(?:undated|later|earlier|before|after|unverified|comparison|publication)\b/i.test(value)||/^c\./i.test(value))return null;
 const range=value.match(/^(\d{4})\s*[–—-]\s*(\d{4})$/);if(range)return +range[2]>=+range[1]?[+range[1],+range[2]]:null;
 const exact=value.match(/^(?:\d{1,2}\s+[A-Za-z]+\s+)?(\d{4})$/);return exact?[+exact[1],+exact[1]]:null;
}
function comparisonLocation(photo){
 const tidy=value=>String(value||'').trim().replace(/\s*\(\d+\)$/,'').replace(/Wellington Streets\b/i,'Wellington Street').replace(/^(?:(?:No\.?|#)\s*)?\d+(?:[A-Za-z]|[–-]\d+[A-Za-z]?)?\s+(?=[A-Za-z])/i,'').replace(/[’‘]/g,"'").replace(/\s+/g,' ');
 for(const value of [photo.street,photo.title]){const label=tidy(value);if(/\b(?:street|road|lane|terrace|avenue|strand|junction|corner|praya|steps|way)\b/i.test(label))return {key:label.toLowerCase(),label}}return null;
}
function matchedLocationGroups(photos,year){
 const groups=new Map();for(const photo of photos){const interval=captureInterval(photo),place=comparisonLocation(photo);if(!interval||!place)continue;const side=interval[1]<year?'before':interval[0]>year?'after':null;if(!side)continue;if(!groups.has(place.key))groups.set(place.key,{...place,before:[],after:[]});groups.get(place.key)[side].push(photo)}
 return [...groups.values()].filter(g=>g.before.length&&g.after.length).sort((a,b)=>a.label.localeCompare(b.label));
}
// A separate address/name match supports building views without claiming identity.
function buildingComparisonLocation(photo){
 const tidy=value=>String(value||'').trim().replace(/\s*\(\d{1,2}\)\s*$/,'').replace(/[’‘]/g,"'").replace(/[–—]/g,'-').replace(/\s+/g,' ');
 for(const candidate of [photo.street,photo.title]){
  const text=tidy(candidate).replace(/^(?:No\.?\s*|#\s*)/i,'');
  const match=text.match(/^(\d+[A-Za-z]?(?:\s*(?:-|&)\s*\d+[A-Za-z]?)*)\s*,?\s+(.+?\b(?:Street|Road|Lane|Terrace|Avenue)\b(?:\s+(?:East|West|North|South|Central))?)/i);
  if(match){const numbers=match[1].replace(/\s*(?:-|&)\s*/g,'–'),label=numbers+' '+match[2];return {key:'address:'+label.toLowerCase().replace(/–/g,'-'),label,type:'Recorded address'}}
 }
 const title=tidy(photo.title);if(/^Shek Kip Mei Estate\b/i.test(title))return {key:'site:shek kip mei estate',label:'Shek Kip Mei Estate',type:'Recorded site'};
 if(/\b(?:Theatre|Mansion|Institution|College|School|Station|Market|House|Building|Chun)\b/i.test(title)&&! /^(?:Commercial Building|New Building|Corner Shophouse|English School|Shophouses?\b|Untitled)/i.test(title))return {key:'name:'+title.toLowerCase(),label:title,type:'Recorded building name'};
 return null;
}
function comparisonGroups(photos,year,{kind='street',useLaw=true}={}){
 const groups=new Map();for(const photo of photos){if(photo.imageType!=='Photograph')continue;const place=kind==='building'?buildingComparisonLocation(photo):comparisonLocation(photo);if(!place)continue;const interval=captureInterval(photo);if(useLaw&&!interval)continue;const side=useLaw?(interval[1]<year?'before':interval[0]>year?'after':null):null;if(useLaw&&!side)continue;
  if(!groups.has(place.key))groups.set(place.key,{...place,type:place.type||'Recorded street / junction',photos:[],before:[],after:[]});const group=groups.get(place.key);group.photos.push(photo);if(useLaw)group[side].push(photo);
 }
 return [...groups.values()].filter(g=>useLaw?g.before.length&&g.after.length:g.photos.length>=2).map(g=>{if(!useLaw){g.photos.sort((a,b)=>(captureInterval(a)?.[0]??9999)-(captureInterval(b)?.[0]??9999)||a.id.localeCompare(b.id));g.before=g.photos;g.after=g.photos}return g}).sort((a,b)=>a.label.localeCompare(b.label));
}
