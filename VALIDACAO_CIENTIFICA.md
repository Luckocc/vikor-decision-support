# Validação científica — VIKOR clássico aplicado ao estudo Tang et al. (2026)

**Situação:** reprodução numérica da **etapa VIKOR** concluída e aprovada para o cenário-base.  
**Método implementado:** VIKOR clássico, com parâmetro `v = 0,5`.  
**Artigo:** Tang, W.; Zhou, W.; Manansala, L. D.; Hasan, M. K. et al. *Water treatment chemical supply chain disruption risk assessment and mitigation strategy ranking using BWM–VIKOR*. **Scientific Reports**, 16, 14802 (2026).  
**DOI:** https://doi.org/10.1038/s41598-026-45086-z  
**Texto completo:** https://pmc.ncbi.nlm.nih.gov/articles/PMC13168681/

## 1. O que foi reproduzido

1. **Critérios e pesos:** sete critérios da **Tabela 2**, calculados originalmente pelo BWM, importados como pesos prontos.
2. **Matriz de decisão:** sete alternativas e sete critérios da **Tabela 6**.
3. **Orientação dos critérios:** C1, C2, C3, C4 e C5 são benefícios (maximizar); C6 e C7 são custos (minimizar).
4. **VIKOR clássico:** cálculo das distâncias normalizadas ponderadas, S, R, Q, ranking e condições C1/C2.
5. **Comparação:** resultados da **Tabela 7** e decisão da **Tabela 8**. O sistema trabalha com maior precisão; o artigo mostra três casas decimais. Diferenças inferiores a `0,0005` correspondem ao arredondamento publicado.

**Limite de escopo:** a obtenção dos pesos por **BWM** não foi reimplementada. O texto do artigo informa que a tabela de dados apresentada é uma base autossuficiente para ilustração acadêmica. A reprodução das tabelas não equivale a reexecutar a coleta original de respostas ou validar seus dados primários.

## 2. Entradas: pesos e direção

| Código | Critério resumido | Peso (Tabela 2) | Tipo |
|---|---|---:|---|
| C1 | Proteção da saúde pública | 0,26 | Maximizar |
| C2 | Continuidade do serviço | 0,18 | Maximizar |
| C3 | Recuperação e flexibilidade | 0,16 | Maximizar |
| C4 | Redução da vulnerabilidade | 0,14 | Maximizar |
| C5 | Viabilidade de implementação | 0,10 | Maximizar |
| C6 | Custo e recursos | 0,09 | Minimizar |
| C7 | Impacto ambiental e segurança | 0,07 | Minimizar |

## 3. Matriz publicada (Tabela 6)

| Alternativa | C1 | C2 | C3 | C4 | C5 | C6 | C7 |
|---|---:|---:|---:|---:|---:|---:|---:|
| A1 | 4 | 4 | 3 | 5 | 3 | 3 | 2 |
| A2 | 4 | 5 | 4 | 3 | 3 | 4 | 4 |
| A3 | 3 | 4 | 3 | 4 | 4 | 2 | 1 |
| A4 | 4 | 3 | 5 | 3 | 3 | 2 | 2 |
| A5 | 3 | 3 | 3 | 4 | 5 | 1 | 1 |
| A6 | 5 | 3 | 3 | 3 | 4 | 3 | 2 |
| A7 | 3 | 4 | 4 | 4 | 3 | 1 | 1 |

**Descrições:** A1 = dupla fonte de suprimento/pré-qualificação; A2 = estoque de segurança/reposição; A3 = fortalecimento de contratos; A4 = substituição/flexibilidade; A5 = monitoramento/alertas; A6 = controle de qualidade no recebimento; A7 = cooperação entre concessionárias.

## 4. Fórmulas usadas

Considere pesos `w_j` somando 1, melhor valor `f*_j` e pior valor `f-_j` para cada critério. A perda relativa ponderada é:

`d_ij = w_j × (f*_j − f_ij) / (f*_j − f-_j)`

Essa expressão vale também para custos quando `f*_j` é o mínimo e `f-_j` é o máximo. O sistema calcula:

- `S_i = soma_j(d_ij)`;
- `R_i = max_j(d_ij)`;
- `Q_i = v × (S_i − S_min)/(S_max − S_min) + (1−v) × (R_i − R_min)/(R_max − R_min)`.

