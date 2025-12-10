from fastapi import FastAPI, Depends, HTTPException, status, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles 
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session, joinedload 
from typing import List, Optional
from pydantic import BaseModel 
import shutil
import os
import cv2
import numpy as np
import albumentations as A
import zipfile
import io
import random
import json

# Kendi modüllerimiz
import models 
import schemas
from database import engine, SessionLocal

import os

# Klasör yoksa oluştur
if not os.path.exists("uploaded_files"):
    os.makedirs("uploaded_files")
# Veritabanı tablolarını oluştur
models.Base.metadata.create_all(bind=engine)

app = FastAPI()

#Burada SOP yerine CORS kullanıyoruz bu da frontendin backende farklı portlardo olsalar bile istek atmasını sağlıyor
app.add_middleware(
    CORSMiddleware,#Backende istek gelirken araya giren parça isteğe izin veriliyorsa tarayıcıya bildir
    allow_origins=["*"],#Her yerden gelen isteklere izin veriyor
    allow_credentials=True,
    allow_methods=["*"],#Methodlara izin
    allow_headers=["*"],
)

# Dosyaların eriştir
app.mount("/uploaded_files", StaticFiles(directory="uploaded_files"), name="uploaded_files")

# Dependency kullanılmasının nedeni Api isteği geldiğinde yeni db 
#Session açılır ,iş bitince kapanır
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

@app.get("/")
def read_root():
    return {"Hello": "LabelFlow API Çalışıyor"}



