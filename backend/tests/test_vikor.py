from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

NOTEBOOK = {
    'criteria': [
        {'name':'Preço','weight':0.4,'direction':'cost'},
        {'name':'Desempenho','weight':0.4,'direction':'benefit'},
        {'name':'Bateria','weight':0.2,'direction':'benefit'},
    ],
    'alternatives': [
        {'name':'A','values':[3000,6,6]},
        {'name':'B','values':[3500,10,10]},
        {'name':'C','values':[4000,6,8]},
    ],
    'v': 0.5,
}


def test_ranking_and_compromise():
    response = client.post('/api/vikor/calculate', json=NOTEBOOK)
    assert response.status_code == 200, response.text
    data = response.json()
    assert [r['alternative'] for r in data['ranking']] == ['B', 'A', 'C']
    assert data['compromise_set'] == ['B']
    assert data['conditions']['C1_acceptable_advantage']
    assert data['conditions']['C2_acceptable_stability']
    by_name = {r['alternative']: r for r in data['ranking']}
    assert abs(by_name['A']['S'] - 0.6) < 1e-9
    assert abs(by_name['B']['S'] - 0.2) < 1e-9
    assert abs(by_name['C']['S'] - 0.9) < 1e-9
    assert abs(by_name['A']['Q'] - 11/14) < 1e-9


def test_constant_criterion_handled():
    example = {**NOTEBOOK, 'alternatives': [
        {'name':'A','values':[3000,6,4]},
        {'name':'B','values':[3500,10,4]},
        {'name':'C','values':[4000,6,4]},
    ]}
    response = client.post('/api/vikor/calculate', json=example)
    assert response.status_code == 200
    assert response.json()['warnings']


def test_invalid_matrix_is_rejected():
    example = {**NOTEBOOK, 'alternatives': [{'name':'A', 'values':[1]}, {'name':'B','values':[2]}]}
    assert client.post('/api/vikor/calculate', json=example).status_code == 422


def test_zero_weights_rejected():
    example = {**NOTEBOOK, 'criteria': [
        {'name':c['name'], 'direction':c['direction'], 'weight':0} for c in NOTEBOOK['criteria']
    ]}
    assert client.post('/api/vikor/calculate', json=example).status_code == 422


def test_ties_are_safe():
    example = {
        'criteria': [{'name':'A','weight':1,'direction':'benefit'}, {'name':'B','weight':1,'direction':'benefit'}],
        'alternatives': [{'name':'X','values':[1,1]}, {'name':'Y','values':[1,1]}],
        'v':0.5,
    }
    response = client.post('/api/vikor/calculate', json=example)
    assert response.status_code == 200
    assert len(response.json()['compromise_set']) == 2
