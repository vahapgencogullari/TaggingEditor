from sqlalchemy import create_engine #veritabanına bağlantı kapısı
from sqlalchemy.orm import Session, base, declarative_base,sessionmaker
#declarative_base :Veritabanı dosyalarını oluşturmak için kullandığımız taslak
#sessionmaker :engine üzerinden sana çalışma alanı verir.Izolasyon ve Taslak alanı sunar

SQLALCHEMY_DATABASE_URL="postgresql://postgres:sifre@localhost/labeling_app"


engine=create_engine(SQLALCHEMY_DATABASE_URL)
#Bağlantı kuruldu üstte

SessionLocal=sessionmaker(autocommit=False,autoflush=False,bind=engine)
#autocommit=Veri tabanına yapılan değişiklikleri otomatik kaydeder
#autoflush=Veri tabanına yapılan değişiklikleri otomatik kaydeder
#bind=engine:Veritabanına bağlantı kuruldu

Base=declarative_base()
#User ve File tablolarını oluşturmak için kullanılır
