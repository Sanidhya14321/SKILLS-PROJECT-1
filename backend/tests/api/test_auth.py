import pytest


@pytest.mark.asyncio
async def test_register_success(client):
    payload = {'email': 'user@example.com', 'password': 'Password123!', 'org_name': 'Acme'}
    response = await client.post('/api/v1/auth/register', json=payload)
    assert response.status_code == 200
    assert response.json()['data']['access_token']


@pytest.mark.asyncio
async def test_login_wrong_password(client):
    payload = {'email': 'missing@example.com', 'password': 'wrong'}
    response = await client.post('/api/v1/auth/login', json=payload)
    assert response.status_code in [401, 422]
