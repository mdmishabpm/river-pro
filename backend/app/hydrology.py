import math
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional

# --------------------------------------------------
# RIVER BASIN STATIONS (ORDERED UPSTREAM -> DOWNSTREAM)
# --------------------------------------------------

BASE_STATIONS: List[Dict[str, Any]] = [
    {
        "id": "RG-001",
        "name": "Upstream North",
        "zone": "Protected Headwaters & Forest Reserve",
        "river_km": 0.0,
        "lat": 29.9457,
        "lng": 78.1642,
        "elevation_m": 314,
        "flow_m3s": 142.0,
        "velocity_ms": 1.35,
        "critical_asset": "Headwater Ecological Sanctuary",
        "population_served": 12000,
        "sensor_health": 99,
        "battery_pct": 96,
        "ph": 7.2,
        "dissolved_oxygen": 8.1,
        "turbidity": 12.0,
        "temperature": 19.4,
        "conductivity": 215.0,
        "nitrates": 1.8,
        "ammonia": 0.08,
        "bod": 1.9,
    },
    {
        "id": "RG-002",
        "name": "Industrial Zone",
        "zone": "Manufacturing & Effluent Corridor",
        "river_km": 18.5,
        "lat": 29.8612,
        "lng": 78.1205,
        "elevation_m": 286,
        "flow_m3s": 168.0,
        "velocity_ms": 1.15,
        "critical_asset": "Industrial Effluent Outfall #4",
        "population_served": 38000,
        "sensor_health": 97,
        "battery_pct": 91,
        "ph": 6.1,
        "dissolved_oxygen": 4.2,
        "turbidity": 48.0,
        "temperature": 24.8,
        "conductivity": 890.0,
        "nitrates": 7.6,
        "ammonia": 1.45,
        "bod": 8.4,
    },
    {
        "id": "RG-003",
        "name": "City Bridge",
        "zone": "Municipal Water Intake & Urban Core",
        "river_km": 34.0,
        "lat": 29.7945,
        "lng": 78.0810,
        "elevation_m": 264,
        "flow_m3s": 210.0,
        "velocity_ms": 1.25,
        "critical_asset": "Municipal Drinking Water Intake #2",
        "population_served": 185000,
        "sensor_health": 98,
        "battery_pct": 88,
        "ph": 7.0,
        "dissolved_oxygen": 6.5,
        "turbidity": 25.0,
        "temperature": 22.1,
        "conductivity": 430.0,
        "nitrates": 4.9,
        "ammonia": 0.42,
        "bod": 4.1,
    },
    {
        "id": "RG-004",
        "name": "Downstream South",
        "zone": "Agricultural Basin & Irrigation Canal",
        "river_km": 56.0,
        "lat": 29.7120,
        "lng": 78.0290,
        "elevation_m": 241,
        "flow_m3s": 245.0,
        "velocity_ms": 1.40,
        "critical_asset": "South Valley Irrigation Diversion",
        "population_served": 64000,
        "sensor_health": 95,
        "battery_pct": 94,
        "ph": 7.3,
        "dissolved_oxygen": 7.8,
        "turbidity": 16.0,
        "temperature": 21.0,
        "conductivity": 310.0,
        "nitrates": 3.4,
        "ammonia": 0.19,
        "bod": 2.6,
    },
    {
        "id": "RG-005",
        "name": "Estuary Delta",
        "zone": "Wetland Sanctuary & Aquaculture Zone",
        "river_km": 82.0,
        "lat": 29.6280,
        "lng": 77.9650,
        "elevation_m": 218,
        "flow_m3s": 290.0,
        "velocity_ms": 1.10,
        "critical_asset": "Delta Aquaculture & Wetland Reserve",
        "population_served": 42000,
        "sensor_health": 96,
        "battery_pct": 92,
        "ph": 7.4,
        "dissolved_oxygen": 7.6,
        "turbidity": 14.0,
        "temperature": 20.8,
        "conductivity": 345.0,
        "nitrates": 2.8,
        "ammonia": 0.14,
        "bod": 2.3,
    },
]

