class GoogleCalendarService:
    async def create_event(self, calendar_token: dict, event: dict) -> dict:
        return {"provider": "google_calendar", "action": "create_event", "event": event}

    async def list_events(self, calendar_token: dict) -> dict:
        return {"provider": "google_calendar", "action": "list_events", "items": []}

    async def oauth_exchange(self, code: str) -> dict:
        return {"provider": "google_calendar", "action": "oauth_exchange", "code": code}
