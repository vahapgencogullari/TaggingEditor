from pydantic import BaseModel, EmailStr
from typing import List, Optional
from datetime import datetime


class UserCreate(BaseModel):
    name: str
    email: str
    password: str

class UserSingUp(BaseModel):
    email: EmailStr
    password: str

class UserOut(BaseModel):
    id: int
    name: str
    email: EmailStr
    is_active: bool
    class Config:
        from_attributes = True


class ProjectCreate(BaseModel):
    name: str
    description: Optional[str] = None



class ProjectOut(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    created_at: datetime
    owner_id: int
    image: Optional[str] = None  #kapak resmi gibi bi eklemek için yaptım
    
    class Config:
        from_attributes = True

class AugmentationConfig(BaseModel):
    flip_h: bool = False
    flip_v: bool = False
    rotate: bool = False
    blur: bool = False
    brightness: bool = False
    noise: bool = False
    factor: int = 2


class ExportConfig(BaseModel):
    format: str  
    train_ratio: int = 80
    val_ratio: int = 10
    test_ratio: int = 10
    
    