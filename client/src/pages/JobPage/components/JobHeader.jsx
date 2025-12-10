import React from 'react';
import { FaArrowLeft, FaSave, FaMagic } from "react-icons/fa"; // FaFileExport yerine FaMagic
import { useNavigate } from "react-router-dom";

const JobHeader = ({ fileName, onSave, onExport }) => {
    const navigate = useNavigate();

    return (
        <div className="job-header-content">
            <div style={{display:'flex', alignItems:'center', gap:'15px'}}>
                <button onClick={() => navigate("/projects")} className="icon-btn">
                    <FaArrowLeft />
                </button>
                <span className="file-name">{fileName || "Yükleniyor..."}</span>
            </div>
            
            <div style={{display:'flex', gap:'10px'}}>
                
                <button 
                    className="save-btn" 
                    onClick={onExport}
                    style={{
                        backgroundColor: 'rgba(24, 104, 179, 0.1)', 
                        color: '#00D2FF', 
                        borderColor: '#00D2FF'
                    }}
                >
                    <FaMagic /> Dataset Oluştur
                </button>

                <button className="save-btn" onClick={onSave}>
                    <FaSave /> Kaydet
                </button>
            </div>
        </div>
    );
};

export default JobHeader;