Casos degenerados (todos S iguais ou todos R iguais) são tratados no aplicativo com normalização nula para a componente constante e aviso ao usuário. Não foram necessários neste artigo.

## 5. Resultado: Tabela 7 × aplicação

| Posição | Alternativa | S do artigo | S calculado | R do artigo | R calculado | Q do artigo | Q calculado | Comparação |
|---:|---|---:|---:|---:|---:|---:|---:|---|
| 1 | A1 | 0,563 | 0,563333 | 0,160 | 0,160000 | 0,083 | 0,083333 | Confere |
| 2 | A2 | 0,610 | 0,610000 | 0,140 | 0,140000 | 0,219 | 0,218750 | Confere |
| 3 | A4 | 0,603 | 0,603333 | 0,180 | 0,180000 | 0,354 | 0,354167 | Confere |
| 4 | A6 | 0,613 | 0,613333 | 0,180 | 0,180000 | 0,401 | 0,401042 | Confere |
| 5 | A7 | 0,600 | 0,600000 | 0,260 | 0,260000 | 0,672 | 0,671875 | Confere |
| 6 | A3 | 0,660 | 0,660000 | 0,260 | 0,260000 | 0,953 | 0,953125 | Confere |
| 7 | A5 | 0,670 | 0,670000 | 0,260 | 0,260000 | 1,000 | 1,000000 | Confere |

Valores calculados pela mesma função `calculate()` que é disponibilizada pela API `POST /api/vikor/calculate`.

### Solução de compromisso (Tabela 8)

- Melhor em Q: **A1**; segundo: **A2**.
- `DQ = 1 / (7−1) = 0,166666...`.
- `Q(A2) − Q(A1) = 0,135416...`, menor que `DQ`: **C1 (vantagem aceitável) não é satisfeita**.
- A1 também é primeira em S: **C2 (estabilidade) é satisfeita**.
- **Conjunto de compromisso resultante: `{A1, A2}`**, coincidindo com o artigo.

## 6. Extensão e análise de sensibilidade

A aplicação permite alterar os pesos e o parâmetro `v` para criar cenários não fixos e exportar novos resultados. Recalculamos também quatro pontos de sensibilidade do artigo:

| v | 1º em Q calculado | 2º em Q calculado |
|---:|---|---|
| 0,00 | A2 | A1 |
| 0,25 | A2 | A1 |
| 0,50 | A1 | A2 |
| 0,75 | A1 | A2 |
| 1,00 | A1 | A7 |

**Nota de auditoria:** a **Tabela 10** do artigo lista A2 como segundo em Q também para `v=1`, mas com `v=1` o indicador `Q` é exatamente S normalizado. A **Tabela 7** mostra que A7 possui S=0,600 (segundo menor S), enquanto A2 possui S=0,610. Logo, usando as Tabelas 2 e 6, **A7 é o segundo colocado para v=1**. Esta divergência não afeta a reprodução do cenário-base `v=0,5`.

Os **cenários S1–S3** da publicação não foram declarados reproduzidos neste pacote; sua validação requer uma auditoria separada das tabelas de cenários.

## 7. Como testar novamente

**Pelo site:** execute `INICIAR_VIKOR.bat` no Windows, clique **Carregar artigo científico** e depois **Calcular VIKOR**. A tela mostrará o ranking e uma tabela comparando os valores publicados com os calculados. Caso altere pesos ou dados, a comparação científica é ocultada para evitar tratar um cenário novo como reprodução literal.

**Pelo terminal (no diretório `backend`):**

```bash
python -m pytest -q
python -m scripts.verificar_artigo
```

O script gera ou atualiza `examples/tang_2026_comparacao_resultados.csv` e interrompe com erro se houver discrepância superior à tolerância publicada.

**Arquivos de entrada:**

- `examples/tang_2026_matriz.csv` — matriz simples para testar a importação CSV (é necessário ajustar os pesos e os tipos após importar manualmente).
- `examples/tang_2026_artigo.json` — matriz, pesos e tipos corretos, resultados publicados e referência bibliográfica.

**Importante:** os dados da Tabela 6 são avaliações de alternativas de mitigação, não medidas diretas de custo monetário ou de saúde. Não extrapolar os resultados para outras estações de tratamento sem reavaliar critérios e pesos.
