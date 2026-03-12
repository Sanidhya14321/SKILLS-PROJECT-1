import pytest

from app.workers.tasks import embed_candidate_cv


@pytest.mark.asyncio
async def test_embed_candidate_cv():
    result = await embed_candidate_cv('candidate-1', 'sample cv text')
    assert result['embedding_status'] == 'ready'