# Scenario overrides (applied consistently across backend & frontend)
SCENARIO_OVERRIDES: Dict[str, Dict[str, Dict[str, float]]] = {
    "baseline": {},
    "clean": {
        "RG-001": {"ph": 7.3, "dissolved_oxygen": 8.4, "turbidity": 9.0, "temperature": 19.2, "conductivity": 195.0, "nitrates": 1.4, "ammonia": 0.05, "bod": 1.5},
        "RG-002": {"ph": 7.2, "dissolved_oxygen": 8.0, "turbidity": 12.0, "temperature": 20.1, "conductivity": 240.0, "nitrates": 2.1, "ammonia": 0.09, "bod": 2.0},
        "RG-003": {"ph": 7.2, "dissolved_oxygen": 7.9, "turbidity": 11.0, "temperature": 20.4, "conductivity": 255.0, "nitrates": 2.3, "ammonia": 0.11, "bod": 2.1},
        "RG-004": {"ph": 7.3, "dissolved_oxygen": 8.1, "turbidity": 10.0, "temperature": 20.0, "conductivity": 230.0, "nitrates": 1.9, "ammonia": 0.08, "bod": 1.8},
        "RG-005": {"ph": 7.4, "dissolved_oxygen": 8.0, "turbidity": 11.0, "temperature": 20.2, "conductivity": 265.0, "nitrates": 2.0, "ammonia": 0.07, "bod": 1.9},
    },
    "industrial": {
        "RG-001": {"ph": 7.2, "dissolved_oxygen": 8.2, "turbidity": 11.0, "temperature": 19.5, "conductivity": 210.0, "nitrates": 1.8, "ammonia": 0.08, "bod": 1.8},
        "RG-002": {"ph": 5.7, "dissolved_oxygen": 3.1, "turbidity": 72.0, "temperature": 27.6, "conductivity": 1240.0, "nitrates": 11.8, "ammonia": 2.65, "bod": 14.2},
        "RG-003": {"ph": 6.4, "dissolved_oxygen": 4.9, "turbidity": 42.0, "temperature": 24.4, "conductivity": 760.0, "nitrates": 8.2, "ammonia": 1.35, "bod": 8.8},
        "RG-004": {"ph": 6.8, "dissolved_oxygen": 5.9, "turbidity": 28.0, "temperature": 22.3, "conductivity": 520.0, "nitrates": 5.4, "ammonia": 0.68, "bod": 5.2},
        "RG-005": {"ph": 7.1, "dissolved_oxygen": 6.9, "turbidity": 19.0, "temperature": 21.5, "conductivity": 410.0, "nitrates": 3.9, "ammonia": 0.32, "bod": 3.4},
    },
    "rainfall": {
        "RG-001": {"ph": 7.0, "dissolved_oxygen": 7.4, "turbidity": 29.0, "temperature": 18.1, "conductivity": 265.0, "nitrates": 4.5, "ammonia": 0.24, "bod": 3.2},
        "RG-002": {"ph": 6.7, "dissolved_oxygen": 5.8, "turbidity": 62.0, "temperature": 20.5, "conductivity": 590.0, "nitrates": 8.9, "ammonia": 0.92, "bod": 6.4},
        "RG-003": {"ph": 6.8, "dissolved_oxygen": 5.7, "turbidity": 54.0, "temperature": 19.9, "conductivity": 510.0, "nitrates": 7.8, "ammonia": 0.74, "bod": 5.6},
        "RG-004": {"ph": 6.9, "dissolved_oxygen": 6.4, "turbidity": 44.0, "temperature": 19.4, "conductivity": 450.0, "nitrates": 9.4, "ammonia": 0.55, "bod": 4.9},
        "RG-005": {"ph": 7.0, "dissolved_oxygen": 6.8, "turbidity": 36.0, "temperature": 19.6, "conductivity": 395.0, "nitrates": 7.1, "ammonia": 0.41, "bod": 4.0},
    },
    "spike": {
        "RG-001": {"ph": 7.2, "dissolved_oxygen": 8.1, "turbidity": 12.0, "temperature": 19.4, "conductivity": 215.0, "nitrates": 1.8, "ammonia": 0.08, "bod": 1.9},
        "RG-002": {"ph": 6.6, "dissolved_oxygen": 5.6, "turbidity": 34.0, "temperature": 22.8, "conductivity": 610.0, "nitrates": 5.1, "ammonia": 0.72, "bod": 5.4},
        "RG-003": {"ph": 5.4, "dissolved_oxygen": 2.7, "turbidity": 86.0, "temperature": 26.2, "conductivity": 1380.0, "nitrates": 14.5, "ammonia": 3.10, "bod": 16.5},
        "RG-004": {"ph": 6.2, "dissolved_oxygen": 4.6, "turbidity": 51.0, "temperature": 23.6, "conductivity": 840.0, "nitrates": 9.2, "ammonia": 1.55, "bod": 9.6},
        "RG-005": {"ph": 6.8, "dissolved_oxygen": 5.9, "turbidity": 31.0, "temperature": 21.9, "conductivity": 540.0, "nitrates": 6.0, "ammonia": 0.78, "bod": 5.8},
    },
}

