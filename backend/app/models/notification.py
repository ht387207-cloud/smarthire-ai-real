import uuid
from datetime import datetime
import enum
from sqlalchemy import Column, String, Text, Boolean, DateTime, Enum, ForeignKey, Uuid
from sqlalchemy.orm import relationship
from app.database import Base


class NotificationType(str, enum.Enum):
    new_job_match = "new_job_match"
    application_status_change = "application_status_change"
    interview_update = "interview_update"
    resume_analysis_complete = "resume_analysis_complete"
    general = "general"


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    user_id = Column(Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    type = Column(
        Enum(NotificationType, name="notification_type", native_enum=False),
        default=NotificationType.general,
        nullable=False,
    )
    title = Column(String(255), nullable=False)
    message = Column(Text, nullable=False)
    is_read = Column(Boolean, default=False, nullable=False, index=True)
    related_job_id = Column(Uuid(as_uuid=True), ForeignKey("jobs.id", ondelete="SET NULL"), nullable=True)
    related_application_id = Column(Uuid(as_uuid=True), ForeignKey("applications.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)

    # Relationships
    user = relationship("User", back_populates="notifications")
    related_job = relationship("Job")
    related_application = relationship("Application")