@app.post("/register", response_model=schemas.UserOut)
def register_user(user: schemas.UserCreate, db: Session = Depends(get_db)):
    existing_user = db.query(models.User).filter(models.User.email == user.email).first()
    if existing_user:
        raise HTTPException(status_code=400, detail="Bu Email Kayıtlı")
    
    new_user = models.User(
        name=user.name,
        email=user.email,
        password=user.password 
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user

@app.post("/SingUp") 
def login(user_credentials: schemas.UserSingUp, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.email == user_credentials.email).first()

    if not user:
        raise HTTPException(status_code=404, detail="Kullanıcı Bulunamadı")
    if user.password != user_credentials.password:
        raise HTTPException(status_code=401, detail="Şifre Hatalı")

    return {
        "message": "Giriş Başarılı",
        "user": { "id": user.id, "email": user.email, "fullName": user.name }
    }



@app.post("/projects", response_model=schemas.ProjectOut)
def create_project(project: schemas.ProjectCreate, user_id: int, db: Session = Depends(get_db)):
    new_project = models.Project(
        name=project.name,
        description=project.description,#eskiden önemliydi ilk halinde seçim yaptıracaktım
        owner_id=user_id
    )
    db.add(new_project)
    db.commit()
    db.refresh(new_project)
    return new_project

@app.get("/projects", response_model=List[schemas.ProjectOut])
def get_projects(user_id: int, db: Session = Depends(get_db)):
    #Aslonda sql de select *from project where owner_id=user_id;
    projects = db.query(models.Project).filter(models.Project.owner_id == user_id).all()
    
    results = []
    for p in projects:
        p_out = schemas.ProjectOut.from_orm(p)#pydantic modele dönüşüm var
        #burada projenin ilk dosyasını buluyorum
        first_file = db.query(models.File).filter(models.File.project_id == p.id).first()
        if first_file:#eğer dosya olmuşsa
            p_out.image = first_file.file_path #kapak resmi olsun
        results.append(p_out)#JSON
        
    return results#tÜM PROJELERİ DÖNDÜRRÜ

@app.delete("/projects/{project_id}")
def delete_project(project_id: int, db: Session = Depends(get_db)):
    project = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Proje bulunamadı")
    
    db.delete(project)
    db.commit()
    return {"message": "Proje başarıyla silindi"}



UPLOAD_DIR = "uploaded_files"
os.makedirs(UPLOAD_DIR, exist_ok=True)#dosyalara erişim için klosör oluşturuyoruz

@app.post("/projects/{project_id}/upload")
def upload_files(project_id: int, files: List[UploadFile] = File(...), db: Session = Depends(get_db)):
    #URL den gelen ad,multi dosya seçimi frontedten,veri tabanı bağlantısı
    project = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Proje olusturulamadı")

    saved_files = []
    for file in files:
        file_path_on_disk = f"{UPLOAD_DIR}/{project_id}_{file.filename}"
        with open(file_path_on_disk, "wb+") as file_object:
            shutil.copyfileobj(file.file, file_object)#dosya kopyalama
        
        #db'ye ekleme
        new_file = models.File(
            file_name=file.filename,
            file_path=file_path_on_disk,
            project_id=project_id
        )
        db.add(new_file)
        saved_files.append(file.filename)

    db.commit()
    return {"message": "Dosyalar başarıyla yüklendi", "files": saved_files}


@app.get("/projects/{project_id}/files")
def get_project_files(project_id: int, db: Session = Depends(get_db)):
    #dosyayla birlikte db deki etiketleri getiriyor
    files = db.query(models.File).options(joinedload(models.File.annotations)).filter(models.File.project_id == project_id).all()
    return files



class AnnotationCreate(BaseModel):
    type: str                
    label: str               
    color: str               
    x: float = 0
    y: float = 0
    width: float = 0
    height: float = 0
    points: List[float] = [] 

@app.post("/files/{file_id}/annotations")
def save_annotations(file_id: int, data: List[AnnotationCreate], db: Session = Depends(get_db)):
    #hangi dosya üzerinde çizim yapıyorsun,daha önce yapılış etiketler,db açık mı
    #varsa önceki çizimler siliniyor
    db.query(models.Annotation).filter(models.Annotation.file_id == file_id).delete()
    
    for anno in data:
        storage_data = {
            "label": anno.label,#etiketin ismini
            "color": anno.color, #frontedteki renk
        }
        
        if anno.type == "bbox":
            storage_data.update({
                "x": anno.x, "y": anno.y, 
                "width": anno.width, "height": anno.height
            })
        elif anno.type == "polygon":
            storage_data["points"] = anno.points
            
        new_anno = models.Annotation(
            file_id=file_id,
            shape_type=anno.type,
            coordinates=storage_data
        )
        db.add(new_anno)
        
    db.commit()
    return {"message": "Veriler başarıyla kaydedildi."}

@app.get("/files/{file_id}/annotations")
def get_annotations(file_id: int, db: Session = Depends(get_db)):
    
    annotations = db.query(models.Annotation).filter(models.Annotation.file_id == file_id).all()
    
    results = []
    for anno in annotations:
        data = anno.coordinates
        res = {
            "id": anno.id,
            "type": anno.shape_type,
            "label": data.get("label", "Bilinmeyen"),
            "color": data.get("color", "#00FF00"),
            "x": data.get("x", 0),
            "y": data.get("y", 0),
            "width": data.get("width", 0),
            "height": data.get("height", 0),
            "points": data.get("points", [])
        }
        results.append(res)
        
    return results



@app.post("/projects/{project_id}/augment")
def augment_project_data(project_id: int, config: schemas.AugmentationConfig, db: Session = Depends(get_db)):
    project = db.query(models.Project).filter(models.Project.id == project_id).first()
    #proje var mı yok mu kontrolu
    if not project:
        raise HTTPException(status_code=404, detail="Proje bulunamadı")
    #file var mı yok mu kontrolu
    files = db.query(models.File).filter(models.File.project_id == project_id).all()
    if not files:
        raise HTTPException(status_code=400, detail="Projede hiç dosya yok.")

    transforms = []
    #config frontedten geliyor
    if config.flip_h: transforms.append(A.HorizontalFlip(p=0.5))#yatay çeviriyoruz
    if config.flip_v: transforms.append(A.VerticalFlip(p=0.5))#dikey çevir
    if config.rotate: transforms.append(A.Rotate(limit=30, p=0.5)) #30 derece döndür
    if config.blur: transforms.append(A.GaussianBlur(blur_limit=(3, 7), p=0.5))#bulanıklaştır
    if config.brightness: transforms.append(A.RandomBrightnessContrast(p=0.5))#parlaklık
    if config.noise: transforms.append(A.GaussNoise(var_limit=(10.0, 50.0), p=0.5))#parazit

    #Secim yoksa işlem yapma
    if not transforms and config.factor <= 0:
        raise HTTPException(status_code=400, detail="En az bir özellik seçmelisiniz.")

    transform_pipeline = None
    if transforms:            #efektleri birleştir ,bboxında kayması için
        transform_pipeline = A.Compose(transforms, bbox_params=A.BboxParams(format='coco', label_fields=['category_ids']))

    generated_count = 0

    for file in files:
        image = cv2.imread(file.file_path)
        if image is None: continue
        image = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)
        #bu resme ait tüm tagleri çek
        annotations = db.query(models.Annotation).filter(models.Annotation.file_id == file.id).all()


       #Albumentationun anlayacağı formata çeviriyoruz  
        bboxes = []
        category_ids = []

        for anno in annotations:
            data = anno.coordinates
            if anno.shape_type == "bbox":
                #[x,y,w,h]
                bboxes.append([data['x'], data['y'], data['width'], data['height']])
                #id'yi saklayalım ki dönüşüm sonrası kime ait olduğunu bilelim
                category_ids.append(anno.id) 

        for i in range(config.factor):#kaç tene dediyse o kadar resim için for rangr uygulanacak
            try:
                if transform_pipeline:
                    augmented = transform_pipeline(image=image, bboxes=bboxes, category_ids=category_ids)
                    aug_image = augmented['image']#yeni resim tabi aughtmationa uğramış resi
                    aug_bboxes = augmented['bboxes']#Kutusu yani etiketi
                else:
                    aug_image = image
                    aug_bboxes = bboxes

                #yeni dosyayı kaydediyoruz
                new_filename = f"aug_{i}_{random.randint(1000,9999)}_{file.file_name}"
                new_file_path = f"{UPLOAD_DIR}/{project_id}_{new_filename}"
                
                cv2.imwrite(new_file_path, cv2.cvtColor(aug_image, cv2.COLOR_RGB2BGR))#cv2 gbr olduğu için kullanılır aslında buffer ile kaydetme

                new_db_file = models.File(
                    file_name=new_filename,
                    file_path=new_file_path,
                    project_id=project_id
                )
                db.add(new_db_file)
                db.commit() 
                db.refresh(new_db_file)

                for idx, bbox in enumerate(aug_bboxes):
                    original_anno_id = category_ids[idx]
                    original_anno = next((a for a in annotations if a.id == original_anno_id), None)
                    
                    if original_anno:
                        new_coords = original_anno.coordinates.copy()
                        new_coords.update({
                            "x": bbox[0], "y": bbox[1], "width": bbox[2], "height": bbox[3]
                        })#Koordinatları güncelle

                        new_anno_db = models.Annotation(
                            file_id=new_db_file.id,
                            creator_id=original_anno.creator_id,
                            shape_type="bbox",
                            coordinates=new_coords
                        )
                        db.add(new_anno_db)
                
                generated_count += 1 #augmentation sonucu 1 foto daha eklendi

            except Exception as e:
                print(f"Augmentation Hatası: {e}")
                continue

    db.commit()
    return {"message": f"İşlem tamamlandı. {generated_count} yeni veri üretildi."}    




