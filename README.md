# VIKOR Decision Support

Aplicação web de apoio à decisão multicritério com o **VIKOR clássico**, com React + Vite + TypeScript no frontend e FastAPI + NumPy no backend.

## Demonstração (produção)

- **Aplicação:** https://vikor-decision-support-fawn.vercel.app/
- **API (Swagger):** https://vikor-decision-support.onrender.com/docs
- **Artigo base do método:** Opricovic, S.; Tzeng, G.-H. (2004). https://doi.org/10.1016/S0377-2217(03)00020-1
- **Artigo aplicado reproduzido:** Tang et al. (2026). https://doi.org/10.1038/s41598-026-45086-z

> O backend roda no plano gratuito do Render: a primeira requisição pode levar cerca de 1 minuto para "acordar" o serviço.

## Como usar

1. Abra a aplicação e clique em **Carregar artigo científico** (ou em um exemplo didático, como os notebooks).
2. Para dados próprios, cadastre alternativas e critérios, ou importe um CSV.
3. Para cada critério, defina o **peso** e a **direção** (custo = menor é melhor; benefício = maior é melhor). Ao importar CSV, revise esses dois campos.
4. Ajuste o parâmetro **v** entre 0 e 1 (0,5 equilibra o resultado global e o pior desvio).
5. Clique em **Calcular VIKOR** e leia o ranking (S, R e Q), as condições C1 e C2 e a solução de compromisso.
6. Exporte o ranking e os resultados em CSV.

## Escopo implementado

- Cadastro e edição de alternativas e critérios; seleção de critérios de custo/benefício e pesos.
- Cálculos: valores ideal/anti-ideal, perdas normalizadas ponderadas, S, R e Q.
- Verificação das condições C1 (vantagem aceitável) e C2 (estabilidade aceitável), com recomendação de conjunto de compromisso.
- Importação CSV com prévia na matriz editável; exportação de ranking e resultados CSV.
- Barras comparativas de Q, tabela com S/R/Q e ajuste de v entre 0 e 1.
- Dados didáticos dos notebooks; estudo científico Tang et al. (2026) carregável com um clique; comparação artigo × cálculo; testes de regressão e de reprodução científica da API.

**Reprodução científica do VIKOR concluída para o cenário-base:** o estudo Tang et al. (2026) foi reproduzido a partir das Tabelas 2 e 6: as sete linhas de S/R/Q conferem com a Tabela 7 após arredondamento, o ranking e as condições C1/C2 conferem com a Tabela 8. O BWM é utilizado apenas para fornecer os pesos publicados; não é reimplementado. Leia **`VALIDACAO_CIENTIFICA.md`** para resultados, rastreabilidade e limitações.

## Pré-requisitos

- Python 3.10+ (recomendado Python 3.11/3.12)
- Node.js 18+ e npm

## Iniciar no Windows com dois cliques

Para uma inicializacao automatica, instale **Python 3.11/3.12** e **Node.js LTS**,
extraia a pasta completa e execute **`INICIAR_VIKOR.bat`**. Na primeira vez,
o arquivo prepara os ambientes e instala as dependencias. O inicializador
confere se os dois servidores realmente iniciaram antes de abrir
`http://127.0.0.1:5173`. Se nao iniciar, ele mostra o erro e nao fecha
a janela automaticamente. Mantenha as janelas dos servidores abertas.

Se ocorrer erro, veja as mensagens na janela do inicializador. Para instalacao manual,
use as instrucoes abaixo.

## Rodar o backend

```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# Linux/macOS: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

API: http://localhost:8000 e Swagger: http://localhost:8000/docs.

### Testes e reprodução científica

```bash
cd backend
python -m pytest -q
python -m scripts.verificar_artigo
```

Testes: **13 casos aprovados** no ambiente de desenvolvimento, incluindo os valores publicados da Tabela 7, as condições da Tabela 8, pesos, direções dos critérios e sensibilidade do parâmetro v. O script gera `examples/tang_2026_comparacao_resultados.csv`.

**No site:** clique **Carregar artigo científico** e depois **Calcular VIKOR**. Quando a matriz e os pesos originais estão carregados, a tela exibe uma tabela de validação com os valores do artigo versus a aplicação. Ao alterar algum dado, a tabela de comparação do artigo deixa de ser mostrada para evitar confusões.

## Rodar o frontend

Em outro terminal:

```bash
cd frontend
npm install
npm run dev
```

Abra http://localhost:5173. Por padrão o frontend chama o backend em http://localhost:8000. Para modificar, crie `frontend/.env` com `VITE_API_URL=https://seu-backend.example`.

