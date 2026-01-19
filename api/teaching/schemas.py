from ninja import Schema


class LearnerSummaryOut(Schema):
    id: int
    username: str
    first_name: str
    last_name: str
    email: str
    language_level: str
    permission_status: str
