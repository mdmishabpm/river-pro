from typing import Dict, List, Literal, Optional
from pydantic import BaseModel, Field

ScenarioType = Literal["baseline", "clean", "industrial", "rainfall", "spike"]
AlertStatusType = Literal["OPEN", "ACKNOWLEDGED", "DISPATCHED", "RESOLVED"]


class CustomReadingInput(BaseModel):
    ph: float = Field(..., ge=0.0, le=14.0, description="pH value (0-14)")
    dissolved_oxygen: float = Field(..., ge=0.0, le=20.0, description="Dissolved oxygen in mg/L")
    turbidity: float = Field(..., ge=0.0, le=500.0, description="Turbidity in NTU")
    temperature: Optional[float] = Field(None, ge=0.0, le=45.0, description="Water temperature in °C")
    conductivity: Optional[float] = Field(None, ge=0.0, le=5000.0, description="Conductivity in µS/cm")
    nitrates: Optional[float] = Field(None, ge=0.0, le=100.0, description="Nitrates in mg/L")
    ammonia: Optional[float] = Field(None, ge=0.0, le=50.0, description="Ammonia-N in mg/L")
    bod: Optional[float] = Field(None, ge=0.0, le=100.0, description="Biochemical Oxygen Demand in mg/L")


class ScenarioUpdateRequest(BaseModel):
    scenario: ScenarioType


class AlertUpdateRequest(BaseModel):
    status: AlertStatusType
    operator_note: Optional[str] = Field(default="", max_length=300)
    assigned_team: Optional[str] = Field(default="", max_length=100)


class RemediationRequest(BaseModel):
    source_station_id: Optional[str] = None
    scenario: Optional[ScenarioType] = None
    actions: List[Literal[
        "intake_shutoff",
        "industrial_halt",
        "emergency_aeration",
        "lime_neutralization",
    ]] = Field(default_factory=list)


class ParameterCompliance(BaseModel):
    parameter: str
    label: str
    value: float
    unit: str
    safe_range: str
    status: Literal["OPTIMAL", "WATCH", "BREACH"]


class FeatureContribution(BaseModel):
    feature: str
    label: str
    value: float
    baseline: float
    unit: str
    deviation_pct: float
    impact_weight: float


class PollutionSignature(BaseModel):
    primary_source: str
    confidence: float
    probabilities: Dict[str, float]
