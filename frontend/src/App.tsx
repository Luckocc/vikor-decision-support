import { useRef, useState } from 'react';
import Papa from 'papaparse';
import paperCase from './data/tang_2026_artigo.json';
import { ArrowRight, BarChart3, BookOpen, Calculator, Download, FileUp, Info, Plus, RotateCcw, Trash2 } from 'lucide-react';

type Direction = 'cost' | 'benefit';
type Criterion = { name: string; weight: number; direction: Direction };
type Alternative = { name: string; values: number[] };
type Row = { rank: number; alternative: string; S: number; R: number; Q: number; weighted_distances: number[] };
type Published = { alternative: string; rank: number; S: number; R: number; Q: number };
type ScientificCase = { criteria: Criterion[]; alternatives: Alternative[]; v: number; published_results: Published[] };
const scientificCase = paperCase as unknown as ScientificCase;
type Result = { ranking: Row[]; compromise_set: string[]; explanation: string; warnings: string[]; criteria: Array<Criterion & {ideal:number; anti_ideal:number}>; conditions: {C1_acceptable_advantage:boolean; C2_acceptable_stability:boolean; DQ:number; Q_gap_top_two:number}; v:number };
const initialCriteria: Criterion[] = [
  { name: 'Preço (R$)', weight: 0.4, direction: 'cost' },
  { name: 'Desempenho', weight: 0.4, direction: 'benefit' },
  { name: 'Bateria (horas)', weight: 0.2, direction: 'benefit' },
];
const initialAlternatives: Alternative[] = [
  { name:'Notebook A', values:[3000,6,6] },
  { name:'Notebook B', values:[3500,10,10] },
  { name:'Notebook C', values:[4000,6,8] },
];
const API_URL = (import.meta.env.VITE_API_URL as string | undefined)?.trim().replace(/\/+$/, '') || (import.meta.env.PROD ? '' : 'http://127.0.0.1:8000');
const fmt = (value: number, digits=3) => value.toLocaleString('pt-BR', {maximumFractionDigits:digits, minimumFractionDigits: digits});
const uniqueName = (base:string, names:string[]) => { let x = base, n=2; while(names.includes(x)) x=`${base} ${n++}`; return x; };
const parseNumber = (raw:unknown):number => {
  const s=String(raw??'').trim().replace(/\s/g,'');
  const normalized=s.includes(',') ? s.replace(/\./g,'').replace(',','.') : s;
  return normalized === '' ? NaN : Number(normalized);
};