@app.post("/projects/{project_id}/export")
def export_dataset_zip(project_id: int, config: schemas.ExportConfig, db: Session = Depends(get_db)):
    project = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Proje bulunamadı")
    
    # Resmin üzerindeki etiketlwri çek
    files = db.query(models.File).options(joinedload(models.File.annotations)).filter(models.File.project_id == project_id).all()
    if not files:
        raise HTTPException(status_code=400, detail="Projede dosya yok.")

    class_names = []
    if project.description:#eğer tekleri , ile ayrmışsa
        class_names = [t.strip() for t in project.description.split(",") if t.strip()]
    
    if not class_names:
        unique_labels = set()
        for f in files:
            for a in f.annotations:
                lbl = a.coordinates.get("label")
                if lbl: unique_labels.add(lbl)
        class_names = sorted(list(unique_labels))#alfabetik sıralıyoruz

    class_map = {name: idx for idx, name in enumerate(class_names)}
#dosyaları karıştırıyoruz ki train ve test rasgele dapılsin
    random.shuffle(files)#Train - test karışım

    zip_buffer = io.BytesIO()#dosyayı diske yazmadan 
    #zip dosyasına yazma moduna geçiyoruz
    with zipfile.ZipFile(zip_buffer, "w", zipfile.ZIP_DEFLATED) as zip_file:#zipfileye yazılıyor
        
        
        if config.format == "classification":
            for idx, file in enumerate(files):
                #kullanıcının girdiği orana göre train ve teste e ayırıyoruz
                if idx < int(len(files)*config.train_ratio/100): subset = "train"
                else: subset = "test" # Basitleştirilmiş split

                image = cv2.imread(file.file_path)
                if image is None: continue #resim okunamadı ise
                h, w, _ = image.shape#resmin yüksekliğini ve genişliğini tutuyoruz
                
                crop_idx = 0
                for anno in file.annotations:#resimde kaç etiket varsa
                    label = anno.coordinates.get("label")#etiketin ne olduğunu öğreniyoruz
                    if not label: continue
                    #etiketlerin kodinatlarını alıyoruz(pix)
                    x = int(anno.coordinates.get("x", 0))#pixceli tam olacak şekilde alıyoruz
                    y = int(anno.coordinates.get("y", 0))
                    width = int(anno.coordinates.get("width", 0))
                    height = int(anno.coordinates.get("height", 0))
                #eğer polygonsa x ve yenin en büyük değerlerini alıp kutuya çevireceğiz
                    if anno.shape_type == "polygon":
                        points = anno.coordinates.get("points", [])#polygon koordinatları aldık
                        if len(points) >= 4:
                            xs = points[0::2]#o dan başla sona kadar 2şer ikişer
                            ys = points[1::2]
                            x = int(min(xs))#en sol nokta
                            y = int(min(ys))#en üst nokta
                            width = int(max(xs) - x)#en sağdan -en sol
                            height = int(max(ys) - y)#en üstten -en alt
                    #KOordinatların resim sııraını geçmesini engelliyoruz
                    x = max(0, x); y = max(0, y)#x ve y 0 dan küçük olamaz
                    width = min(w - x, width); height = min(h - y, height)

                    if width > 0 and height > 0:
                        crop_img = image[y:y+height, x:x+width]
                        img_encoded = cv2.imencode(".jpg", crop_img)[1].tobytes()#resmi jpg formatına çeviriyoruz
                        clean_filename = file.file_name.rsplit('.', 1)[0]#dosyanın sadece .jpgden önceki kısmını alıyoruz
                        zip_path = f"{subset}/{label}/{clean_filename}_{crop_idx}.jpg"#train mi test mi nereye gidecek
                        zip_file.writestr(zip_path, img_encoded)#zipe koy
                        crop_idx += 1 #id+1 olsun

        
        elif config.format == "yolo":
            zip_file.writestr("classes.txt", "\n".join(class_names))#hepsini classes.txt ye atıyor
            #nerede ve kaç etiket olduğunu bildirmeliyiz
            yaml_content = f"train: ../train/images\nval: ../valid/images\nnc: {len(class_names)}\nnames: {class_names}"
            zip_file.writestr("data.yaml", yaml_content)#data.yaml olarak zip dosyasına atıyor

            total = len(files)#tüm resimleri sayıyor
            tr = int(total * config.train_ratio / 100)#klasörleme için oluyor
            vl = tr + int(total * config.val_ratio / 100)#klosörleme

            for idx, file in enumerate(files):#resimlere numara veriyor
                if idx < tr: subset = "train"#eğer id 70 den küçükse train
                elif idx < vl: subset = "valid"#değilse valid
                else: subset = "test"#eğer 90 dan büyükse de test

                zip_file.write(file.file_path, f"{subset}/images/{file.file_name}")#dosyaları alıyor zipin içine kopyalıyor
                
                yolo_lines = []
                image = cv2.imread(file.file_path)
                if image is None: continue
                h, w, _ = image.shape#resimin yük,ve genişliğini alıyor

                for anno in file.annotations:#etiketlerde gezme
                    label = anno.coordinates.get("label")#tagin adını alıyor
                    if label not in class_map: continue#alamsız veya listede yoksa devam
                    class_id = class_map[label]#data.yaml için index veriyor

                    cx, cy, bw, bh = 0, 0, 0, 0#merkezi noktalar
                    if anno.shape_type == "bbox":#tag typesi bbox mu
                        _x = anno.coordinates.get("x")#sol köse
                        _y = anno.coordinates.get("y")#saol üst
                        _w = anno.coordinates.get("width")#x-x2
                        _h = anno.coordinates.get("height")#y-y2
                        #burada resimin etikete olan tam ortalamasını aldık
                        cx = (_x + _w / 2) / w
                        cy = (_y + _h / 2) / h
                        bw = _w / w
                        bh = _h / h
                    elif anno.shape_type == "polygon":
                        points = anno.coordinates.get("points", [])#kordinatları aldık
                        if len(points) >= 4:
                            xs = points[0::2]
                            ys = points[1::2]
                            min_x, max_x = min(xs), max(xs)#en sol ve en sağ ucu bulunuyor
                            min_y, max_y = min(ys), max(ys)#en alt ve en üst bulunuyor
                            real_w = max_x - min_x#width i bulduk
                            real_h = max_y - min_y#heighti bulduk
                            #yine resmin bütününe bakıyoruz
                            cx = (min_x + real_w / 2) / w
                            cy = (min_y + real_h / 2) / h
                            bw = real_w / w
                            bh = real_h / h

                    yolo_lines.append(f"{class_id} {cx:.6f} {cy:.6f} {bw:.6f} {bh:.6f}")#bboxa çevirdik
                
                txt_name = file.file_name.rsplit('.', 1)[0] + ".txt"#txt formatında labeller
                zip_file.writestr(f"{subset}/labels/{txt_name}", "\n".join(yolo_lines))#zipe attık

       
        elif config.format == "coco":
                                #hangi resimler var listesi,##hangi resimde hangi etiket var 
            coco_datasets = {k: {"images":[], "annotations":[], "categories":[]} for k in ["train", "valid", "test"]}
            for name, id in class_map.items():
                cat = {"id": id, "name": name, "supercategory": "none"}
                for k in coco_datasets: coco_datasets[k]["categories"].append(cat)
            
            anno_id = 1
            total = len(files)
            tr = int(total * config.train_ratio / 100)#trainin biteceği yer
            vl = tr + int(total * config.val_ratio / 100)#validatenin biteceği yer

            for idx, file in enumerate(files):
                if idx < tr: subset = "train"
                elif idx < vl: subset = "valid"
                else: subset = "test"

                zip_file.write(file.file_path, f"{subset}/images/{file.file_name}")#zipe yazıyoruz
                image = cv2.imread(file.file_path)
                if image is None: continue
                h, w, _ = image.shape

                coco_datasets[subset]["images"].append({
                    "id": file.id, "file_name": file.file_name, "width": w, "height": h
                })

                for anno in file.annotations:
                    label = anno.coordinates.get("label")
                    if label not in class_map: continue
                    
                    x = anno.coordinates.get("x", 0)
                    y = anno.coordinates.get("y", 0)
                    wd = anno.coordinates.get("width", 0)
                    ht = anno.coordinates.get("height", 0)
                    
                    coco_anno = {
                        "id": anno_id, "image_id": file.id, "category_id": class_map[label],
                        "bbox": [x, y, wd, ht], "area": wd*ht, "iscrowd": 0, "segmentation": []
                    }
                    if anno.shape_type == "polygon":
                        pts = anno.coordinates.get("points", [])
                        if pts: coco_anno["segmentation"] = [pts]

                    coco_datasets[subset]["annotations"].append(coco_anno)
                    anno_id += 1
            
            for s, d in coco_datasets.items():
                if d["images"]:
                    zip_file.writestr(f"{s}/_annotations.coco.json", json.dumps(d, indent=4))
                    
    zip_buffer.seek(0)
    return StreamingResponse(
        zip_buffer, 
        media_type="application/zip", 
        headers={"Content-Disposition": f"attachment; filename=dataset_{project.name}.zip"}
    )