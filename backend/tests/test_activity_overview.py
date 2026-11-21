import uuid

import pytest

from apps.accounts.models import User
from apps.boxes.models import Box, Receipt
from apps.boxes.reception import receive_box
from apps.catalog.models import Category, Product
from apps.organizations.models import Branch, Company

ENDPOINT = "/api/v1/overview/activity/"


def make_box(company, branch, actor, sku):
    category, _ = Category.objects.get_or_create(company=company, name="Instruments")
    product = Product.objects.create(company=company, category=category, name=sku, sku=sku)
    return Box.objects.create(
        company=company, branch=branch, product=product, created_by=actor, quantity=1,
    )


@pytest.mark.django_db
def test_activity_uses_seven_days_and_filters_every_collection(client, company):
    root = User.objects.create_superuser("global@example.test", None)
    other = Company.objects.create(name="Separate")
    branches = [
        Branch.objects.create(company=company, name="Callao"),
        Branch.objects.create(company=company, name="Ate"),
        Branch.objects.create(company=other, name="Other"),
    ]
    boxes = [
        make_box(branch.company, branch, root, f"SKU-{index}")
        for index, branch in enumerate(branches)
    ]
    for box in (boxes[0], boxes[2]):
        receive_box(
            actor=root, box_id=box.id, branch_id=box.branch_id, result="RECEIVED",
            reason="", key=uuid.uuid4(), source=Receipt.Source.RECEIPT_API,
        )
    client.force_authenticate(root)
    response = client.get(ENDPOINT)
    assert response.status_code == 200
    assert response["Cache-Control"] == "no-store"
    data = response.json()
    assert data["box_status"] == {"REGISTERED": 1, "RECEIVED": 2, "REJECTED": 0}
    assert [day["count"] for day in data["daily_receipts"]] == [0, 0, 0, 0, 0, 0, 2]
    assert data["time_zone"] == "America/Lima"
    assert {event["internal_id"] for event in data["recent_events"]} == {
        boxes[0].internal_id, boxes[2].internal_id,
    }

    result = client.get(ENDPOINT, {"company": company.pk, "branch": branches[0].pk}).json()
    assert result["box_status"] == {"REGISTERED": 0, "RECEIVED": 1, "REJECTED": 0}
    assert result["daily_receipts"][-1]["count"] == 1
    assert [branch["count"] for branch in result["branch_receipts"]] == [1]
    assert [event["internal_id"] for event in result["recent_events"]] == [boxes[0].internal_id]

    mismatch = client.get(ENDPOINT, {"company": company.pk, "branch": branches[2].pk})
    assert mismatch.status_code == 400
    assert client.get(f"{ENDPOINT}?branch=unknown").status_code == 400
    assert client.get(f"{ENDPOINT}?company={company.pk}&company={other.pk}").status_code == 400


@pytest.mark.django_db
def test_activity_is_global_admin_only(client, company):
    assert client.get(ENDPOINT).status_code == 401
    for role in (User.Role.COMPANY_ADMIN, User.Role.OPERATOR):
        user = User.objects.create_user(
            f"{role.lower()}@example.test", None, company=company, role=role,
        )
        client.force_authenticate(user)
        assert client.get(ENDPOINT, {"company": company.pk}).status_code == 403