SCENARIO_METADATA: Dict[str, Dict[str, str]] = {
    "baseline": {
        "label": "Default Baseline",
        "description": "Default simulated telemetry showing localized industrial stress at RG-002 and moderate urban runoff at RG-003.",
    },
    "clean": {
        "label": "Clean River",
        "description": "Healthy ecological baseline across the entire 82 km river corridor with optimal dissolved oxygen and low turbidity.",
    },
    "industrial": {
        "label": "Industrial Discharge",
        "description": "Simulated chemical/acidic effluent release near RG-002 (km 18.5), impacting conductivity, ammonia, and downstream DO.",
    },
    "rainfall": {
        "label": "Heavy Rainfall",
        "description": "Simulated storm runoff washing suspended solids and agricultural nitrates across all monitoring stations.",
    },
    "spike": {
        "label": "Sudden Pollution Spike",
        "description": "Severe acute contamination event near RG-003 (km 34.0) threatening the Municipal Drinking Water Intake and downstream wetland.",
    },
}


def clamp(value: float, low: float, high: float) -> float:
    return max(low, min(high, value))


def compute_do_saturation_pct(dissolved_oxygen: float, temperature_c: float) -> float:
    """Approximate fresh-water DO saturation percentage (Benson & Krause simplified)."""
    do_sat = 14.652 - 0.41022 * temperature_c + 0.007991 * (temperature_c ** 2) - 0.000077774 * (temperature_c ** 3)
    if do_sat <= 0:
        return 0.0
    return round(clamp((dissolved_oxygen / do_sat) * 100.0, 0.0, 150.0), 1)


