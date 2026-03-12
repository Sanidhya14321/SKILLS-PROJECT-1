class ResendService:
    async def send_email(self, to_email: str, subject: str, body: str) -> dict:
        return {"provider": "resend", "to": to_email, "subject": subject, "status": "queued", "body": body}

    async def send_sequence_message(self, sequence_id: str, message: dict) -> dict:
        return {"provider": "resend", "sequence_id": sequence_id, "message": message, "status": "queued"}
