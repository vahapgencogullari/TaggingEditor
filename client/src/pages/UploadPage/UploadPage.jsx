import React, { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import apiClient from "../../api/axios";
import { FaCloudUploadAlt, FaFileImage, FaArrowRight, FaTrash } from "react-icons/fa";
import './UploadPage.css';

const UploadPage = () => {
    const { projectId } = useParams();
    const navigate = useNavigate();
    
    const [selectedFiles, setSelectedFiles] = useState([]);
    const [uploading, setUploading] = useState(false);

    const handleFileChange = (e) => {
        const files = Array.from(e.target.files);
        setSelectedFiles(prev => [...prev, ...files]);
    };

    const removeFile = (index) => {
        setSelectedFiles(selectedFiles.filter((_, i) => i !== index));
    };

    const handleUploadAndNext = async () => {
        if (selectedFiles.length === 0) {
            alert("Lütfen önce dosya seçin!");
            return;
        }

        setUploading(true);
        const formData = new FormData();
        
        selectedFiles.forEach((file) => {
            formData.append("files", file);
        });

        try {
            await apiClient.post(`/projects/${projectId}/upload`, formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });

            console.log("Dosyalar Başarı ile Yüklendi");
            
            
            navigate(`/project/${projectId}`); 

        } catch (error) {
            console.error("Yükleme hatası:", error);
            alert("Dosyalar yüklenirken bir hata oluştu.");
        } finally {
            setUploading(false);
        }
    };

    return (
        <div className="upload-container">
            <div className="upload-card">
                <div className="upload-header">
                    <h2>Resimlerini Yükle</h2>
                    <p>Proje ID: <strong>{projectId}</strong> için veri seti oluşturuluyor.</p>
                </div>

                <div className="drop-zone">
                    <input 
                        type="file" 
                        id="fileInput" 
                        multiple 
                        accept="image/*"
                        onChange={handleFileChange} 
                        className="file-input-hidden"
                    />
                    <label htmlFor="fileInput" className="drop-label">
                        <FaCloudUploadAlt size={50} color="#2563eb" />
                        <h3>Dosyaları Buraya Sürükle veya Seç</h3>
                        <p>JPG, PNG formatları desteklenir</p>
                    </label>
                </div>

                {selectedFiles.length > 0 && (
                    <div className="file-list-area">
                        <h4>Seçilen Dosyalar ({selectedFiles.length})</h4>
                        <div className="file-list">
                            {selectedFiles.map((file, index) => (
                                <div key={index} className="file-item">
                                    <div className="file-info">
                                        <FaFileImage color="#555" />
                                        <span>{file.name}</span>
                                    </div>
                                    <FaTrash 
                                        className="delete-file-icon" 
                                        onClick={() => removeFile(index)} 
                                    />
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                <div className="action-footer">
                    <button 
                        className="next-btn" 
                        onClick={handleUploadAndNext}
                        disabled={uploading}
                    >
                        {uploading ? "Yükleniyor..." : "Yükle ve Etiketlemeye Geç"} 
                        {!uploading && <FaArrowRight />}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default UploadPage;