def compute_wqi(reading: Dict[str, float]) -> Dict[str, Any]:
    """
    Compute a transparent NSF-inspired Weighted Water Quality Index (0-100).
    Higher is cleaner water.
    """
    ph = reading["ph"]
    do = reading["dissolved_oxygen"]
    turb = reading["turbidity"]
    cond = reading["conductivity"]
    nitrates = reading["nitrates"]
    ammonia = reading["ammonia"]
    bod = reading["bod"]

    # Sub-index curves (0-100)
    ph_score = clamp(100.0 - abs(ph - 7.2) * 36.0, 0.0, 100.0)
    do_score = clamp((do / 9.0) * 100.0, 0.0, 100.0)
    turb_score = clamp(100.0 - (turb / 85.0) * 100.0, 0.0, 100.0)
    cond_score = clamp(100.0 - max(0.0, cond - 200.0) / 11.0, 0.0, 100.0)
    nitrate_score = clamp(100.0 - (nitrates / 15.0) * 100.0, 0.0, 100.0)
    ammonia_score = clamp(100.0 - (ammonia / 2.5) * 100.0, 0.0, 100.0)
    bod_score = clamp(100.0 - (bod / 14.0) * 100.0, 0.0, 100.0)

    wqi = (
        0.24 * do_score
        + 0.18 * ph_score
        + 0.16 * turb_score
        + 0.14 * bod_score
        + 0.12 * ammonia_score
        + 0.08 * cond_score
        + 0.08 * nitrate_score
    )
    wqi = round(clamp(wqi, 0.0, 100.0), 1)

    if wqi >= 85:
        grade = "Excellent"
    elif wqi >= 70:
        grade = "Good"
    elif wqi >= 50:
        grade = "Fair"
    elif wqi >= 30:
        grade = "Marginal"
    else:
        grade = "Poor"

    return {
        "wqi": wqi,
        "wqi_grade": grade,
        "do_saturation_pct": compute_do_saturation_pct(do, reading["temperature"]),
    }


