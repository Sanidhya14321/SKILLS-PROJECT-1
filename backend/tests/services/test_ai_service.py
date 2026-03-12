import pytest

from app.ai.chains import extract_cv_chain


@pytest.mark.asyncio
async def test_extract_cv_chain():
    profile = extract_cv_chain('Jane Doe\njane@example.com\nSenior Engineer with Python and FastAPI')
    assert profile.name
