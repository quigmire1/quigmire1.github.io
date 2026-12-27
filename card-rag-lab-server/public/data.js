export const cards=[
{id:'C01',name:'카드 A',fee:15000,benefits:[{id:'B01',merchant:'스타벅스',category:'커피',rate:10,limit:10000,min:300000,exclusion:'백화점 입점점'},{id:'B02',merchant:'지하철',category:'교통',rate:5,limit:5000,min:300000,exclusion:'없음'}]},
{id:'C02',name:'카드 B',fee:12000,benefits:[{id:'B03',merchant:'스타벅스',category:'커피',rate:5,limit:8000,min:200000,exclusion:'없음'},{id:'B04',merchant:'네이버페이',category:'간편결제',rate:3,limit:5000,min:200000,exclusion:'없음'}]},
{id:'C03',name:'카드 C',fee:20000,benefits:[{id:'B05',merchant:'스타벅스',category:'커피',rate:7,limit:5000,min:400000,exclusion:'없음'},{id:'B06',merchant:'지하철',category:'교통',rate:10,limit:10000,min:400000,exclusion:'없음'},{id:'B07',merchant:'커피빈',category:'커피',rate:5,limit:4000,min:400000,exclusion:'없음'}]}];
const money=n=>n.toLocaleString('ko-KR')+'원';
export const cases=[
{id:'Q001',type:'단순 정보 조회',difficulty:'Easy',question:'카드 A의 연회비는 얼마인가요?',answer:'카드 A의 연회비는 15,000원입니다.',expected:'C01:15000',evidence:['C01'],kind:'fee'},
{id:'Q002',type:'조건 기반 검색',difficulty:'Easy',question:'전월 실적 30만원 이하인 커피 할인 카드는?',answer:'카드 A와 카드 B입니다. 각각 30만원, 20만원 이상 실적 조건을 충족하면 적용됩니다.',expected:'C01,C02',evidence:['B01','B03'],kind:'filter'},
{id:'Q003',type:'복합 조건 비교',difficulty:'Medium',question:'스타벅스에서 월 10만원을 사용하고 전월 실적이 50만원인 경우, 가장 할인 혜택이 큰 카드는?',answer:'카드 A입니다. 할인율 10%, 월 할인 한도 10,000원으로 예상 할인금액은 10,000원입니다.',expected:'C01:10000',evidence:['B01','B03','B05'],kind:'compare'},
{id:'Q004',type:'다중 관계 탐색',difficulty:'Hard',question:'스타벅스와 같은 커피 카테고리에 속한 다른 브랜드에 혜택을 제공하는 카드는?',answer:'카드 C입니다. 스타벅스와 커피빈은 커피 카테고리에 속하며, 카드 C는 커피빈 5% 할인 혜택을 제공합니다.',expected:'C03',evidence:['B07','M:커피빈','CAT:커피'],kind:'hop'},
{id:'Q005',type:'예외 조건 추론',difficulty:'Hard',question:'백화점에 입점한 스타벅스에서 전월 실적 50만원으로 월 10만원 결제 시 가장 유리한 카드는?',answer:'카드 B와 카드 C가 각각 5,000원으로 공동 1위입니다. 카드 A는 백화점 입점점이 제외됩니다.',expected:'C02,C03:5000',evidence:['B01','B03','B05'],kind:'exception'},
{id:'Q006',type:'집계 및 비교',difficulty:'Medium',question:'커피와 교통 할인 혜택을 모두 제공하는 카드는?',answer:'카드 A와 카드 C입니다. 두 카드 모두 커피 및 교통 할인 혜택을 제공합니다.',expected:'C01,C03',evidence:['B01','B02','B05','B06'],kind:'aggregate'}
];
const all=cards.flatMap(c=>c.benefits.map(b=>({...b,card:c.name,cardId:c.id})));
const q={
fee:[`MATCH (c:Card {id: 'C01'})
RETURN c.id, c.name, c.annualFee`,`SELECT id, name, annual_fee
FROM cards
WHERE id = 'C01';`],
filter:[`MATCH (c:Card)-[:HAS_BENEFIT]->(b:Benefit)
      -[:IN_CATEGORY]->(:Category {name:'커피'})
WHERE b.minSpend <= 300000
RETURN c, b`,`SELECT c.name, b.*
FROM cards c JOIN benefits b ON c.id = b.card_id
WHERE b.category = '커피'
  AND b.min_spend <= 300000;`],
compare:[`MATCH (c:Card)-[:HAS_BENEFIT]->(b:Benefit)
      -[:APPLIES_TO]->(m:Merchant)
WHERE m.name = '스타벅스'
  AND b.minSpend <= 500000
RETURN c, b, m,
  CASE WHEN 100000*b.rate/100 > b.monthlyLimit
       THEN b.monthlyLimit ELSE 100000*b.rate/100 END AS discount
ORDER BY discount DESC`,`SELECT c.name, b.*,
  LEAST(100000 * b.rate / 100, b.monthly_limit) AS discount
FROM cards c
JOIN benefits b ON c.id = b.card_id
JOIN merchants m ON b.merchant_id = m.id
WHERE m.name = '스타벅스' AND b.min_spend <= 500000
ORDER BY discount DESC;`],
hop:[`MATCH (origin:Merchant {name:'스타벅스'})
      -[:IN_CATEGORY]->(cat:Category)
      <-[:IN_CATEGORY]-(m:Merchant)
      <-[:APPLIES_TO]-(b:Benefit)
      <-[:HAS_BENEFIT]-(c:Card)
WHERE m <> origin
RETURN DISTINCT c,b,m,cat,origin`,`SELECT DISTINCT c.name,b.*,m.name,cat.name
FROM merchants origin
JOIN categories cat ON origin.category_id=cat.id
JOIN merchants m ON m.category_id=cat.id
JOIN benefits b ON b.merchant_id=m.id
JOIN cards c ON c.id=b.card_id
WHERE origin.name='스타벅스' AND m.id<>origin.id;`],
exception:[`MATCH (c:Card)-[:HAS_BENEFIT]->(b:Benefit)
      -[:APPLIES_TO]->(:Merchant {name:'스타벅스'})
WHERE b.minSpend <= 500000
OPTIONAL MATCH (b)-[:EXCLUDES]->(e:Exclusion)
RETURN c,b,e`,`SELECT c.name,b.*,e.name AS exclusion
FROM cards c JOIN benefits b ON c.id=b.card_id
JOIN merchants m ON b.merchant_id=m.id
LEFT JOIN exclusions e ON e.benefit_id=b.id
WHERE m.name='스타벅스' AND b.min_spend<=500000;`],
aggregate:[`MATCH (c:Card)-[:HAS_BENEFIT]->(b:Benefit)
      -[:IN_CATEGORY]->(cat:Category)
WHERE cat.name IN ['커피','교통']
WITH c, collect(DISTINCT cat.name) AS categories, collect(b) AS benefits
WHERE size(categories)=2
RETURN c, benefits, categories`,`SELECT c.name, ARRAY_AGG(b.id) AS benefits
FROM cards c JOIN benefits b ON c.id=b.card_id
WHERE b.category IN ('커피','교통')
GROUP BY c.id,c.name
HAVING COUNT(DISTINCT b.category)=2;`]};
export const colors={Card:'#426aa3',Benefit:'#0c8b86',Merchant:'#ad7b32',Category:'#7861b6',Exclusion:'#c45b54'};
function graph(rows,fee,kind){let nodes=[],edges=[];const add=(id,label,type,property)=>{if(!nodes.some(n=>n.id===id))nodes.push({id,label,type,property})};const edge=(source,target,label)=>{if(!edges.some(e=>e.source===source&&e.target===target&&e.label===label))edges.push({source,target,label})};
if(fee){add(fee.id,fee.name,'Card','연회비 '+money(fee.fee));return {nodes,edges}}
for(const b of rows){add(b.cardId,b.card,'Card',b.cardId);add(b.id,b.rate+'% 할인','Benefit',b.id+' · 한도 '+money(b.limit)+' · 실적 '+money(b.min));edge(b.cardId,b.id,'HAS_BENEFIT');add('M:'+b.merchant,b.merchant,'Merchant',b.merchant);edge(b.id,'M:'+b.merchant,'APPLIES_TO');if(kind==='hop'||kind==='aggregate'||kind==='filter'||kind==='explorer'){add('CAT:'+b.category,b.category,'Category','가맹점 분류');edge('M:'+b.merchant,'CAT:'+b.category,'IN_CATEGORY');if(kind!=='hop')edge(b.id,'CAT:'+b.category,'IN_CATEGORY')}if((kind==='exception'||kind==='explorer')&&b.exclusion!=='없음'){add('E:'+b.id,b.exclusion,'Exclusion','적용 제외');edge(b.id,'E:'+b.id,'EXCLUDES')}}
if(kind==='hop'){add('M:스타벅스','스타벅스','Merchant','탐색 시작점');add('CAT:커피','커피','Category','가맹점 분류');edge('M:스타벅스','CAT:커피','IN_CATEGORY')}
return {nodes,edges}}
export function explorer(id){const c=cards.find(x=>x.id===id);const rows=all.filter(b=>b.cardId===id);return {card:c,rows,graph:graph(rows,null,'explorer')}}
export function mockResult(test,settings={}){
const kind=test.kind;let rows=[],fee=null; if(kind==='fee')fee=cards[0];if(kind==='filter')rows=all.filter(b=>b.category==='커피'&&b.min<=300000);if(['compare','exception'].includes(kind))rows=all.filter(b=>b.merchant==='스타벅스'&&b.min<=500000);if(kind==='hop')rows=all.filter(b=>b.category==='커피'&&b.merchant!=='스타벅스');if(kind==='aggregate')rows=all.filter(b=>['C01','C03'].includes(b.cardId)&&['커피','교통'].includes(b.category));
const g=graph(rows,fee,kind);const headers=fee?['card_id','카드','연회비']:kind==='hop'?['카드','가맹점','분류','할인율']:['카드','가맹점','할인율','월 한도','최소 실적',...(kind==='compare'?['할인액']:kind==='exception'?['제외 조건']:[])];const table=fee?[[fee.id,fee.name,money(fee.fee)]]:rows.map(b=>kind==='hop'?[b.card,b.merchant,b.category,b.rate+'%']:[b.card,b.merchant,b.rate+'%',money(b.limit),money(b.min),... (kind==='compare'?[money(Math.min(b.limit,100000*b.rate/100))]:kind==='exception'?[b.exclusion]:[])]);
let answer='',value='',ids=fee?[fee.id]:rows.map(b=>b.id);if(kind==='fee'){answer=fee.name+'의 연회비는 '+money(fee.fee)+'입니다.';value=fee.id+':'+fee.fee}if(kind==='filter'){answer='카드 A와 카드 B가 해당합니다. 최소 실적은 각각 30만원과 20만원입니다.';value=[...new Set(rows.map(b=>b.cardId))].join(',')}if(kind==='compare'||kind==='exception'){let eligible=rows.filter(b=>kind!=='exception'||b.exclusion==='없음').map(b=>({...b,amount:Math.min(b.limit,100000*b.rate/100)}));let max=Math.max(...eligible.map(b=>b.amount));let winners=eligible.filter(b=>b.amount===max);value=winners.map(b=>b.cardId).join(',')+':'+max;answer=winners.map(b=>b.card).join('와 ')+'의 예상 월 할인금액이 '+money(max)+'으로 가장 큽니다.'+(kind==='exception'?' 카드 A는 백화점 입점점 할인 제외 조건으로 대상에서 제외됩니다.':' 카드 A의 10% 할인율과 월 한도 10,000원이 적용됩니다.')}if(kind==='hop'){answer='카드 C가 커피빈 5% 할인을 제공합니다. 커피빈과 스타벅스는 동일한 커피 카테고리에 속합니다.';value=rows.map(b=>b.cardId).join(',');ids=[...ids,'B01','M:커피빈','CAT:커피'].filter(x=>x!=='B01');}if(kind==='aggregate'){answer='카드 A와 카드 C가 커피·교통 카테고리 모두에서 혜택을 제공합니다.';value=[...new Set(rows.map(b=>b.cardId))].join(',')}
const context=fee?fee.name+' ('+fee.id+'), 연회비 '+money(fee.fee):rows.map(b=>b.id+': '+b.card+' / '+b.merchant+' / '+b.rate+'% / 월 한도 '+money(b.limit)+' / 전월 최소 '+money(b.min)+' / 제외: '+b.exclusion).join('\n')+(kind==='hop'?'\n스타벅스 → 커피 ← 커피빈':'');
const correct=value===test.expected;const chosen=Number(test.id.slice(-1));return {id:test.id,question:test.question,mode:'mock',createdAt:new Date().toISOString(),settingSnapshot:{...settings},engines:[0,1].map(i=>({engine:i===0?'graph':'sql',query:q[kind][i],params:{},graph:g,headers,rows:table,raw:i===0?g:{columns:headers,rows:table},context,answer,value,evidence:ids,correct,evidenceRate:test.evidence.filter(e=>ids.includes(e)).length/test.evidence.length,latency:[58,42][i]+chosen*11,tokens:Math.ceil(context.length/2.6)+(i===0?26:12),totalMs:900+chosen*121+i*80})),groundTruth:test.answer,expected:test.expected,requiredEvidence:test.evidence,conclusion:correct?'두 파이프라인 모두 정답에 도달했습니다. 해당 예시에서는 RDB로도 충분합니다. 실제 우위는 동일 조건의 실측 결과로 검증해야 합니다.':'추가 원인 분석이 필요합니다.'};
}
export async function runComparison(test,settings,authHeader=''){if(settings.mode==='api'){const response=await fetch(settings.endpoint,{method:'POST',headers:{'Content-Type':'application/json',...(authHeader?{Authorization:authHeader}:{})},body:JSON.stringify({questionId:test.id,question:test.question,model:settings.model,queryMode:settings.queryMode,contextBudget:settings.budget})});if(!response.ok)throw new Error('API 응답 오류 '+response.status);const payload=await response.json();if(!Array.isArray(payload.engines)||payload.engines.length!==2)throw new Error('API 응답 형식이 올바르지 않습니다.');const byEngine=['graph','sql'].map(key=>payload.engines.find(e=>e.engine===key));if(byEngine.some(e=>!e||typeof e.answer!=='string'||typeof e.query!=='string'||!Array.isArray(e.evidence)))throw new Error('API 엔진 결과 형식 오류');const engines=byEngine.map(e=>({...e,correct:test.expected&&typeof e.value==='string'?e.value===test.expected:null,evidenceRate:test.evidence?.length?test.evidence.filter(id=>e.evidence.includes(id)).length/test.evidence.length:null}));return {...payload,engines,mode:'api',id:test.id,question:test.question,groundTruth:test.answer,expected:test.expected,requiredEvidence:test.evidence,createdAt:new Date().toISOString()}}await new Promise(r=>setTimeout(r,430));return mockResult(test,settings)}
