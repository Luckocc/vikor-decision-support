"""API de apoio à decisão multicritério pelo VIKOR clássico."""
from enum import Enum
import os
from math import isfinite
from typing import Literal

import numpy as np
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, model_validator


class Direction(str, Enum):
    benefit = 'benefit'
    cost = 'cost'


class Criterion(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    direction: Direction
    weight: float = Field(ge=0)


class Alternative(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    values: list[float]


class VikorInput(BaseModel):
    criteria: list[Criterion] = Field(min_length=2)
    alternatives: list[Alternative] = Field(min_length=2)
    v: float = Field(default=0.5, ge=0, le=1)

    @model_validator(mode='after')
    def validate_inputs(self):
        n = len(self.criteria)
        if any(len(a.values) != n for a in self.alternatives):
            raise ValueError('Cada alternativa deve ter um valor por critério.')
        if len(set(c.name.casefold() for c in self.criteria)) != n:
            raise ValueError('Nomes de critérios devem ser únicos.')
        if len(set(a.name.casefold() for a in self.alternatives)) != len(self.alternatives):
            raise ValueError('Nomes de alternativas devem ser únicos.')
        if not all(isfinite(c.weight) for c in self.criteria):
            raise ValueError('Pesos devem ser finitos.')
        if sum(c.weight for c in self.criteria) <= 0:
            raise ValueError('Informe ao menos um peso positivo.')
        if not all(isfinite(v) for a in self.alternatives for v in a.values):
            raise ValueError('Todos os valores devem ser números finitos.')
        return self


# Publicação: inclua domínios personalizados separando-os por vírgula em CORS_ORIGINS.
# O regex abaixo permite os domínios de preview e produção gerados pela Vercel.
extra_origins = [origin.strip().rstrip('/') for origin in os.getenv('CORS_ORIGINS', '').split(',') if origin.strip()]
allowed_origins = ['http://localhost:5173', 'http://127.0.0.1:5173', *extra_origins]

app = FastAPI(title='VIKOR Decision Support', version='0.2.0')
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_origin_regex=r'https://[a-z0-9-]+(?:\.[a-z0-9-]+)*\.vercel\.app',
    allow_methods=['GET', 'POST'],
    allow_headers=['*'],
)


@app.get('/api/health')
def health():
    return {'status': 'ok', 'method': 'VIKOR'}


def _safe_normalize(values: np.ndarray) -> tuple[np.ndarray, bool]:
    low = float(np.min(values))
    high = float(np.max(values))
    if np.isclose(high, low, rtol=1e-12, atol=1e-12):
        return np.zeros_like(values), True
    return (values - low) / (high - low), False


@app.post('/api/vikor/calculate')
def calculate(request: VikorInput):
    """VIKOR clássico: ponderação de distâncias ao ideal e critérios C1/C2."""
    matrix = np.array([a.values for a in request.alternatives], dtype=float)
    raw_weights = np.array([c.weight for c in request.criteria], dtype=float)
    weights = raw_weights / raw_weights.sum()

    ideal = []
    anti_ideal = []
    distances = np.zeros_like(matrix)
    warnings = []

    for j, criterion in enumerate(request.criteria):
        column = matrix[:, j]
        best = float(np.max(column) if criterion.direction == Direction.benefit else np.min(column))
        worst = float(np.min(column) if criterion.direction == Direction.benefit else np.max(column))
        ideal.append(best)
        anti_ideal.append(worst)
        scale = abs(best - worst)
        if np.isclose(scale, 0, rtol=1e-12, atol=1e-12):
            warnings.append(f'O critério "{criterion.name}" é constante e não diferencia as alternativas.')
            continue
        if criterion.direction == Direction.benefit:
            gap = (best - column) / scale
        else:
            gap = (column - best) / scale
        distances[:, j] = weights[j] * gap

    S = distances.sum(axis=1)
    R = distances.max(axis=1)
    s_norm, s_constant = _safe_normalize(S)
    r_norm, r_constant = _safe_normalize(R)
    if s_constant:
        warnings.append('Todos os índices S são iguais; a contribuição normalizada de S foi definida como zero.')
    if r_constant:
        warnings.append('Todos os índices R são iguais; a contribuição normalizada de R foi definida como zero.')
    Q = request.v * s_norm + (1 - request.v) * r_norm

    indices = sorted(range(len(request.alternatives)), key=lambda i: (float(Q[i]), i))
    ranking = []
    for rank, i in enumerate(indices, start=1):
        ranking.append({
            'rank': rank,
            'alternative': request.alternatives[i].name,
            'S': float(S[i]),
            'R': float(R[i]),
            'Q': float(Q[i]),
            'weighted_distances': [float(x) for x in distances[i]],
        })

    first, second = indices[:2]
    dq = 1.0 / (len(indices) - 1)
    gap = float(Q[second] - Q[first])
    acceptable_advantage = bool(gap >= dq - 1e-12)
    acceptable_stability = bool(
        np.isclose(S[first], S.min(), atol=1e-10, rtol=1e-10)
        or np.isclose(R[first], R.min(), atol=1e-10, rtol=1e-10)
    )

    if acceptable_advantage and acceptable_stability:
        compromise = [request.alternatives[first].name]
        explanation = 'As condições de vantagem e estabilidade aceitáveis foram satisfeitas.'
    elif not acceptable_advantage:
        # Critério original: manter alternativas cuja diferença de Q em relação
        # à primeira posição seja inferior ao limite DQ.
        selected = [i for i in indices if Q[i] - Q[first] < dq + 1e-12]
        if not acceptable_stability and second not in selected:
            selected.append(second)
        compromise = [request.alternatives[i].name for i in selected]
        explanation = 'Não há vantagem aceitável para uma recomendação única.'
    else:
        compromise = [request.alternatives[first].name, request.alternatives[second].name]
        explanation = 'O primeiro lugar não apresenta estabilidade aceitável em S ou R.'

    return {
        'method': 'VIKOR clássico',
        'v': request.v,
        'criteria': [
            {'name': c.name, 'direction': c.direction.value, 'weight': float(w),
             'ideal': ideal[j], 'anti_ideal': anti_ideal[j]}
            for j, (c, w) in enumerate(zip(request.criteria, weights))
        ],
        'ranking': ranking,
        'conditions': {'C1_acceptable_advantage': acceptable_advantage,
                       'C2_acceptable_stability': acceptable_stability,
                       'DQ': dq, 'Q_gap_top_two': gap},
        'compromise_set': compromise,
        'explanation': explanation,
        'warnings': warnings,
    }