def analyze_station(station: Dict[str, Any]) -> Dict[str, Any]:
    """
    Evaluate water quality against multi-parameter screening rules (WHO/EPA/CPCB-aligned
    demonstration thresholds) and compute WQI + parameter compliance table.
    """
    reasons: List[str] = []
    actions: List[str] = []
    compliance: List[Dict[str, Any]] = []

    ph = float(station["ph"])
    oxygen = float(station["dissolved_oxygen"])
    turbidity = float(station["turbidity"])
    temp = float(station["temperature"])
    conductivity = float(station["conductivity"])
    nitrates = float(station["nitrates"])
    ammonia = float(station["ammonia"])
    bod = float(station["bod"])

    high_flags = 0
    medium_flags = 0

    def add_compliance(param: str, label: str, val: float, unit: str, safe_range: str, status: str):
        compliance.append({
            "parameter": param,
            "label": label,
            "value": round(val, 2),
            "unit": unit,
            "safe_range": safe_range,
            "status": status,
        })

    # pH screening (6.5 - 8.5 safe; 6.8 - 8.2 optimal)
    if ph < 6.5 or ph > 8.5:
        reasons.append(f"pH ({ph:.2f}) breached the safe ecological window (6.5–8.5).")
        actions.append("Verify pH probe calibration and sample for acid/alkali effluent.")
        high_flags += 1
        add_compliance("ph", "pH Level", ph, "pH", "6.5 – 8.5", "BREACH")
    elif ph < 6.8 or ph > 8.2:
        reasons.append(f"pH ({ph:.2f}) is drifting near regulatory limits.")
        medium_flags += 1
        add_compliance("ph", "pH Level", ph, "pH", "6.5 – 8.5", "WATCH")
    else:
        add_compliance("ph", "pH Level", ph, "pH", "6.5 – 8.5", "OPTIMAL")

    # Dissolved Oxygen screening
    if oxygen < 5.0:
        reasons.append(f"Dissolved oxygen is critically low ({oxygen:.1f} mg/L < 5.0 mg/L).")
        actions.append("Investigate organic load / oxygen-demanding discharge; prepare emergency aeration.")
        high_flags += 1
        add_compliance("dissolved_oxygen", "Dissolved Oxygen", oxygen, "mg/L", "≥ 6.0", "BREACH")
    elif oxygen < 6.0:
        reasons.append(f"Dissolved oxygen is reduced ({oxygen:.1f} mg/L < 6.0 mg/L).")
        medium_flags += 1
        add_compliance("dissolved_oxygen", "Dissolved Oxygen", oxygen, "mg/L", "≥ 6.0", "WATCH")
    else:
        add_compliance("dissolved_oxygen", "Dissolved Oxygen", oxygen, "mg/L", "≥ 6.0", "OPTIMAL")

    # Turbidity screening
    if turbidity > 40.0:
        reasons.append(f"Turbidity is severely elevated ({turbidity:.1f} NTU > 40 NTU).")
        actions.append("Inspect upstream banks for sediment plume or suspended solids discharge.")
        high_flags += 1
        add_compliance("turbidity", "Turbidity", turbidity, "NTU", "≤ 25", "BREACH")
    elif turbidity > 25.0:
        reasons.append(f"Turbidity is moderately elevated ({turbidity:.1f} NTU > 25 NTU).")
        medium_flags += 1
        add_compliance("turbidity", "Turbidity", turbidity, "NTU", "≤ 25", "WATCH")
    else:
        add_compliance("turbidity", "Turbidity", turbidity, "NTU", "≤ 25", "OPTIMAL")

    # Conductivity screening
    if conductivity > 800.0:
        reasons.append(f"Electrical conductivity is high ({conductivity:.0f} µS/cm), signaling dissolved ionic/chemical effluent.")
        actions.append("Run ion chromatography / heavy-metal grab sample for industrial salts.")
        high_flags += 1
        add_compliance("conductivity", "Conductivity", conductivity, "µS/cm", "≤ 500", "BREACH")
    elif conductivity > 500.0:
        reasons.append(f"Conductivity is elevated ({conductivity:.0f} µS/cm > 500 µS/cm).")
        medium_flags += 1
        add_compliance("conductivity", "Conductivity", conductivity, "µS/cm", "≤ 500", "WATCH")
    else:
        add_compliance("conductivity", "Conductivity", conductivity, "µS/cm", "≤ 500", "OPTIMAL")

    # Ammonia-N screening
    if ammonia > 1.2:
        reasons.append(f"Ammonia-N concentration ({ammonia:.2f} mg/L) exceeds aquatic toxicity threshold.")
        actions.append("Alert municipal intake operators and trace upstream sewage or chemical discharge.")
        high_flags += 1
        add_compliance("ammonia", "Ammonia-N", ammonia, "mg/L", "≤ 0.5", "BREACH")
    elif ammonia > 0.5:
        reasons.append(f"Ammonia-N is above watch level ({ammonia:.2f} mg/L > 0.50 mg/L).")
        medium_flags += 1
        add_compliance("ammonia", "Ammonia-N", ammonia, "mg/L", "≤ 0.5", "WATCH")
    else:
        add_compliance("ammonia", "Ammonia-N", ammonia, "mg/L", "≤ 0.5", "OPTIMAL")

    # Nitrates screening
    if nitrates > 10.0:
        reasons.append(f"Nitrate concentration ({nitrates:.1f} mg/L) exceeds drinking-water screening cap (10 mg/L).")
        high_flags += 1
        add_compliance("nitrates", "Nitrates", nitrates, "mg/L", "≤ 10.0", "BREACH")
    elif nitrates > 6.0:
        reasons.append(f"Nitrates are elevated ({nitrates:.1f} mg/L), indicating agricultural or urban nutrient loading.")
        medium_flags += 1
        add_compliance("nitrates", "Nitrates", nitrates, "mg/L", "≤ 10.0", "WATCH")
    else:
        add_compliance("nitrates", "Nitrates", nitrates, "mg/L", "≤ 10.0", "OPTIMAL")

    # BOD screening
    if bod > 6.0:
        reasons.append(f"Biochemical Oxygen Demand (BOD {bod:.1f} mg/L) indicates heavy biodegradable organic load.")
        high_flags += 1
        add_compliance("bod", "BOD (5-day)", bod, "mg/L", "≤ 3.0", "BREACH")
    elif bod > 3.0:
        reasons.append(f"BOD is slightly elevated ({bod:.1f} mg/L > 3.0 mg/L).")
        medium_flags += 1
        add_compliance("bod", "BOD (5-day)", bod, "mg/L", "≤ 3.0", "WATCH")
    else:
        add_compliance("bod", "BOD (5-day)", bod, "mg/L", "≤ 3.0", "OPTIMAL")

    # Temperature check (thermal pollution)
    if temp > 27.0:
        reasons.append(f"Thermal stress detected ({temp:.1f} °C), reducing oxygen solubility.")
        medium_flags += 1
        add_compliance("temperature", "Water Temp", temp, "°C", "12 – 26", "WATCH")
    else:
        add_compliance("temperature", "Water Temp", temp, "°C", "12 – 26", "OPTIMAL")

    if high_flags > 0:
        risk = "HIGH"
    elif medium_flags > 0:
        risk = "MEDIUM"
    else:
        risk = "LOW"

    if risk == "LOW":
        reasons.append("All 8 water-quality indicators are within optimal regulatory limits.")
        actions.append("Continue automated 15-minute telemetry polling.")
    elif risk == "MEDIUM":
        actions.append("Increase sampling cadence to 5 minutes and inspect nearby tributaries.")
    else:
        actions.append("Issue early-warning dispatch and trigger downstream intake protection protocol.")

    # Deduplicate actions preserving order
    seen_actions = set()
    unique_actions = []
    for act in actions:
        if act not in seen_actions:
            seen_actions.add(act)
            unique_actions.append(act)

    wqi_info = compute_wqi(station)
    severity_score = round(clamp(100.0 - wqi_info["wqi"], 0.0, 100.0), 1)

    return {
        "risk": risk,
        "severity_score": severity_score,
        "risk_reasons": reasons,
        "recommended_actions": unique_actions,
        "high_flags": high_flags,
        "medium_flags": medium_flags,
        "compliance": compliance,
        **wqi_info,
    }


