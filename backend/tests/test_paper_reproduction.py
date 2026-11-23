"""Reprodução científica: Tang et al. (2026), Scientific Reports, Tabelas 2, 6, 7 e 8.

Somente a etapa VIKOR é reproduzida; pesos BWM são entradas publicadas.
"""
import json
from pathlib import Path
import pytest
from fastapi.testclient import TestClient
from app.main import app

fixture_path = Path(__file__).resolve().parents[2] / 'examples' / 'tang_2026_artigo.json'
fixture = json.loads(fixture_path.read_text(encoding='utf-8'))
client = TestClient(app)


def reproduce(v=None):
    payload = {key: fixture[key] for key in ('criteria', 'alternatives', 'v')}
    if v is not None:
        payload['v'] = v
    res = client.post('/api/vikor/calculate', json=payload)
    assert res.status_code == 200, res.text
    return res.json()


def test_all_seven_published_results_match_after_rounding():
    result = reproduce()
    assert [x['alternative'] for x in result['ranking']] == [
        x['alternative'] for x in fixture['published_results']
    ]
    actual = {x['alternative']: x for x in result['ranking']}
    for published in fixture['published_results']:
        row = actual[published['alternative']]
        assert row['rank'] == published['rank']
        for key in ('S', 'R', 'Q'):
            assert abs(row[key] - published[key]) <= 0.000500001, (
                f"{published['alternative']} {key}: publicado={published[key]} calculado={row[key]}"
            )


def test_acceptable_advantage_and_stability_match_article():
    result = reproduce()
    expected = fixture['published_conditions']
    assert result['compromise_set'] == expected['compromise_set']
    assert result['conditions']['C1_acceptable_advantage'] is False
    assert result['conditions']['C2_acceptable_stability'] is True
    assert result['conditions']['DQ'] == pytest.approx(1/6, abs=1e-12)
    assert result['conditions']['Q_gap_top_two'] == pytest.approx(expected['Q_gap_top_two'], abs=0.00006)


def test_criteria_directions_and_weights_are_preserved():
    result = reproduce()
    assert sum(c['weight'] for c in result['criteria']) == pytest.approx(1)
    assert [x['weight'] for x in result['criteria']] == pytest.approx(
        [.26, .18, .16, .14, .10, .09, .07]
    )
    assert [x['direction'] for x in result['criteria']] == ['benefit']*5 + ['cost']*2
    assert len(result['ranking']) == 7
    assert result['warnings'] == []


@pytest.mark.parametrize('v, first, second', [
    (0, 'A2','A1'),(.25,'A2','A1'),(.5,'A1','A2'),(.75,'A1','A2')
])
def test_published_v_sensitivity_top_two_for_standard_settings(v, first, second):
    ranking = reproduce(v)['ranking']
    assert [x['alternative'] for x in ranking[:2]] == [first,second]


def test_v_one_differs_from_article_table_10_for_second_place():
    # Table 10: A1/A2. In the reproducible classical VIKOR model with
    # Table 2 + Table 6 weights/matrix, Q(v=1) equals normalized S,
    # where A7 is second in S (Table 7). A1/A7 is the correct result.
    ranking = reproduce(1)['ranking']
    assert [x['alternative'] for x in ranking[:2]] == ['A1','A7']
