import pytest


@pytest.mark.asyncio
async def test_agents_list_requires_auth(client):
    response = await client.get('/api/v1/agents/')
    assert response.status_code == 401
