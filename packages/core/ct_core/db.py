import uuid
from datetime import datetime, timezone

from sqlalchemy import JSON, Boolean, Column, DateTime, String, create_engine, text
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from ct_core.config import DB_PATH


class Base(DeclarativeBase):
    pass


class ScenarioRow(Base):
    __tablename__ = "scenarios"

    id = Column(String(36), primary_key=True)
    name = Column(String(255), nullable=False)
    created_at = Column(DateTime, nullable=False)
    patches = Column(JSON, nullable=False, default=list)
    is_baseline = Column(Boolean, nullable=False, default=False)


BASELINE_ID = "baseline"


def get_engine(db_path=DB_PATH):
    engine = create_engine(
        f"sqlite:///{db_path}",
        connect_args={"check_same_thread": False},
    )
    with engine.connect() as conn:
        conn.execute(text("PRAGMA journal_mode=WAL"))
        conn.commit()
    return engine


def init_db(engine) -> sessionmaker[Session]:
    Base.metadata.create_all(engine)
    SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)
    with SessionLocal() as session:
        baseline = session.get(ScenarioRow, BASELINE_ID)
        if baseline is None:
            session.add(
                ScenarioRow(
                    id=BASELINE_ID,
                    name="Baseline",
                    created_at=datetime.now(timezone.utc),
                    patches=[],
                    is_baseline=True,
                )
            )
            session.commit()
    return SessionLocal


def create_scenario(session: Session, name: str, copy_from: str | None = None) -> ScenarioRow:
    source_id = copy_from or BASELINE_ID
    source = session.get(ScenarioRow, source_id)
    if source is None:
        raise ValueError(f"Scenario not found: {source_id}")
    row = ScenarioRow(
        id=str(uuid.uuid4()),
        name=name,
        created_at=datetime.now(timezone.utc),
        patches=list(source.patches),
        is_baseline=False,
    )
    session.add(row)
    session.commit()
    session.refresh(row)
    return row


def scenario_to_dict(row: ScenarioRow) -> dict:
    return {
        "id": row.id,
        "name": row.name,
        "created_at": row.created_at,
        "patches": row.patches or [],
        "is_baseline": row.is_baseline,
    }
