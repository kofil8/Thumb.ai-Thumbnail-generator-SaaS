import json

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy.pool import StaticPool
from sqlmodel import Session, SQLModel, create_engine

import routes
from auth import create_access_token, get_current_user
from database import get_session
from models import User
from routes import router


@pytest.fixture()
def client(monkeypatch):
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    SQLModel.metadata.create_all(engine)

    def session_override():
      with Session(engine) as session:
        yield session

    async def noop_process_job(job_id: str):
        return None

    app = FastAPI()
    app.dependency_overrides[get_session] = session_override
    app.include_router(router)
    monkeypatch.setattr(routes, "process_job", noop_process_job)

    with TestClient(app) as test_client:
        test_client.engine = engine
        yield test_client


def create_user(client: TestClient, credits: int = 2, email: str = "user@example.com") -> User:
    with Session(client.engine) as session:
        user = User(username=email.split("@")[0], email=email, hashed_password="hash", credits=credits)
        session.add(user)
        session.commit()
        session.refresh(user)
        return user


def auth_headers(user: User):
    token = create_access_token({"sub": user.id, "role": user.role})
    return {"Authorization": f"Bearer {token}"}


def test_register_grants_two_credits(client):
    response = client.post(
        "/api/auth/register",
        json={"username": "newcreator", "email": "new@example.com", "password": "secret123"},
    )

    assert response.status_code == 201
    assert response.json()["user"]["credits"] == 2
    assert response.json()["user"]["plan_name"] == "free"


def test_styles_endpoint_returns_catalog(client):
    response = client.get("/api/styles")

    assert response.status_code == 200
    styles = response.json()
    assert len(styles) == 4
    assert {style["key"] for style in styles} >= {"bold_dramatic", "vibrant_energetic", "clean_minimal"}


def test_advanced_brief_creates_three_thumbnails_and_deducts_one_credit(client):
    user = create_user(client, credits=2)

    response = client.post(
        "/api/jobs",
        headers=auth_headers(user),
        json={
            "topic": "AI tools that changed my creator workflow",
            "title_text": "AI WORKFLOW",
            "audience": "solo creators",
            "emotion": "surprised but confident",
            "color_mood": "cyan, red, black",
            "platform": "youtube",
            "selected_styles": ["bold_dramatic", "vibrant_energetic", "clean_minimal"],
            "headshot_url": "https://example.com/headshot.png",
        },
    )

    assert response.status_code == 201

    jobs = client.get("/api/jobs", headers=auth_headers(user)).json()
    assert len(jobs) == 1
    assert jobs[0]["num_thumbnails"] == 3
    assert jobs[0]["selected_styles"] == ["bold_dramatic", "vibrant_energetic", "clean_minimal"]
    assert len(jobs[0]["thumbnails"]) == 3

    refreshed = client.get("/api/auth/me", headers=auth_headers(user)).json()
    assert refreshed["credits"] == 1


def test_selected_styles_are_validated(client):
    user = create_user(client, credits=2)

    response = client.post(
        "/api/jobs",
        headers=auth_headers(user),
        json={
            "topic": "A valid topic",
            "selected_styles": ["bold_dramatic", "unknown_style", "clean_minimal"],
            "headshot_url": "https://example.com/headshot.png",
        },
    )

    assert response.status_code == 400
    assert "Unknown style keys" in response.json()["detail"]


def test_job_delete_requires_ownership(client):
    owner = create_user(client, credits=2, email="owner@example.com")
    other = create_user(client, credits=2, email="other@example.com")
    create_response = client.post(
        "/api/jobs",
        headers=auth_headers(owner),
        json={
            "topic": "Delete test",
            "selected_styles": ["bold_dramatic", "vibrant_energetic", "clean_minimal"],
            "headshot_url": "https://example.com/headshot.png",
        },
    )
    job_id = create_response.json()["job_id"]

    forbidden = client.delete(f"/api/jobs/{job_id}", headers=auth_headers(other))
    assert forbidden.status_code == 403

    deleted = client.delete(f"/api/jobs/{job_id}", headers=auth_headers(owner))
    assert deleted.status_code == 204


def test_stripe_webhook_activates_subscription_and_refreshes_credits(client, monkeypatch):
    user = create_user(client, credits=0)

    class FakeWebhook:
        @staticmethod
        def construct_event(payload, signature, secret):
            return json.loads(payload)

    class FakeStripe:
        Webhook = FakeWebhook

    monkeypatch.setattr(routes, "stripe", FakeStripe)
    monkeypatch.setattr(routes, "STRIPE_SECRET_KEY", "sk_test")
    monkeypatch.setattr(routes, "STRIPE_WEBHOOK_SECRET", "whsec_test")

    completed = client.post(
        "/api/billing/webhook",
        headers={"stripe-signature": "test"},
        json={
            "type": "checkout.session.completed",
            "data": {
                "object": {
                    "metadata": {"user_id": user.id, "plan": "pro"},
                    "customer": "cus_test",
                    "status": "active",
                }
            },
        },
    )
    assert completed.status_code == 200

    refreshed = client.get("/api/auth/me", headers=auth_headers(user)).json()
    assert refreshed["plan_name"] == "pro"
    assert refreshed["credits"] == 50

    invoice = client.post(
        "/api/billing/webhook",
        headers={"stripe-signature": "test"},
        json={"type": "invoice.payment_succeeded", "data": {"object": {"customer": "cus_test"}}},
    )
    assert invoice.status_code == 200
    assert client.get("/api/auth/me", headers=auth_headers(user)).json()["credits"] == 50
