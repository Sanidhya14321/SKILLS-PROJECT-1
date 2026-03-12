class StripeService:
    async def create_customer(self, org_id: str, email: str) -> dict:
        return {"provider": "stripe", "action": "create_customer", "org_id": org_id, "email": email}

    async def create_subscription(self, customer_id: str, plan: str) -> dict:
        return {"provider": "stripe", "action": "create_subscription", "customer_id": customer_id, "plan": plan}

    async def handle_webhook(self, payload: dict) -> dict:
        return {"provider": "stripe", "action": "handle_webhook", "event": payload.get("type")}
