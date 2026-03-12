class SlackService:
    async def send_message(self, channel: str, text: str) -> dict:
        return {"provider": "slack", "channel": channel, "text": text, "status": "queued"}

    async def send_block_message(self, channel: str, blocks: list[dict]) -> dict:
        return {"provider": "slack", "channel": channel, "blocks": blocks, "status": "queued"}
