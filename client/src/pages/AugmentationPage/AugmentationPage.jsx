import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import apiClient from "../../api/axios";
import { FaMagic, FaArrowLeft, FaImages, FaSlidersH, FaCheckCircle } from "react-icons/fa";
import './AugmentationPage.css';

const AugmentationPage = () => {
    const { projectId } = useParams();//projeId
    const navigate = useNavigate();
    
    const [loading, setLoading] = useState(false);
    const [previewImg, setPreviewImg] = useState(null);//onlemize için
    const [stats, setStats] = useState({ fileCount: 0 });//kaç resim olduğu indosu
    
    
    const [config, setConfig] = useState({
        flip_h: false,
        flip_v: false,
        rotate: false,
        blur: false,
        brightness: false,
        noise: false,
        factor: 2 // Çoğaltma katsayısı
    });

    useEffect(() => {
       
        const fetchInfo = async () => {
            try {
                //backendeki dosyaları çek
                const res = await apiClient.get(`/projects/${projectId}/files`);
                if (res.data.length > 0) {
                    //ilk resmin yolun al
                    setPreviewImg(`http://127.0.0.1:8000/${res.data[0].file_path.replace(/\\/g, "/")}`);
                    setStats({ fileCount: res.data.length });//toplam dosya saysı
                }
            } catch (err) { console.error(err); }
        };
        fetchInfo();
    }, [projectId]);

    const handleToggle = (key) => {
        setConfig(prev => ({ ...prev, [key]: !prev[key] }));//hangi özellik tıklandıysa tersini alır
    };

    const handleGenerate = async () => {
        // En az bir özellik seçili mi kontrolü
        if (!Object.values(config).some(v => v === true && typeof v === 'boolean') && config.factor > 0) {
            // Sadece factor artırıldıysa sorun yok, ama genelde augmentation özelliği istenir.
            // Yine de kullanıcı sadece kopyalamak isteyebilir, o yüzden katı kural koymuyorum.
        }

        const newTotal = stats.fileCount * (config.factor + 1);//yeni dataset boyutumuz

        if (window.confirm(`Mevcut ${stats.fileCount} adet veriniz, işlem sonunda yaklaşık ${newTotal} adete çıkacak. Onaylıyor musunuz?`)) {
            setLoading(true);//Yükleniyor
            try {
                const response = await apiClient.post(`/projects/${projectId}/augment`, config);
                alert(response.data.message);
                
                
                navigate(`/project/${projectId}/export`); 

            } catch (error) {
                console.error("Hata Oluştu "+error);
                
            } finally {
                setLoading(false);
            }
        }
    };

    return (
        <div className="aug-container">
            <div className="aug-header">
                <button onClick={() => navigate(`/project/${projectId}`)} className="back-btn">
                    <FaArrowLeft /> Projeye Dön
                </button>
                <h2><FaMagic />Augmentation</h2>
            </div>

            <div className="aug-content">
                
                <div className="aug-settings-panel">
                    <div className="panel-title">
                        <FaSlidersH /> Dönüştürme Seçenekleri
                    </div>
                    
                    <div className="settings-grid">
                        <div className={`setting-card ${config.flip_h ? 'active' : ''}`} onClick={() => handleToggle('flip_h')}>
                            <div className="setting-icon">↔️</div>
                            <span>Ters Çevir</span>
                            <div className="toggle-indicator"></div>
                        </div>

                        <div className={`setting-card ${config.flip_v ? 'active' : ''}`} onClick={() => handleToggle('flip_v')}>
                            <div className="setting-icon">↕️</div>
                            <span>Dikey Çevir</span>
                            <div className="toggle-indicator"></div>
                        </div>

                        <div className={`setting-card ${config.rotate ? 'active' : ''}`} onClick={() => handleToggle('rotate')}>
                            <div className="setting-icon">🔄</div>
                            <span>Döndür(±30°)</span>
                            <div className="toggle-indicator"></div>
                        </div>

                        <div className={`setting-card ${config.blur ? 'active' : ''}`} onClick={() => handleToggle('blur')}>
                            <div className="setting-icon">💧</div>
                            <span>Bulanıklaştır</span>
                            <div className="toggle-indicator"></div>
                        </div>

                        <div className={`setting-card ${config.brightness ? 'active' : ''}`} onClick={() => handleToggle('brightness')}>
                            <div className="setting-icon">☀️</div>
                            <span>Kontrast</span>
                            <div className="toggle-indicator"></div>
                        </div>

                        <div className={`setting-card ${config.noise ? 'active' : ''}`} onClick={() => handleToggle('noise')}>
                            <div className="setting-icon">〰️</div>
                            <span>Noise</span>
                            <div className="toggle-indicator"></div>
                        </div>
                    </div>

                    <div className="factor-section">
                        <label>Augmentation Fabrikası (Her resimden kaç tane üretilsin?)</label>
                        <div className="range-slider">
                            <input 
                                type="range" min="1" max="10" step="1" 
                                value={config.factor} 
                                onChange={(e) => setConfig({...config, factor: parseInt(e.target.value)})}
                            />
                            <span className="factor-badge">{config.factor}x</span>
                        </div>
                        <p className="info-text">
                            Şu anki {stats.fileCount} resimden → +{stats.fileCount * config.factor} yeni resim üretilecek.
                        </p>
                    </div>

                    <button 
                        className="generate-btn" 
                        onClick={handleGenerate} 
                        disabled={loading}
                    >
                        {loading ? "Veri Seti İşleniyor..." : "Export Et"}
                    </button>
                </div>

                
                <div className="aug-preview-panel">
                    <div className="panel-title">
                        <FaImages /> Önizleme 
                    </div>
                    <div className="preview-area">
                        {previewImg ? (
                            <div className="image-comparison">
                                <div className="img-box">
                                    <span>Orijinal</span>
                                    <img src={previewImg} alt="Orijinal" />
                                </div>
                                <div className="arrow">➔</div>
                                <div className="img-box augmented">
                                    <span>Augmented </span>
                                    <img src={previewImg} alt="İşlenmiş" style={{
                                        filter: config.blur ? 'blur(2px)' : 'none',
                                        transform: `${config.flip_h ? 'scaleX(-1)' : ''} ${config.rotate ? 'rotate(15deg)' : ''}`
                                    }} />
                                    <div className="overlay-badge"><FaMagic /></div>
                                </div>
                            </div>
                        ) : (
                            <p>Önizleme için projede resim yok.</p>
                        )}
                        <div className="info-box">
                            <h4><FaCheckCircle /> Bilgilendirme</h4>
                            <p>Bu işlem sunucu tarafında <strong> pythonun Albumentations</strong> kütüphanesi kullanılarak yapılır. Etiketleriniz python tarafından  otomatik olarak yeni resim koordinatlarına göre yeniden hesaplanır.</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AugmentationPage;