def apply_scenario_and_overrides(
    scenario: str,
    custom_overrides: Optional[Dict[str, Dict[str, float]]] = None,
) -> List[Dict[str, Any]]:
    """Build station state for a given scenario plus any custom sensor overrides."""
    scenario_map = SCENARIO_OVERRIDES.get(scenario, {})
    custom_overrides = custom_overrides or {}

    resolved: List[Dict[str, Any]] = []
    for base in BASE_STATIONS:
        station = dict(base)
        sid = station["id"]
        if sid in scenario_map:
            station.update(scenario_map[sid])
        if sid in custom_overrides:
            station.update(custom_overrides[sid])
            station["is_custom_override"] = True
        else:
            station["is_custom_override"] = False
        resolved.append(station)
    return resolved


def generate_station_history(station: Dict[str, Any], hours: int = 24) -> List[Dict[str, Any]]:
    """Generate 24-hour deterministic diurnal telemetry history ending at current reading."""
    now = datetime.now(timezone.utc).replace(minute=0, second=0, microsecond=0)
    history: List[Dict[str, Any]] = []

    ph_now = float(station["ph"])
    do_now = float(station["dissolved_oxygen"])
    turb_now = float(station["turbidity"])
    cond_now = float(station["conductivity"])
    temp_now = float(station["temperature"])

    # Ramp any acute stress over the last ~4 hours so the history tells a coherent story
    for idx in range(hours, -1, -1):
        ts = now - timedelta(hours=idx)
        hour_of_day = ts.hour
        diurnal_do = 0.35 * math.sin((hour_of_day - 6) * math.pi / 12.0)
        diurnal_temp = 1.1 * math.sin((hour_of_day - 9) * math.pi / 12.0)
        diurnal_ph = 0.08 * math.sin((hour_of_day - 7) * math.pi / 12.0)

        # Blend from healthy baseline (24h ago) toward current condition in recent 6h
        if idx == 0:
            blend = 1.0
        elif idx <= 6:
            blend = (6 - idx) / 6.0
        else:
            blend = 0.0

        healthy_ph, healthy_do, healthy_turb, healthy_cond = 7.2, 8.0, 12.0, 230.0
        ph_val = healthy_ph + (ph_now - healthy_ph) * blend + (diurnal_ph if idx > 0 else 0.0)
        do_val = healthy_do + (do_now - healthy_do) * blend + (diurnal_do if idx > 0 else 0.0)
        turb_val = healthy_turb + (turb_now - healthy_turb) * blend + (1.2 * math.cos(idx) if idx > 0 else 0.0)
        cond_val = healthy_cond + (cond_now - healthy_cond) * blend + (8.0 * math.sin(idx) if idx > 0 else 0.0)
        temp_val = temp_now + (diurnal_temp if idx > 0 else 0.0)

        history.append({
            "timestamp": ts.isoformat(),
            "time": ts.strftime("%H:%M"),
            "ph": round(clamp(ph_val, 0.0, 14.0), 2),
            "dissolved_oxygen": round(clamp(do_val, 0.5, 16.0), 2),
            "turbidity": round(clamp(turb_val, 1.0, 300.0), 1),
            "conductivity": round(clamp(cond_val, 50.0, 4000.0), 0),
            "temperature": round(clamp(temp_val, 4.0, 40.0), 1),
        })
    return history


