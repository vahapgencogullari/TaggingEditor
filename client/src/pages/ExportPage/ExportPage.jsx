import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import apiClient from '../../api/axios';
import { FaDownload, FaArrowLeft, FaBoxOpen, FaThLarge, FaProjectDiagram, FaExclamationCircle } from 'react-icons/fa';
import './ExportPage.css';

const ExportPage = () => {
    const { projectId } = useParams();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);

    const [dataStats, setDataStats] = useState({
        hasClassification: false,
        hasBBox: false,
        hasPolygon: false,
        totalFiles: 0
    });

    const [format, setFormat] = useState('');
    const [split, setSplit] = useState({ train: 70, val: 20, test: 10 });//Default split

    useEffect(() => {
        const analyzeProject = async () => {
            try {
                // Backend artık annotations ile birlikte yolluyor
                const res = await apiClient.get(`/projects/${projectId}/files`);
                const files = res.data;

                let c = false, b = false, p = false;

                files.forEach(file => {
                    if (file.annotations && file.annotations.length > 0) {
                        file.annotations.forEach(anno => {
                            if (anno.shape_type === 'bbox') b = true;
                            else if (anno.shape_type === 'polygon') p = true;
                            else if (anno.shape_type === 'classification') c = true;
                        });
                    }
                });

                if (p) b = true; // Polygon varsa BBox da olabilir
                if (b || p) c = true; // BBox varsa Classification  olabilir

                setDataStats({
                    hasClassification: c,
                    hasBBox: b,
                    hasPolygon: p,
                    totalFiles: files.length
                });

                
                if (b) setFormat('yolo');
                else if (c) setFormat('classification');

            } catch (err) {
                console.error("Analiz hatası:", err);
            }
        };
        analyzeProject();
    }, [projectId]);


    const handleSliderChange = (e, type) => {
        let val = parseInt(e.target.value);
        if (type === 'train') {
            const remaining = 100 - val;
            setSplit({ train: val, val: Math.floor(remaining / 2), test: Math.ceil(remaining / 2) });
        }
    };

    const handleDownload = async () => {
        if (!format) return;
        setLoading(true);
        try {
            //backeddeki oranı güncellememiz lazım
            const response = await apiClient.post(`/projects/${projectId}/export`, {
                format: format,
                train_ratio: split.train,
                val_ratio: split.val,
                test_ratio: split.test
            }, { responseType: 'blob' });

            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `dataset_project_${projectId}.zip`);//Dosya Adi
            document.body.appendChild(link);
            link.click();
            link.remove();
           console.log("İndirme Başladı")
        } catch (error) {
            console.error("Hata"+error);
            
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="export-container">
            <div className="export-header">
                <button onClick={() => navigate(`/project/${projectId}`)} className="back-btn">
                    <FaArrowLeft /> Projeye Dön
                </button>
                <h2>Dataset İndir / Dönüştür</h2>
            </div>

            <div className="export-grid">
                
                <div className="export-card">
                    <h3>1. Format Seç</h3>
                    <p className="sub-text">Veri tipine uygun formatlar aktif edilmiştir.</p>
                    
                    <div className="format-options">
                        
                        <div 
                            className={`format-option ${!dataStats.hasBBox ? 'disabled' : ''} ${format === 'yolo' ? 'active' : ''}`}
                            onClick={() => dataStats.hasBBox && setFormat('yolo')}
                        >
                            <div className="icon"><FaProjectDiagram /></div>
                            <div className="info">
                                <h4>BBOX Formatı</h4>
                                <p>(YOLOv8/v11) (.txt). { !dataStats.hasBBox && <span className="warn-text">(Çizim yok)</span> }</p>
                            </div>
                        </div>

                        <div 
                            className={`format-option ${format === 'classification' ? 'active' : ''}`}
                            onClick={() => setFormat('classification')}
                        >
                            <div className="icon"><FaThLarge /></div>
                            <div className="info">
                                <h4>Classification Formatı</h4>
                                <p>Etiketlere göre Klasörlenmiş Dosyalar(ResNet)</p>
                            </div>
                        </div>

                        <div 
                            className={`format-option ${!dataStats.hasBBox ? 'disabled' : ''} ${format === 'coco' ? 'active' : ''}`}
                            onClick={() => dataStats.hasBBox && setFormat('TensorFlow')}
                        >
                            <div className="icon"><FaBoxOpen /></div>
                            <div className="info">
                                <h4>PLOYGON Formatı</h4>
                                <p>
                                    (TensorFlow,ONNX) (.json)
                                    { !dataStats.hasPolygon && dataStats.hasBBox && <span className="warn-text" style={{color:'#f59e0b'}}> (Polygon yok, BBox içerir)</span> }
                                    { !dataStats.hasBBox && <span className="warn-text">(Çizim yok)</span> }
                                </p>
                            </div>
                        </div>

                    </div>
                    
                    {!dataStats.hasBBox && !dataStats.hasPolygon && (
                        <div className="alert-box">
                            <FaExclamationCircle />
                            <span>Bu projede çizim yok. Sadece Classification indirebilirsiniz.</span>
                        </div>
                    )}
                </div>

                <div className="export-card">
                    <h3>2. Veri Bölümleme (Split)</h3>
                    <p className="sub-text">Model eğitimi için veriyi ayır.</p>

                    <div className="split-visual">
                        <div style={{width: `${split.train}%`, background: '#10b981'}}>Train %{split.train}</div>
                        <div style={{width: `${split.val}%`, background: '#f59e0b'}}>Val %{split.val}</div>
                        <div style={{width: `${split.test}%`, background: '#ef4444'}}>Test %{split.test}</div>
                    </div>

                    <div className="slider-group">
                        <label>Eğitim Seti (Train) Oranı:</label>
                        <input 
                            type="range" min="10" max="90" 
                            value={split.train} 
                            onChange={(e) => handleSliderChange(e, 'train')} 
                        />
                    </div>

                    <div className="summary-box">
                        <p>Format: <strong>{format ? format.toUpperCase() : 'SEÇİLMEDİ'}</strong></p>
                        <p>Dosya Sayısı: <strong>{dataStats.totalFiles}</strong></p>
                    </div>
                    <button 
                        className="download-btn" 
                        onClick={handleDownload}
                        disabled={loading || !format}
                    >
                        {loading ? (
                    <>
                   
                        <span className="spinner">⏳</span> 
            
                        
                        <span>Hazırlanıyor..</span>
                    </>
                        ) : (
                         <><FaDownload /> ZIP Olarak İndir</>
                        )}
                    </button>
                    
                </div>
            </div>
        </div>
    );
};

export default ExportPage;