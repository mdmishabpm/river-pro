import csv
import io
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import PlainTextResponse

from .hydrology import (
    SCENARIO_METADATA,
    analyze_station,
    apply_scenario_and_overrides,
    generate_station_history,
    simulate_downstream_impact,
)
from .ml_engine import ml_engine
from .models import (
    AlertUpdateRequest,
    CustomReadingInput,
    RemediationRequest,
    ScenarioType,
    ScenarioUpdateRequest,
)

app = FastAPI(
    title="RIVERGUARD AI",
    description="AI-Powered River Pollution Monitoring, Anomaly Detection & Downstream Plume Intelligence Platform",
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
        "http://127.0.0.1:4173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class PlatformState:
    """In-memory runtime state for simulated telemetry, scenarios, and alert workflows."""

    def __init__(self) -> None:
        self.active_scenario: ScenarioType = "baseline"
        self.custom_readings: Dict[str, Dict[str, float]] = {}
        self.alert_workflow: Dict[str, Dict[str, Any]] = {}
        self.last_updated: str = datetime.now(timezone.utc).isoformat()

    def reset(self) -> None:
        self.active_scenario = "baseline"
        self.custom_readings.clear()
        self.alert_workflow.clear()
        self.last_updated = datetime.now(timezone.utc).isoformat()


STATE = PlatformState()


def get_analyzed_stations(scenario: Optional[str] = None) -> List[Dict[str, Any]]:
    effective_scenario = scenario or STATE.active_scenario
    raw_stations = apply_scenario_and_overrides(effective_scenario, STATE.custom_readings)
    results: List[Dict[str, Any]] = []

    for station in raw_stations:
        analysis = analyze_station(station)
        ml_anomaly = ml_engine.score_anomaly(station)
        signature = ml_engine.classify_pollution_signature(station)
        results.append({
            **station,
            **analysis,
            "anomaly_score": ml_anomaly["anomaly_score"],
            "is_anomalous": ml_anomaly["is_anomalous"],
            "model_confidence": ml_anomaly["model_confidence"],
            "feature_attributions": ml_anomaly["feature_attributions"],
            "pollution_signature": signature,
            "scenario": effective_scenario,
        })

    return results


def build_alerts(stations: List[Dict[str, Any]], scenario: str) -> List[Dict[str, Any]]:
    alerts: List[Dict[str, Any]] = []
    now_iso = datetime.now(timezone.utc).isoformat()

    for station in stations:
        if station["risk"] in ("HIGH", "MEDIUM") or station["is_anomalous"]:
            alert_id = f"ALERT-{station['id']}"
            workflow = STATE.alert_workflow.get(alert_id, {})
            alerts.append({
                "alert_id": alert_id,
                "station_id": station["id"],
                "station_name": station["name"],
                "zone": station["zone"],
                "river_km": station["river_km"],
                "risk": station["risk"],
                "wqi": station["wqi"],
                "anomaly_score": station["anomaly_score"],
                "primary_source": station["pollution_signature"]["primary_source"],
                "title": f"{station['risk']} risk detected at {station['name']} ({station['pollution_signature']['primary_source']})",
                "reasons": station["risk_reasons"],
                "recommended_actions": station["recommended_actions"],
                "status": workflow.get("status", "OPEN"),
                "assigned_team": workflow.get("assigned_team", ""),
                "operator_note": workflow.get("operator_note", ""),
                "updated_at": workflow.get("updated_at", now_iso),
                "scenario": scenario,
                "data_mode": "SIMULATED",
                "timestamp": now_iso,
            })

    # Sort HIGH before MEDIUM, then by anomaly score descending
    risk_order = {"HIGH": 0, "MEDIUM": 1, "LOW": 2}
    alerts.sort(key=lambda a: (risk_order.get(a["risk"], 3), -a["anomaly_score"]))
    return alerts


# --------------------------------------------------
# HEALTH & METADATA
# --------------------------------------------------

@app.get("/")
def home() -> Dict[str, Any]:
    return {
        "project": "RIVERGUARD AI",
        "tagline": "Monitor. Predict. Protect.",
        "version": "2.0.0",
        "status": "online",
        "active_scenario": STATE.active_scenario,
    }


@app.get("/api/health")
def health() -> Dict[str, Any]:
    return {
        "status": "healthy",
        "project": "RIVERGUARD AI",
        "version": "2.0.0",
        "data_mode": "SIMULATED",
        "ml_model_ready": True,
        "active_scenario": STATE.active_scenario,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


@app.get("/api/scenarios")
def list_scenarios() -> Dict[str, Any]:
    return {
        "active_scenario": STATE.active_scenario,
        "scenarios": SCENARIO_METADATA,
    }


@app.post("/api/scenario")
def set_scenario(payload: ScenarioUpdateRequest) -> Dict[str, Any]:
    STATE.active_scenario = payload.scenario
    STATE.last_updated = datetime.now(timezone.utc).isoformat()
    stations = get_analyzed_stations(payload.scenario)
    alerts = build_alerts(stations, payload.scenario)
    return {
        "active_scenario": STATE.active_scenario,
        "scenario_info": SCENARIO_METADATA[STATE.active_scenario],
        "stations": stations,
        "total_alerts": len(alerts),
        "alerts": alerts,
    }


@app.post("/api/reset")
def reset_platform() -> Dict[str, Any]:
    STATE.reset()
    stations = get_analyzed_stations(STATE.active_scenario)
    alerts = build_alerts(stations, STATE.active_scenario)
    return {
        "status": "reset",
        "active_scenario": STATE.active_scenario,
        "stations": stations,
        "alerts": alerts,
    }


# --------------------------------------------------
# RIVER STATIONS & CUSTOM TELEMETRY INJECTION
# --------------------------------------------------

@app.get("/api/stations")
def get_stations(scenario: Optional[ScenarioType] = Query(default=None)) -> Dict[str, Any]:
    effective_scenario = scenario or STATE.active_scenario
    stations = get_analyzed_stations(effective_scenario)
    avg_wqi = round(sum(s["wqi"] for s in stations) / len(stations), 1) if stations else 0.0
    return {
        "data_mode": "SIMULATED",
        "active_scenario": effective_scenario,
        "basin_average_wqi": avg_wqi,
        "stations": stations,
    }


@app.post("/api/stations/{station_id}/readings")
def inject_station_reading(station_id: str, reading: CustomReadingInput) -> Dict[str, Any]:
    stations_before = apply_scenario_and_overrides(STATE.active_scenario, STATE.custom_readings)
    target = next((s for s in stations_before if s["id"] == station_id), None)
    if not target:
        raise HTTPException(status_code=404, detail=f"Station '{station_id}' not found")

    override_payload: Dict[str, float] = {
        "ph": reading.ph,
        "dissolved_oxygen": reading.dissolved_oxygen,
        "turbidity": reading.turbidity,
    }
    for optional_key in ("temperature", "conductivity", "nitrates", "ammonia", "bod"):
        val = getattr(reading, optional_key)
        if val is not None:
            override_payload[optional_key] = val

    STATE.custom_readings[station_id] = override_payload
    STATE.last_updated = datetime.now(timezone.utc).isoformat()

    updated_stations = get_analyzed_stations(STATE.active_scenario)
    updated_station = next(s for s in updated_stations if s["id"] == station_id)
    alerts = build_alerts(updated_stations, STATE.active_scenario)

    return {
        "status": "updated",
        "station": updated_station,
        "stations": updated_stations,
        "alerts": alerts,
    }


@app.delete("/api/stations/{station_id}/readings")
def clear_station_override(station_id: str) -> Dict[str, Any]:
    if station_id not in {s["id"] for s in apply_scenario_and_overrides(STATE.active_scenario)}:
        raise HTTPException(status_code=404, detail=f"Station '{station_id}' not found")
    STATE.custom_readings.pop(station_id, None)
    stations = get_analyzed_stations(STATE.active_scenario)
    return {
        "status": "cleared",
        "stations": stations,
        "alerts": build_alerts(stations, STATE.active_scenario),
    }


@app.get("/api/stations/{station_id}/history")
def get_station_history(
    station_id: str,
    hours: int = Query(default=24, ge=6, le=72),
    scenario: Optional[ScenarioType] = Query(default=None),
) -> Dict[str, Any]:
    effective_scenario = scenario or STATE.active_scenario
    stations = get_analyzed_stations(effective_scenario)
    station = next((s for s in stations if s["id"] == station_id), None)
    if not station:
        raise HTTPException(status_code=404, detail=f"Station '{station_id}' not found")

    return {
        "station_id": station["id"],
        "station_name": station["name"],
        "scenario": effective_scenario,
        "hours": hours,
        "history": generate_station_history(station, hours=hours),
    }


# --------------------------------------------------
# AI PREDICTIONS & ANOMALY ENGINE
# --------------------------------------------------

@app.get("/api/predictions/{station_id}")
def get_station_prediction(
    station_id: str,
    scenario: Optional[ScenarioType] = Query(default=None),
    horizon_hours: int = Query(default=12, ge=4, le=24),
) -> Dict[str, Any]:
    effective_scenario = scenario or STATE.active_scenario
    stations = get_analyzed_stations(effective_scenario)
    station = next((s for s in stations if s["id"] == station_id), None)
    if not station:
        raise HTTPException(status_code=404, detail=f"Station '{station_id}' not found")

    return ml_engine.forecast_station(
        station=station,
        scenario=effective_scenario,
        horizon_hours=horizon_hours,
    )


# --------------------------------------------------
# DOWNSTREAM IMPACT & REMEDIATION SIMULATOR
# --------------------------------------------------

@app.get("/api/downstream-impact")
def get_downstream_impact(
    source_station_id: Optional[str] = Query(default=None),
    scenario: Optional[ScenarioType] = Query(default=None),
) -> Dict[str, Any]:
    effective_scenario = scenario or STATE.active_scenario
    stations = get_analyzed_stations(effective_scenario)
    if source_station_id and not any(s["id"] == source_station_id for s in stations):
        raise HTTPException(status_code=404, detail=f"Station '{source_station_id}' not found")

    impact = simulate_downstream_impact(stations, source_station_id=source_station_id)
    return {
        "data_mode": "SIMULATED",
        "scenario": effective_scenario,
        **impact,
    }


@app.post("/api/remediate")
def run_remediation_simulation(payload: RemediationRequest) -> Dict[str, Any]:
    effective_scenario = payload.scenario or STATE.active_scenario
    stations = get_analyzed_stations(effective_scenario)
    if payload.source_station_id and not any(s["id"] == payload.source_station_id for s in stations):
        raise HTTPException(status_code=404, detail=f"Station '{payload.source_station_id}' not found")

    baseline_impact = simulate_downstream_impact(
        stations,
        source_station_id=payload.source_station_id,
        remediation_actions=[],
    )
    mitigated_impact = simulate_downstream_impact(
        stations,
        source_station_id=payload.source_station_id,
        remediation_actions=payload.actions,
    )

    pop_protected = max(
        0,
        baseline_impact["total_population_at_risk"] - mitigated_impact["total_population_at_risk"],
    )

    return {
        "scenario": effective_scenario,
        "actions_applied": payload.actions,
        "population_protected": pop_protected,
        "baseline": baseline_impact,
        "mitigated": mitigated_impact,
    }


# --------------------------------------------------
# ALERTS & OPERATOR WORKFLOW
# --------------------------------------------------

@app.get("/api/alerts")
def get_alerts(
    scenario: Optional[ScenarioType] = Query(default=None),
    status: Optional[str] = Query(default=None),
) -> Dict[str, Any]:
    effective_scenario = scenario or STATE.active_scenario
    stations = get_analyzed_stations(effective_scenario)
    alerts = build_alerts(stations, effective_scenario)

    if status:
        alerts = [a for a in alerts if a["status"] == status.upper()]

    return {
        "data_mode": "SIMULATED",
        "active_scenario": effective_scenario,
        "total_alerts": len(alerts),
        "alerts": alerts,
    }


@app.patch("/api/alerts/{alert_id}")
def update_alert_workflow(alert_id: str, payload: AlertUpdateRequest) -> Dict[str, Any]:
    stations = get_analyzed_stations(STATE.active_scenario)
    alerts = build_alerts(stations, STATE.active_scenario)
    existing = next((a for a in alerts if a["alert_id"] == alert_id), None)
    if not existing:
        raise HTTPException(status_code=404, detail=f"Alert '{alert_id}' not found or inactive")

    STATE.alert_workflow[alert_id] = {
        "status": payload.status,
        "operator_note": payload.operator_note or "",
        "assigned_team": payload.assigned_team or "",
        "updated_at": datetime.now(timezone.utc).isoformat(),
    }

    refreshed = build_alerts(stations, STATE.active_scenario)
    updated_alert = next((a for a in refreshed if a["alert_id"] == alert_id), None)
    return {
        "status": "updated",
        "alert": updated_alert,
        "alerts": refreshed,
    }


# --------------------------------------------------
# DETECTION SUMMARY & REPORT EXPORT
# --------------------------------------------------

@app.get("/api/detection/summary")
def detection_summary(scenario: Optional[ScenarioType] = Query(default=None)) -> Dict[str, Any]:
    effective_scenario = scenario or STATE.active_scenario
    stations = get_analyzed_stations(effective_scenario)
    alerts = build_alerts(stations, effective_scenario)

    high = sum(1 for s in stations if s["risk"] == "HIGH")
    medium = sum(1 for s in stations if s["risk"] == "MEDIUM")
    low = sum(1 for s in stations if s["risk"] == "LOW")
    avg_wqi = round(sum(s["wqi"] for s in stations) / len(stations), 1) if stations else 0.0
    max_anomaly = max((s["anomaly_score"] for s in stations), default=0.0)

    return {
        "data_mode": "SIMULATED",
        "active_scenario": effective_scenario,
        "detection_method": "HYBRID_ML_AND_REGULATORY_RULES",
        "total_stations": len(stations),
        "high_risk": high,
        "medium_risk": medium,
        "low_risk": low,
        "basin_average_wqi": avg_wqi,
        "peak_anomaly_score": max_anomaly,
        "total_alerts": len(alerts),
    }


@app.get("/api/report/export")
def export_report(
    format: str = Query(default="json", pattern="^(json|csv)$"),
    scenario: Optional[ScenarioType] = Query(default=None),
):
    effective_scenario = scenario or STATE.active_scenario
    stations = get_analyzed_stations(effective_scenario)
    alerts = build_alerts(stations, effective_scenario)
    impact = simulate_downstream_impact(stations)

    if format == "csv":
        buf = io.StringIO()
        writer = csv.writer(buf)
        writer.writerow([
            "Station ID", "Name", "Zone", "River Km", "pH", "DO (mg/L)",
            "Turbidity (NTU)", "Temp (C)", "Conductivity (uS/cm)",
            "Nitrates (mg/L)", "Ammonia (mg/L)", "BOD (mg/L)",
            "WQI", "WQI Grade", "Risk", "ML Anomaly Score", "Primary Pollution Signature",
        ])
        for s in stations:
            writer.writerow([
                s["id"], s["name"], s["zone"], s["river_km"],
                s["ph"], s["dissolved_oxygen"], s["turbidity"], s["temperature"],
                s["conductivity"], s["nitrates"], s["ammonia"], s["bod"],
                s["wqi"], s["wqi_grade"], s["risk"], s["anomaly_score"],
                s["pollution_signature"]["primary_source"],
            ])
        return PlainTextResponse(
            content=buf.getvalue(),
            media_type="text/csv",
            headers={"Content-Disposition": f"attachment; filename=riverguard-report-{effective_scenario}.csv"},
        )

    return {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "project": "RIVERGUARD AI",
        "scenario": effective_scenario,
        "stations": stations,
        "alerts": alerts,
        "downstream_impact": impact,
    }