def simulate_downstream_impact(
    stations: List[Dict[str, Any]],
    source_station_id: Optional[str] = None,
    remediation_actions: Optional[List[str]] = None,
) -> Dict[str, Any]:
    """
    1D Advection-Dispersion + Streeter-Phelps oxygen sag model from a pollution origin
    station to all downstream stations.
    """
    remediation_actions = remediation_actions or []

    # Choose source station: explicit, or highest-severity station, or RG-002
    if source_station_id:
        source = next((s for s in stations if s["id"] == source_station_id), stations[0])
    else:
        source = max(stations, key=lambda s: (s.get("severity_score", 0), -s["river_km"]))

    source_idx = next(i for i, s in enumerate(stations) if s["id"] == source["id"])
    source_km = float(source["river_km"])

    # Source contamination index (0-100) derived from severity
    base_plume_intensity = max(15.0, float(source.get("severity_score", 20.0)))
    # Mitigation effects
    halt_factor = 0.55 if "industrial_halt" in remediation_actions else 1.0
    neutralize_factor = 0.78 if "lime_neutralization" in remediation_actions else 1.0
    aeration_do_boost = 1.45 if "emergency_aeration" in remediation_actions else 0.0
    intake_closed = "intake_shutoff" in remediation_actions

    effective_intensity = base_plume_intensity * halt_factor * neutralize_factor

    reach_impacts: List[Dict[str, Any]] = []
    total_population_at_risk = 0

    cumulative_hours = 0.0
    prev_station = source

    for idx in range(source_idx, len(stations)):
        st = stations[idx]
        dist_km = float(st["river_km"]) - source_km

        if idx > source_idx:
            seg_dist_m = (float(st["river_km"]) - float(prev_station["river_km"])) * 1000.0
            avg_vel = (float(st["velocity_ms"]) + float(prev_station["velocity_ms"])) / 2.0
            seg_hours = (seg_dist_m / max(avg_vel, 0.2)) / 3600.0
            cumulative_hours += seg_hours
            prev_station = st

        # Dilution by flow ratio + first-order decay & longitudinal dispersion
        flow_dilution = float(source["flow_m3s"]) / max(float(st["flow_m3s"]), 1.0)
        decay = math.exp(-0.045 * cumulative_hours)
        dispersion_factor = 1.0 / math.sqrt(1.0 + 0.12 * cumulative_hours)
        plume_conc_pct = round(clamp(effective_intensity * flow_dilution * decay * dispersion_factor, 0.0, 100.0), 1)

        # Streeter-Phelps inspired oxygen sag at plume arrival
        do_sag = (plume_conc_pct / 100.0) * 3.4 * math.exp(-0.02 * cumulative_hours)
        projected_do = round(clamp(8.0 - do_sag + aeration_do_boost, 1.2, 12.0), 2)
        projected_turb = round(clamp(12.0 + (plume_conc_pct / 100.0) * 72.0, 5.0, 200.0), 1)
        ph_shift = (float(source["ph"]) - 7.2) * (plume_conc_pct / max(effective_intensity, 1.0)) * (0.55 if "lime_neutralization" in remediation_actions else 1.0)
        projected_ph = round(clamp(7.2 + ph_shift, 3.0, 11.0), 2)

        if projected_do < 5.0 or projected_turb > 40.0 or projected_ph < 6.5 or projected_ph > 8.5:
            arrival_risk = "HIGH"
        elif projected_do < 6.0 or projected_turb > 25.0 or projected_ph < 6.8 or projected_ph > 8.2:
            arrival_risk = "MEDIUM"
        else:
            arrival_risk = "LOW"

        # Municipal intake shutoff protects City Bridge drinking water population
        is_intake_station = st["id"] == "RG-003"
        mitigated_exposure = intake_closed and is_intake_station
        if arrival_risk in ("HIGH", "MEDIUM") and not mitigated_exposure:
            total_population_at_risk += int(st.get("population_served", 0))

        eta_h = int(cumulative_hours)
        eta_m = int(round((cumulative_hours - eta_h) * 60))
        eta_label = "Origin (T+0h)" if idx == source_idx else f"T+{eta_h}h {eta_m:02d}m"

        advisory = "No immediate downstream action required."
        if idx == source_idx:
            advisory = "Contamination source zone: isolate discharge and dispatch field sampling."
        elif is_intake_station and arrival_risk != "LOW":
            advisory = (
                "Municipal Intake #2 CLOSED — drinking water supply isolated safely."
                if intake_closed
                else f"CRITICAL: Close Municipal Water Intake #2 before {eta_label}!"
            )
        elif arrival_risk == "HIGH":
            advisory = f"Issue agricultural & ecological warning before plume arrival ({eta_label})."
        elif arrival_risk == "MEDIUM":
            advisory = f"Prepare precautionary monitoring sweep ahead of {eta_label}."

        reach_impacts.append({
            "station_id": st["id"],
            "station_name": st["name"],
            "zone": st["zone"],
            "river_km": st["river_km"],
            "distance_from_source_km": round(dist_km, 1),
            "eta_hours": round(cumulative_hours, 2),
            "eta_label": eta_label,
            "flow_m3s": st["flow_m3s"],
            "velocity_ms": st["velocity_ms"],
            "critical_asset": st["critical_asset"],
            "population_served": st["population_served"],
            "plume_concentration_pct": plume_conc_pct,
            "projected_ph": projected_ph,
            "projected_do": projected_do,
            "projected_turbidity": projected_turb,
            "arrival_risk": "LOW" if mitigated_exposure and arrival_risk == "MEDIUM" else arrival_risk,
            "advisory": advisory,
            "intake_protected": mitigated_exposure,
        })

    # Generate 12-hour plume position curve along river km (every 1h)
    timeline: List[Dict[str, Any]] = []
    avg_basin_velocity_kmh = 1.25 * 3.6  # ~4.5 km/h
    max_km = float(stations[-1]["river_km"])
    for hr in range(0, 15, 2):
        plume_front_km = min(max_km, source_km + avg_basin_velocity_kmh * hr)
        peak_intensity_t = round(clamp(effective_intensity * math.exp(-0.045 * hr) / math.sqrt(1.0 + 0.12 * hr), 0.0, 100.0), 1)
        timeline.append({
            "hour": f"+{hr}h",
            "hours_elapsed": hr,
            "plume_km": round(plume_front_km, 1),
            "peak_intensity_pct": peak_intensity_t,
        })

    return {
        "source_station_id": source["id"],
        "source_station_name": source["name"],
        "source_km": source_km,
        "remediation_applied": remediation_actions,
        "total_population_at_risk": total_population_at_risk,
        "reaches": reach_impacts,
        "plume_timeline": timeline,
    }
