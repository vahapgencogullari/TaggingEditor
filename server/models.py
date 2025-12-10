from sqlalchemy import Column, Integer, String, ForeignKey, TIMESTAMP, Table, Boolean
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from database import Base


annotation_tags = Table(
    "annotation_tags",
    Base.metadata,
    Column('annotation_id', Integer, ForeignKey('annotations.id', ondelete="CASCADE"), primary_key=True),
    Column('class_id', Integer, ForeignKey('classes.id', ondelete="CASCADE"), primary_key=True)
)

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    password = Column(String, nullable=False)
    is_active = Column(Boolean, default=True)

    
    projects = relationship("Project", back_populates="owner")
    annotations = relationship("Annotation", back_populates="creator")

class Project(Base):
    __tablename__ = "projects"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    description = Column(String, nullable=True)
    created_at = Column(TIMESTAMP, server_default=func.now())
    
   
    owner_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"))
    owner = relationship("User", back_populates="projects")
    
    
    files = relationship("File", back_populates="project", cascade="all, delete")

class File(Base):
    __tablename__ = "files"
    id = Column(Integer, primary_key=True, index=True)
    file_name = Column(String, nullable=False)
    file_path = Column(String, nullable=False)
    uploaded_at = Column(TIMESTAMP, server_default=func.now())

    
    project_id = Column(Integer, ForeignKey("projects.id", ondelete="CASCADE"))
    project = relationship("Project", back_populates="files")
    
    annotations = relationship("Annotation", back_populates="file", cascade="all,delete")

class ClassModel(Base):
    __tablename__ = "classes"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, nullable=False)
    color = Column(String, default="#00FF00")
    
    annotations = relationship("Annotation", secondary=annotation_tags, back_populates="tags")

class Annotation(Base):
    __tablename__ = "annotations"
    id = Column(Integer, primary_key=True, index=True)
    file_id = Column(Integer, ForeignKey("files.id", ondelete="CASCADE"))
    creator_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    shape_type = Column(String, nullable=False)
    coordinates = Column(JSONB, nullable=False)

    file = relationship("File", back_populates="annotations")
    creator = relationship("User", back_populates="annotations")
    tags = relationship("ClassModel", secondary=annotation_tags, back_populates="annotations")