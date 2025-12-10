import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import apiClient from "../../api/axios";

import './JobPage.css';

import JobHeader from "./components/JobHeader";
import LeftToolbar from "./components/LeftToolbar";
import CanvasStage from "./components/CanvasStage";
import RightPanel from "./components/RightPanel";

const JobPage = () => {
    const { projectId } = useParams();
    const navigate = useNavigate();

   
    const [images, setImages] = useState([]);
    const [selectedIdx, setSelectedIdx] = useState(0);
    const [tags, setTags] = useState([]);

    // Çizim Araçları
    const [tool, setTool] = useState("hand");
    const [annotations, setAnnotations] = useState([]); 
    const [newAnnotation, setNewAnnotation] = useState(null);

    // Panel Modu
    const [panelMode, setPanelMode] = useState('files');

    
    const currentUrl = images.length > 0 && images[selectedIdx]
        ? `http://127.0.0.1:8000/${images[selectedIdx].file_path.replace(/\\/g, "/")}`
        : null;


    useEffect(() => {
        const loadData = async () => {
            const user = JSON.parse(localStorage.getItem("user"));
            if (!user) return;
            try {
                
                const pRes = await apiClient.get(`/projects?user_id=${user.id}`);
                const proj = pRes.data.find(p => p.id === parseInt(projectId));
                if (proj && proj.description) {
                    const rawTags = proj.description.split(",").map(t => t.trim()).filter(Boolean);
                    const colors = ["#ef4444", "#3b82f6", "#10b981", "#f59e0b", "#d946ef", "#00D2FF"];
                    setTags(rawTags.map((t, i) => ({ text: t, color: colors[i % colors.length] })));
                }
                
                const fRes = await apiClient.get(`/projects/${projectId}/files`);
                setImages(fRes.data);//resimleri listeler
            } catch (e) { console.error(e); }
        };
        loadData();
    }, [projectId]);

   
    useEffect(() => {
        const loadAnnotations = async () => {
            if (images.length === 0) return;
            const fileId = images[selectedIdx].id;
            try {
                const res = await apiClient.get(`/files/${fileId}/annotations`);
                setAnnotations(res.data);//resimlere daha önce çizim var mı 
            } catch (error) { console.error(error); }
        };
        loadAnnotations();
    }, [selectedIdx, images]);




    const handleDrawEnd = () => { setPanelMode('tag_selection'); };

    const handleClassificationClick = () => {
        setTool('classification');
        setNewAnnotation(null);
        setPanelMode('tag_selection'); 
    };

    const handleTagSelect = (tag) => {
       
        if (tool === 'classification') {
            const globalAnno = { type: 'classification', label: tag.text, color: tag.color, id: Date.now() };
            setAnnotations([...annotations, globalAnno]);
            setPanelMode('files');
            if (!tags.find(t => t.text === tag.text)) setTags([...tags, tag]);
            return;
        }

        
        if (!newAnnotation) return;
        let finalAnno = { ...newAnnotation, label: tag.text, color: tag.color };
        
        
        if (finalAnno.type === "bbox") {
            if (finalAnno.width < 0) { finalAnno.x += finalAnno.width; finalAnno.width *= -1; }
            if (finalAnno.height < 0) { finalAnno.y += finalAnno.height; finalAnno.height *= -1; }
        }

        setAnnotations([...annotations, finalAnno]);
        setNewAnnotation(null);
        setPanelMode('files');
        if (!tags.find(t => t.text === tag.text)) setTags([...tags, tag]);
    };

    const handleFileSelect = (index) => {
        setSelectedIdx(index);
        setAnnotations([]);
        setNewAnnotation(null);
        setPanelMode('files');
    };

    const handleSave = async () => {
        if (images.length === 0) return;
        const fileId = images[selectedIdx].id;
        try {
            const payload = annotations.map(anno => ({
                type: anno.type,
                label: anno.label,
                color: anno.color,
                x: anno.x || 0,
                y: anno.y || 0,
                width: anno.width || 0,
                height: anno.height || 0,
                points: anno.points || []
            }));
            await apiClient.post(`/files/${fileId}/annotations`, payload);
            console.log("Kaydetti veri tabanına");
        } catch (error) {
            console.error(error);
            alert("Hata!");
        }
    };

    
    const handleExportClick = () => {
        
        navigate(`/project/${projectId}/augmentation`);
    };

    return (
        <div className="job-layout">
            <div className="header-area">
                <JobHeader 
                    fileName={images[selectedIdx]?.file_name} 
                    onSave={handleSave} 
                    onExport={handleExportClick} 
                />
            </div>

            <div className="toolbar-area">
                <LeftToolbar 
                    activeTool={tool} 
                    setTool={(t) => {
                        setTool(t);
                        setNewAnnotation(null);
                        setPanelMode('files');
                    }} 
                    onClassificationClick={handleClassificationClick}
                />
            </div>

            <div className="canvas-area">
                <CanvasStage
                    imageUrl={currentUrl}
                    tool={tool}
                    annotations={annotations}
                    newAnnotation={newAnnotation}
                    setNewAnnotation={setNewAnnotation}
                    onDrawEnd={handleDrawEnd}
                />
            </div>

            <div className="right-panel-area">
                <RightPanel 
                    mode={panelMode}
                    files={images}
                    selectedFileIndex={selectedIdx}
                    onSelectFile={handleFileSelect}
                    tags={tags}
                    onSelectTag={handleTagSelect}
                    annotations={annotations}
                    onDeleteAnnotation={(i) => setAnnotations(annotations.filter((_, ix) => ix !== i))}
                />
            </div>
        </div>
    );
};

export default JobPage;