import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom"; 

import { getProjects, createProject, deleteProject } from "../../api/services";

import { FaPlus, FaSearch, FaEllipsisV, FaTrash, FaTimes } from "react-icons/fa";
import { GrGallery } from "react-icons/gr";
import './ProjectsPage.css';


import DefaultProjectImg from '../../assets/picture/object_detection.jpg'; 

const TAG_COLORS = [
    "#ef4444", "#f97316", "#f59e0b", "#84cc16", "#10b981", 
    "#06b6d4", "#3b82f6", "#6366f1", "#8b5cf6", "#d946ef", "#f43f5e"
];

const ProjectsPage = () => {
    const navigate = useNavigate();
    
    
    const [projects, setProjects] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState(""); 
    const [activeMenuId, setActiveMenuId] = useState(null);

    
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [newProjectName, setNewProjectName] = useState("");
    
   
    const [tags, setTags] = useState([]); 
    const [tagInput, setTagInput] = useState("");

    
    useEffect(() => {
        const closeMenu = () => setActiveMenuId(null);
        document.addEventListener("click", closeMenu);
        return () => document.removeEventListener("click", closeMenu);
    }, []);

    
    useEffect(() => {
        fetchProjects();
    }, []);

    
    const fetchProjects = async () => {
        const storedUser = localStorage.getItem("user");
        if (!storedUser) return;
        
        const user = JSON.parse(storedUser);
        try {
            
            const data = await getProjects(user.id);
            setProjects(data);
        } catch (error) {
            console.error("Projeler yüklenirken hata:", error);
        } finally {
            setLoading(false);
        }
    };

    
    const toggleModal = () => {
        setIsModalOpen(!isModalOpen);
        if (!isModalOpen) {
            setNewProjectName(""); 
            setTags([]); 
            setTagInput("");
        }
    };

 
    const handleAddTag = (e) => {
        e.preventDefault(); 
        const val = tagInput.trim();//yeni öğrendim gereksiz boşlukları silern komut trim()
        if (val && !tags.some(t => t.text === val)) { //val değeri boş mu ve tags değeri daha önce eklenmiş mi
            const randomColor = TAG_COLORS[Math.floor(Math.random() * TAG_COLORS.length)];//Renk Havuzundan rasgele renk verir
            setTags([...tags, { text: val, color: randomColor }]);//eski tagsları yeni listeye ekler silinmemesi için
            setTagInput("");//input temizleme
        }
    };

    const handleRemoveTag = (textToRemove) => {
        setTags(tags.filter(t => t.text !== textToRemove));
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter') {
            e.preventDefault(); //entere basınd-ca tagsi eklesin
            handleAddTag(e);
        }
    };

    
    const handleCreateProject = async () => {
        if (!newProjectName.trim()) {
            alert("Lütfen proje adı girin!");
            return;
        }

        const storedUser = localStorage.getItem("user");
        const user = JSON.parse(storedUser);

        try {
            const descriptionText = tags.map(t => t.text).join(", ");
            const payload = {
                name: newProjectName,
                description: descriptionText || "Etiket Yok"
            };

            
            const newProj = await createProject(payload, user.id);
            
            toggleModal();
            
            navigate(`/upload/${newProj.id}`);

        } catch (error) {
            console.error(error);
            
        }
    };

    
    const handleDeleteProject = async (projectId) => {
        if (window.confirm("Bu projeyi silmek istediğinize emin misiniz?")) {
            try {
                // deleteProject çağrılıyor
                await deleteProject(projectId);
                
                // State güncelle (Tekrar fetch yapmaya gerek yok, filtrele)
                setProjects(projects.filter(p => p.id !== projectId));
            } catch (error) {
                console.error(error);
                alert("Silme başarısız.");
            }
        }
    };

    
    const getProjectCover = (imagePath) => {
        if (imagePath) {
            // Eğer imagePath zaten http ile başlıyorsa (bazı durumlarda) olduğu gibi bırak
            if (imagePath.startsWith("http")) return imagePath;
            return `http://127.0.0.1:8000/${imagePath.replace("\\", "/")}`;
        }
        return DefaultProjectImg;
    };

    const filteredProjects = projects.filter((project) =>
        project.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    if (loading) return <div style={{padding:"20px"}}>Yükleniyor...</div>;

    return (
        <div className="projects-container">
            <div className="projects-header">
                <h2>Projeler</h2>
                {projects.length > 0 && (
                    <div className="header-actions">
                        <div className="search-wrapper">
                            <FaSearch className="search-icon" />
                            <input 
                                type="text" 
                                placeholder="Proje ara..." 
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                        <button className="header-add-btn" onClick={toggleModal}>
                            + Yeni Proje
                        </button>
                    </div>
                )}
            </div>

            <div className="projects-content">
                {projects.length === 0 ? (
                    <div className="empty-state">
                        <div className="empty-icon-circle">
                            <GrGallery size={40} color="black" />
                        </div>
                        <h3>Henüz bir projen yok</h3>
                        <p>Hadi hemen bir tane oluşturalım</p>
                        <button className="big-create-btn" onClick={toggleModal}>
                            <FaPlus /> Yeni Proje Oluştur
                        </button>
                    </div>
                ) : (
                    <>
                        {filteredProjects.length === 0 ? (
                            <p className="no-result-text">"{searchTerm}" ile eşleşen proje bulunamadı.</p>
                        ) : (
                            <div className="projects-grid">
                                {filteredProjects.map((proj) => (
                                    <div 
                                        key={proj.id} 
                                        className="project-card"
                                        onClick={() => navigate(`/project/${proj.id}`)}
                                    >
                                        <div className="card-menu-container">
                                            <button 
                                                className="menu-trigger-btn"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setActiveMenuId(activeMenuId === proj.id ? null : proj.id);
                                                }}
                                            >
                                                <FaEllipsisV />
                                            </button>
                                            
                                            {activeMenuId === proj.id && (
                                                <div className="dropdown-menu">
                                                    <button 
                                                        className="delete-btn"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            handleDeleteProject(proj.id);
                                                        }}
                                                    >
                                                        <FaTrash /> Sil
                                                    </button>
                                                </div>
                                            )}
                                        </div>

                                        <div className="card-preview">
                                            <img 
                                                src={getProjectCover(proj.image)} 
                                                alt="Proje Kapak" 
                                                className="card-cover-img"
                                            />
                                        </div>

                                        <div className="card-footer">
                                            <span className="project-name">{proj.name}</span>
                                            <span className="project-desc">
                                                {proj.description || "Etiket yok"}
                                            </span>
                                            <span className="project-date">
                                                {new Date(proj.created_at || Date.now()).toLocaleDateString()}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </>
                )}
            </div>

            
            {isModalOpen && (
                <div className="modal-overlay">
                    <div className="modal-card small-modal">
                        <div className="modal-header">
                            <h3>Yeni Proje Oluştur</h3>
                            <FaTimes className="close-icon" onClick={toggleModal} />
                        </div>
                        <div className="modal-body">
                            <div className="form-group">
                                <label>Proje Adı</label>
                                <input 
                                    type="text" 
                                    className="custom-input"
                                    placeholder="Örn: Meyve Tespiti" 
                                    value={newProjectName}
                                    onChange={(e) => setNewProjectName(e.target.value)}
                                    autoFocus
                                />
                            </div>
                            <div className="form-group">
                                <label>Etiketler (Sınıflar)</label>
                                <div className="tag-input-wrapper">
                                    <input 
                                        type="text" 
                                        className="custom-input tag-field"
                                        placeholder="Etiket yaz ve Enter'a bas" 
                                        value={tagInput}
                                        onChange={(e) => setTagInput(e.target.value)}
                                        onKeyDown={handleKeyDown}
                                    />
                                    <button className="add-tag-btn" onClick={handleAddTag}>Ekle</button>
                                </div>
                                <div className="tags-list">
                                    {tags.length === 0 && <p className="no-tags-msg">Henüz etiket eklenmedi.</p>}
                                    {tags.map((tag, index) => (
                                        <div key={index} className="tag-chip" style={{ backgroundColor: tag.color }}>
                                            <span>{tag.text}</span>
                                            <FaTimes className="remove-tag-icon" onClick={() => handleRemoveTag(tag.text)} />
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                        <div className="modal-footer">
                            <button className="cancel-btn" onClick={toggleModal}>İptal</button>
                            <button className="create-confirm-btn" onClick={handleCreateProject}>Oluştur</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ProjectsPage;