function App() {
  const [criteria,setCriteria] = useState<Criterion[]>(initialCriteria);
  const [alternatives,setAlternatives] = useState<Alternative[]>(initialAlternatives);
  const [v,setV] = useState(0.5);
  const [result,setResult] = useState<Result|null>(null);
  const [loading,setLoading] = useState(false);
  const [error,setError] = useState('');
  const [scientificBaseline,setScientificBaseline] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const dirty = () => {setResult(null); setError(''); setScientificBaseline(false);};

  function updateCriterion(index:number, patch:Partial<Criterion>) {
    setCriteria(old=>old.map((c,j)=>j===index?{...c,...patch}:c)); dirty();
  }
  function updateAlternative(index:number, patch:Partial<Alternative>) {
    setAlternatives(old=>old.map((c,j)=>j===index?{...c,...patch}:c)); dirty();
  }
  function addCriterion() {
    setCriteria(old=>[...old,{name:uniqueName('Critério',old.map(x=>x.name)),weight:1,direction:'benefit'}]);
    setAlternatives(old=>old.map(a=>({...a,values:[...a.values,0]}))); dirty();
  }
  function removeCriterion(index:number) {
    if(criteria.length <= 2) return;
    setCriteria(old=>old.filter((_,j)=>j!==index));
    setAlternatives(old=>old.map(a=>({...a,values:a.values.filter((_,j)=>j!==index)}))); dirty();
  }
  function addAlternative() {
    setAlternatives(old=>[...old,{name:uniqueName('Alternativa',old.map(x=>x.name)),values:criteria.map(()=>0)}]);dirty();
  }
  function removeAlternative(index:number) {if(alternatives.length<=2)return;setAlternatives(old=>old.filter((_,j)=>j!==index));dirty();}
  function reset(){setCriteria(initialCriteria);setAlternatives(initialAlternatives);setV(0.5);dirty();}
  function loadScientificCase(){
    setCriteria(scientificCase.criteria.map(c=>({...c})));
    setAlternatives(scientificCase.alternatives.map(a=>({name:a.name,values:[...a.values]})));
    setV(scientificCase.v);setResult(null);setError('');setScientificBaseline(true);
    document.getElementById('setup')?.scrollIntoView({behavior:'smooth',block:'start'});
  }
  async function calculate() {
    setLoading(true);setError('');
    try {
      if (!API_URL) throw new Error('A API não está configurada para este site. Defina VITE_API_URL com a URL pública do backend nas variáveis de ambiente da Vercel e publique novamente.');
      const res=await fetch(`${API_URL}/api/vikor/calculate`,{
        method:'POST', headers:{'Content-Type':'application/json'},body:JSON.stringify({criteria,alternatives,v})});
      const json=await res.json();
      if(!res.ok) throw new Error(json?.detail?.[0]?.msg || (typeof json?.detail === 'string' ? json.detail:'Verifique os dados fornecidos.'));
      setResult(json as Result);
      document.getElementById('results')?.scrollIntoView({behavior:'smooth',block:'start'});
    } catch(e){setError(e instanceof Error?e.message:'Não foi possível se conectar à API.');setResult(null);} finally {setLoading(false);}
  }
  function loadCSV(file:File){
    Papa.parse<string[]>(file,{skipEmptyLines:true,complete: ({data,errors})=>{
      try {
        if(errors.length) throw new Error(errors[0].message);
        const [headers,...rows] = data;
        if(!headers || headers.length<3 || rows.length<2) throw new Error('O CSV precisa ter uma coluna de alternativas, ao menos dois critérios e duas linhas de dados.');
        const newCriteria:Criterion[] = headers.slice(1).map(h=>({name:String(h).trim(),weight:1,direction:'benefit'}));
        if(newCriteria.some(c=>!c.name))throw new Error('Há colunas sem nome no arquivo.');
        const newAlts: Alternative[] = rows.map((r,index)=>({
          name: String(r[0]??'').trim()||`Alternativa ${index+1}`,
          values: r.slice(1).map(parseNumber)
        }));
        if(newAlts.some(a=>a.values.length!==newCriteria.length||a.values.some(x=>!Number.isFinite(x))))throw new Error('Alguma célula está vazia ou não contém um número válido.');
        setCriteria(newCriteria); setAlternatives(newAlts);dirty();
      }catch(e){setError(e instanceof Error?e.message:'CSV inválido.');}
      if(fileRef.current)fileRef.current.value='';
    }});
  }
  function exportCSV(){
    if(!result)return;
    const rows=[['Posição','Alternativa','S','R','Q','Solução de compromisso'],...result.ranking.map(r=>[
      String(r.rank),r.alternative,String(r.S),String(r.R),String(r.Q),result.compromise_set.includes(r.alternative)?'Sim':'Não'
    ])];
    const content='\ufeff'+Papa.unparse(rows,{delimiter:';'});
    const url=URL.createObjectURL(new Blob([content],{type:'text/csv;charset=utf-8;'}));
    const a=document.createElement('a');a.href=url;a.download='vikor_resultados.csv';a.click();URL.revokeObjectURL(url);
  }
  const totalWeight=criteria.reduce((sum,c)=>sum+(Number.isFinite(c.weight)?c.weight:0),0);
  return <div className="app">
    <header className="header"><div className="brand"><div className="brand-icon"><Calculator size={22}/></div><span>VIKOR<span className="brand-light"> Decision Support</span></span></div><div className="tagline">Sistemas de Apoio à Decisão · Projeto acadêmico</div></header>
    <main>
      <section className="hero"><div className="eyebrow">DECISÃO MULTICRITÉRIO EXPLICÁVEL</div><h1>Decisões melhores começam com <em>critérios claros.</em></h1><p>Compare alternativas, defina o que importa e descubra soluções de compromisso com o método VIKOR — sem precisar fazer cálculos manualmente.</p><div className="hero-actions"><a className="primary" href="#setup">Começar análise <ArrowRight size={17}/></a><a className="secondary" href="#about"><BookOpen size={17}/> Entender o método</a><button className="secondary" onClick={loadScientificCase}><BookOpen size={17}/> Carregar artigo científico</button></div></section>
      <div className="steps"><span><b>01</b> Defina critérios</span><ArrowRight size={15}/><span><b>02</b> Insira alternativas</span><ArrowRight size={15}/><span><b>03</b> Veja o ranking</span></div>
      {scientificBaseline&&<section className="scientific-banner" aria-label="Estudo científico carregado"><div><strong>Estudo científico de Tang et al. (2026) carregado</strong><p>Matriz e pesos das Tabelas 2 e 6. Critérios C1–C5: maximizar; C6–C7: minimizar. v = 0,5. Clique em “Calcular VIKOR” para conferir os números publicados.</p><a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC13168681/" target="_blank" rel="noreferrer">Consultar artigo original</a></div></section>}
      <section id="setup" className="panel"><div className="section-title"><div><div className="eyebrow">CONFIGURAÇÃO</div><h2>1. Critérios de avaliação</h2><p>Defina o peso de cada critério e se deseja maximizar ou minimizar seu valor.</p></div><button className="outline" onClick={addCriterion}><Plus size={16}/> Critério</button></div>
        <div className="table-scroller"><table><thead><tr><th>Critério</th><th>Objetivo</th><th>Peso</th><th></th></tr></thead><tbody>{criteria.map((c,j)=><tr key={j}><td><input aria-label={`Critério ${j+1}`} value={c.name} onChange={e=>updateCriterion(j,{name:e.target.value})}/></td><td><select value={c.direction} onChange={e=>updateCriterion(j,{direction:e.target.value as Direction})}><option value="benefit">↑ Maximizar</option><option value="cost">↓ Minimizar</option></select></td><td><input type="number" min="0" step="0.05" value={c.weight} onChange={e=>updateCriterion(j,{weight:Number(e.target.value)})}/></td><td><button title="Remover critério" className="icon-button" disabled={criteria.length<=2} onClick={()=>removeCriterion(j)}><Trash2 size={17}/></button></td></tr>)}</tbody></table></div><p className="note"><Info size={14}/> Pesos são normalizados automaticamente. Soma atual: <strong>{totalWeight.toLocaleString('pt-BR',{maximumFractionDigits:3})}</strong>.</p>
      </section>
      <section className="panel"><div className="section-title"><div><div className="eyebrow">DADOS DE ENTRADA</div><h2>2. Alternativas</h2><p>Preencha a matriz manualmente ou importe um arquivo CSV.</p></div><div className="right-actions"><input ref={fileRef} type="file" accept=".csv,text/csv" hidden onChange={e=>e.target.files?.[0]&&loadCSV(e.target.files[0])}/><button className="outline" onClick={()=>fileRef.current?.click()}><FileUp size={16}/> Importar CSV</button><button className="outline" onClick={addAlternative}><Plus size={16}/> Alternativa</button></div></div>
      <div className="table-scroller"><table><thead><tr><th>Alternativa</th>{criteria.map((c,j)=><th key={j}>{c.name||`C${j+1}`}</th>)}<th></th></tr></thead><tbody>{alternatives.map((a,i)=><tr key={i}><td><input aria-label={`Alternativa ${i+1}`} value={a.name} onChange={e=>updateAlternative(i,{name:e.target.value})}/></td>{a.values.map((value,j)=><td key={j}><input aria-label={`${a.name} - ${criteria[j]?.name}`} type="number" step="any" value={value} onChange={e=>updateAlternative(i,{values:a.values.map((x,k)=>k===j?Number(e.target.value):x)})}/></td>)}<td><button className="icon-button" title="Remover alternativa" disabled={alternatives.length<=2} onClick={()=>removeAlternative(i)}><Trash2 size={17}/></button></td></tr>)}</tbody></table></div><p className="note"><Info size={14}/> No CSV: a primeira coluna é o nome da alternativa; as demais são os critérios. Após importar, revise os pesos e objetivos.</p>
      </section>
      <section className="panel controls"><div className="section-title"><div><div className="eyebrow">ANÁLISE</div><h2>3. Equilíbrio entre S e R</h2><p>O parâmetro v determina a importância do desempenho global (S) em relação ao maior desvio (R).</p></div><div className="big-number">v = {v.toFixed(2).replace('.',',')}</div></div><input className="range" aria-label="Parâmetro v" type="range" min="0" max="1" step="0.05" value={v} onChange={e=>{setV(Number(e.target.value));dirty();}}/><div className="range-labels"><span>0 — Prioriza R</span><span>0,5 — Equilíbrio</span><span>1 — Prioriza S</span></div><div className="bottom-actions"><button className="plain" onClick={reset}><RotateCcw size={16}/> Restaurar exemplo</button><button className="primary" disabled={loading} onClick={calculate}><Calculator size={17}/>{loading?'Calculando…':'Calcular VIKOR'}</button></div>{error&&<p className="error" role="alert">{error}</p>}</section>
      {result&&<section id="results" className="panel results"><div className="section-title"><div><div className="eyebrow">RESULTADOS</div><h2>Ranking VIKOR</h2><p>Menor Q significa uma posição melhor no ranking; a recomendação final considera também C1 e C2.</p></div><button className="outline" onClick={exportCSV}><Download size={16}/> Exportar CSV</button></div><div className="winner"><div className="eyebrow">SOLUÇÃO DE COMPROMISSO</div><strong>{result.compromise_set.join(' · ')}</strong><p>{result.explanation}</p></div><div className="ranking"><div className="eyebrow">COMPARAÇÃO DO ÍNDICE Q</div>{result.ranking.map(r=><div className="rank-row" key={r.alternative}><span className="rank-position">{r.rank}º</span><span className="rank-name">{r.alternative}</span><div className="bar-track"><div className="bar" style={{width:`${Math.max(1,r.Q*100)}%`}}/></div><span className="rank-q">{fmt(r.Q)}</span></div>)}</div><div className="table-scroller"><table><thead><tr><th>Posição</th><th>Alternativa</th><th>S</th><th>R</th><th>Q</th></tr></thead><tbody>{result.ranking.map(r=><tr key={r.alternative}><td>{r.rank}º</td><td>{r.alternative}</td><td>{fmt(r.S)}</td><td>{fmt(r.R)}</td><td><strong>{fmt(r.Q)}</strong></td></tr>)}</tbody></table></div>{scientificBaseline&&<div className="scientific-comparison"><div className="eyebrow">VERIFICAÇÃO DO ARTIGO CIENTÍFICO · TABELA 7</div><h3>Valores publicados × calculados</h3><p>Comparação com os três decimais publicados. Uma diferença de até 0,0005 decorre do arredondamento.</p><div className="table-scroller"><table><thead><tr><th>Alternativa</th><th>S (artigo)</th><th>S (sistema)</th><th>R (artigo)</th><th>R (sistema)</th><th>Q (artigo)</th><th>Q (sistema)</th><th>Conferência</th></tr></thead><tbody>{scientificCase.published_results.map(pub=>{const current=result.ranking.find(row=>row.alternative===pub.alternative);const matches=!!current&&current.rank===pub.rank&&(['S','R','Q'] as const).every(k=>Math.abs(current[k]-pub[k])<=0.000500001);return <tr key={pub.alternative}><td><strong>{pub.alternative}</strong></td><td>{fmt(pub.S)}</td><td>{current?fmt(current.S,4):'—'}</td><td>{fmt(pub.R)}</td><td>{current?fmt(current.R,4):'—'}</td><td>{fmt(pub.Q)}</td><td>{current?fmt(current.Q,4):'—'}</td><td className={matches?'matched':'unmatched'}>{matches?'Confere':'Diferença'}</td></tr>;})}</tbody></table></div><p className="small-note">Pesos BWM foram utilizados como entrada. Esta verificação reproduz a etapa VIKOR, não o algoritmo BWM.</p></div>}
      <div className="conditions"><div><strong>Condição C1 — vantagem aceitável</strong><p>{result.conditions.C1_acceptable_advantage?'Atendida':'Não atendida'} · Diferença Q = {fmt(result.conditions.Q_gap_top_two)} · Limite = {fmt(result.conditions.DQ)}</p></div><div><strong>Condição C2 — estabilidade aceitável</strong><p>{result.conditions.C2_acceptable_stability?'Atendida':'Não atendida'} · Primeiro em Q também lidera S ou R</p></div></div>{result.warnings.map((w,i)=><p className="warning" key={i}>{w}</p>)}</section>}
      <section id="about" className="about"><BarChart3 size={23}/><div><h2>O que significa VIKOR?</h2><p>O VIKOR ordena alternativas combinando a perda agregada em relação ao ideal (S), o maior desvio ponderado (R) e um índice de compromisso (Q). Uma recomendação única só é indicada após os testes de vantagem e estabilidade aceitáveis. Use o botão “Carregar artigo científico” para reproduzir numericamente a etapa VIKOR do estudo de Tang et al. (2026), ou altere os dados para analisar suas próprias decisões.</p></div></section>
    </main><footer>Protótipo acadêmico · VIKOR clássico · React + FastAPI</footer>
  </div>;
}
export default App;
