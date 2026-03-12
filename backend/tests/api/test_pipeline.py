import pytest


@pytest.mark.asyncio
async def test_pipeline_endpoint_requires_auth(client):
    response = await client.get('/api/v1/applications')
    assert response.status_code == 401
