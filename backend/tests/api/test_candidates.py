import pytest


@pytest.mark.asyncio
async def test_candidates_unauthenticated(client):
    response = await client.get('/api/v1/candidates')
    assert response.status_code == 401
