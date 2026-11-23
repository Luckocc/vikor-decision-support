"""Reproduz VIKOR de Tang et al. (2026); execute a partir do diretório backend.

Exemplo: python scripts/verificar_artigo.py
"""
import csv
import json
from pathlib import Path
from app.main import calculate, VikorInput

ROOT=Path(__file__).resolve().parents[2]
fixture=json.loads((ROOT/'examples/tang_2026_artigo.json').read_text(encoding='utf-8'))
request=VikorInput.model_validate({key:fixture[key] for key in ['criteria','alternatives','v']})
result=calculate(request)
actual={row['alternative']: row for row in result['ranking']}
expected=fixture['published_results']
rows=[]
for item in expected:
    row=actual[item['alternative']]
    good=row['rank']==item['rank'] and all(abs(row[k]-item[k])<=0.000500001 for k in ['S','R','Q'])
    rows.append({'alternativa':item['alternative'], 'posicao_artigo':item['rank'],
        'posicao_sistema':row['rank'],'S_artigo':item['S'],'S_calculado':row['S'],
        'R_artigo':item['R'],'R_calculado':row['R'],'Q_artigo':item['Q'],
        'Q_calculado':row['Q'],'confere':good})
output=ROOT/'examples/tang_2026_comparacao_resultados.csv'
with output.open('w',newline='',encoding='utf-8-sig') as f:
    w=csv.DictWriter(f,fieldnames=list(rows[0]),delimiter=';')
    w.writeheader();w.writerows(rows)
conditions=result['conditions']
pass_conditions=(result['compromise_set']==['A1','A2'] and not conditions['C1_acceptable_advantage']
                 and conditions['C2_acceptable_stability'])
for x in rows:
    print(f"{x['alternativa']} | Q artigo={x['Q_artigo']:.3f} | Q calculado={x['Q_calculado']:.6f} | {'OK' if x['confere'] else 'DIVERGENTE'}")
print('Compromisso:', result['compromise_set'])
print('DQ:',conditions['DQ'],'DeltaQ:',conditions['Q_gap_top_two'])
print('Arquivo de comparação:',output)
assert all(x['confere'] for x in rows), 'Há diferenças com a Tabela 7.'
assert pass_conditions, 'As condições não conferem com a Tabela 8.'
print('VALIDAÇÃO CIENTÍFICA DA ETAPA VIKOR: APROVADA (arredondamento 0.0005)')