## Contrato da API

`POST /api/vikor/calculate` recebe JSON:

```json
{
  "criteria": [
    {"name":"Preço", "weight":0.4, "direction":"cost"},
    {"name":"Desempenho", "weight":0.4, "direction":"benefit"},
    {"name":"Bateria", "weight":0.2, "direction":"benefit"}
  ],
  "alternatives": [
    {"name":"Notebook A", "values":[3000,6,6]},
    {"name":"Notebook B", "values":[3500,10,10]},
    {"name":"Notebook C", "values":[4000,6,8]}
  ],
  "v": 0.5
}
```

Resposta inclui: pesos normalizados, extremos por critério, ranking (S/R/Q e distâncias individuais), condições C1/C2, conjunto de compromisso e avisos.

## CSV

Exemplo: `examples/notebooks.csv`:

```csv
alternativa;preco;desempenho;bateria
Notebook A;3000;6;6
Notebook B;3500;10;10
Notebook C;4000;6;8
```

Importar o CSV cria os critérios automaticamente com pesos iguais e direção `benefit`. É indispensável revisar peso e direção antes do cálculo (para o exemplo: preço é `cost`, pesos 0.4, 0.4, 0.2). CSV suporta `;` ou `,`, desde que seja utilizado um delimitador consistente. Exportação gera CSV com `;`.

## Fundamentação

**VIKOR:** Opricovic, S.; Tzeng, G.-H. (2004). *Compromise solution by MCDM methods: A comparative analysis of VIKOR and TOPSIS*. European Journal of Operational Research, 156(2), 445–455. https://doi.org/10.1016/S0377-2217(03)00020-1

**Artigo aplicado reproduzido (etapa VIKOR, cenário-base):** Tang et al. (2026). *Water treatment chemical supply chain disruption risk assessment and mitigation strategy ranking using BWM–VIKOR*. Scientific Reports, 16, 14802. https://doi.org/10.1038/s41598-026-45086-z

O candidato é um **modelo híbrido BWM–VIKOR**. Para reproduzir a etapa VIKOR, os pesos BWM publicados devem ser fornecidos como entrada. Implementar BWM só será necessário se o projeto também exigir reproduzir a etapa de obtenção dos pesos. A matriz, os pesos, as direções e os valores S/R/Q do cenário-base foram reconciliados numericamente. Há divergência na Tabela 10 para `v=1`: veja `VALIDACAO_CIENTIFICA.md` para explicação.

## Publicação GitHub + Render + Vercel (publicado em produção)

Leia **`DEPLOY_PASSO_A_PASSO.md`**. O projeto inclui `render.yaml` (Blueprint do backend), `frontend/vercel.json` (build/SPA do Vite), workflow `.github/workflows/check.yml` (testes em cada push) e `VERIFICAR_ANTES_PUBLICAR.bat` (teste pré-deploy no Windows). O backend pode receber domínios adicionais por `CORS_ORIGINS`; o frontend precisa da variável `VITE_API_URL` com o endereço HTTPS real do backend, definida na Vercel **antes do deploy**.

## Riscos e validações adicionais

- Pesos negativos, valores não finitos, nomes repetidos, matriz incompleta e v fora de [0,1] são rejeitados pelo backend.
- Critérios constantes são ignorados matematicamente (distância zero), com aviso.
- Empates em Q e situações degeneradas podem exigir discussão de política de desempate/compromisso no relatório científico.
- O protótipo não oferece persistência, login, exportação PDF ou cálculo de pesos BWM. A exportação CSV atende ao requisito mínimo.
