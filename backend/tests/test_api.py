from fastapi.testclient import TestClient

from app.main import STATE, app

client = TestClient(app)


def setup_function():
    STATE.reset()


def test_health_and_home():
    home_res = client.get("/")
    assert home_res.status_code == 200
    assert home_res.json()["project"] == "RIVERGUARD AI"

    health_res = client.get("/api/health")
    assert health_res.status_code == 200
    body = health_res.json()
    assert body["status"] == "healthy"
    assert body["ml_model_ready"] is True


def test_stations_include_wqi_and_ml_diagnostics():
    res = client.get("/api/stations")
    assert res.status_code == 200
    data = res.json()
    assert len(data["stations"]) == 5

    upstream = next(s for s in data["stations"] if s["id"] == "RG-001")
    industrial = next(s for s in data["stations"] if s["id"] == "RG-002")

    assert upstream["risk"] == "LOW"
    assert upstream["wqi"] > industrial["wqi"]
    assert industrial["risk"] == "HIGH"
    assert industrial["anomaly_score"] > upstream["anomaly_score"]
    assert len(industrial["feature_attributions"]) == 8
    assert "primary_source" in industrial["pollution_signature"]


def test_clean_scenario_clears_alerts_consistently():
    res = client.post("/api/scenario", json={"scenario": "clean"})
    assert res.status_code == 200
    body = res.json()
    assert body["active_scenario"] == "clean"
    assert body["total_alerts"] == 0
    assert all(s["risk"] == "LOW" for s in body["stations"])

    alerts_res = client.get("/api/alerts")
    assert alerts_res.status_code == 200
    assert alerts_res.json()["total_alerts"] == 0


def test_custom_reading_injection_and_validation():
    bad_res = client.post(
        "/api/stations/RG-001/readings",
        json={"ph": 16.0, "dissolved_oxygen": 7.0, "turbidity": 10.0},
    )
    assert bad_res.status_code == 422

    missing_res = client.post(
        "/api/stations/RG-999/readings",
        json={"ph": 7.0, "dissolved_oxygen": 7.0, "turbidity": 10.0},
    )
    assert missing_res.status_code == 404

    ok_res = client.post(
        "/api/stations/RG-001/readings",
        json={
            "ph": 5.3,
            "dissolved_oxygen": 3.0,
            "turbidity": 75.0,
            "conductivity": 1200.0,
            "ammonia": 2.4,
        },
    )
    assert ok_res.status_code == 200
    updated = ok_res.json()["station"]
    assert updated["risk"] == "HIGH"
    assert updated["is_custom_override"] is True
    assert updated["is_anomalous"] is True

    del_res = client.delete("/api/stations/RG-001/readings")
    assert del_res.status_code == 200


def test_predictions_and_history():
    hist_res = client.get("/api/stations/RG-002/history?hours=24")
    assert hist_res.status_code == 200
    assert len(hist_res.json()["history"]) == 25

    pred_res = client.get("/api/predictions/RG-002?scenario=industrial&horizon_hours=12")
    assert pred_res.status_code == 200
    pred = pred_res.json()
    assert len(pred["forecast"]) == 7
    assert pred["forecast"][0]["time"] == "Now"
    assert pred["forecast"][-1]["time"] == "+12h"
    assert "oxygen_low" in pred["forecast"][-1]
    assert "oxygen_high" in pred["forecast"][-1]


def test_downstream_impact_and_remediation():
    impact_res = client.get("/api/downstream-impact?source_station_id=RG-002&scenario=industrial")
    assert impact_res.status_code == 200
    impact = impact_res.json()
    assert impact["source_station_id"] == "RG-002"
    assert len(impact["reaches"]) == 4  # RG-002 -> RG-005
    assert impact["reaches"][0]["eta_hours"] == 0.0
    assert impact["reaches"][1]["eta_hours"] > 0.0

    rem_res = client.post(
        "/api/remediate",
        json={
            "source_station_id": "RG-002",
            "scenario": "industrial",
            "actions": ["intake_shutoff", "industrial_halt", "emergency_aeration"],
        },
    )
    assert rem_res.status_code == 200
    rem = rem_res.json()
    assert rem["population_protected"] > 0
    assert rem["mitigated"]["total_population_at_risk"] < rem["baseline"]["total_population_at_risk"]


def test_alert_workflow_and_export():
    alerts = client.get("/api/alerts").json()["alerts"]
    assert len(alerts) >= 1
    first_id = alerts[0]["alert_id"]

    patch_res = client.patch(
        f"/api/alerts/{first_id}",
        json={
            "status": "DISPATCHED",
            "assigned_team": "Rapid Hydro Response Unit B",
            "operator_note": "Grab sampling initiated at outfall.",
        },
    )
    assert patch_res.status_code == 200
    assert patch_res.json()["alert"]["status"] == "DISPATCHED"

    csv_res = client.get("/api/report/export?format=csv")
    assert csv_res.status_code == 200
    assert "Station ID,Name,Zone" in csv_res.text
