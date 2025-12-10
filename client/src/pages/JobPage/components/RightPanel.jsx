import React, { useState, useEffect, useRef } from 'react';
import { FaTrash, FaCheck } from "react-icons/fa";



const RightPanel = ({ 
    mode, //etiket mi dosya nı
    files, //dosyaların listesi
    selectedFileIndex, //seçili olan
    onSelectFile,//tıklanınca ne olacak
    tags, // Projedeki tüm etiketler
    onSelectTag, // Etiket seçilince çalışacak 
    annotations, // Mevcut çizimler (Listelemek için)
    onDeleteAnnotation
}) => {
    const [searchTerm, setSearchTerm] = useState("");
    const inputRef = useRef(null);

   
    useEffect(() => {
        if (mode === 'tag_selection' && inputRef.current) {
            inputRef.current.focus();//klavyeden giriş için
            setSearchTerm("");
        }
    }, [mode]);

   //filtreleme
    const filteredTags = tags.filter(t => t.text.toLowerCase().includes(searchTerm.toLowerCase()));

    
    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && searchTerm.trim()) {
            // Eğer tam eşleşen varsa onu seç, yoksa yeni renk ata ve gönder
            const existing = tags.find(t => t.text.toLowerCase() === searchTerm.toLowerCase());
            if (existing) {
                onSelectTag(existing);
            } else {
                // Rastgele renk
                const color = "#" + Math.floor(Math.random()*16777215).toString(16);
                onSelectTag({ text: searchTerm, color });
            }
        }
    };

    return (
        <div style={{height: '100%', display: 'flex', flexDirection: 'column'}}>
            
            
            {mode === 'tag_selection' && (
                <>
                    <div className="panel-header" style={{background:'#00D2FF', color:'black'}}>
                        Etiket Seç / Ekle
                    </div>
                    <div style={{padding: '10px'}}>
                        <input 
                            ref={inputRef}
                            className="search-input" 
                            placeholder="Etiket ara veya yazıp Enter'a bas..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            onKeyDown={handleKeyDown}
                        />
                        <div className="panel-content" style={{maxHeight:'300px'}}>
                            {filteredTags.map((tag, i) => (
                                /*Listelenen etiketleri tıklanınca seçer*/
                                <div key={i} className="list-item" onClick={() => onSelectTag(tag)}>
                                    <span className="color-dot" style={{background: tag.color}}></span>
                                    <span className="item-text">{tag.text}</span>
                                    <FaCheck style={{marginLeft:'auto', fontSize:'10px', opacity:0.5}} />
                                </div>
                            ))}
                            {filteredTags.length === 0 && (
                                <div style={{fontSize:'12px', color:'#777', textAlign:'center'}}>
                                    "{searchTerm}" yeni etiket olarak eklenecek.
                                </div>
                            )}
                        </div>
                    </div>
                </>
            )}

            
            {mode === 'files' && (
                <>
                    
                    <div style={{flex: 1, display:'flex', flexDirection:'column', borderBottom:'1px solid #333', overflow:'hidden'}}>
                        <div className="panel-header">Bu Resimdeki Etiketler ({annotations.length})</div>
                        <div className="panel-content">
                            {annotations.length === 0 && <div style={{color:'#555', fontSize:'13px', textAlign:'center'}}>Henüz etiket yok.</div>}
                            {annotations.map((anno, i) => (
                                <div key={i} className="list-item" style={{cursor:'default'}}>
                                    <span className="color-dot" style={{background: anno.color}}></span>
                                    <span className="item-text" style={{flex:1}}>{anno.label}</span>
                                    <FaTrash 
                                        style={{cursor:'pointer', color:'#ff4d4d'}} 
                                        onClick={() => onDeleteAnnotation(i)}
                                    />
                                </div>
                            ))}
                        </div>
                    </div>

                    
                    <div style={{height: '50%', display:'flex', flexDirection:'column'}}>
                        <div className="panel-header">Dosyalar</div>
                        <div className="panel-content">
                            {files.map((file, i) => (
                                <div 
                                    key={i} 
                                    className={`list-item ${i === selectedFileIndex ? 'active' : ''}`}
                                    onClick={() => onSelectFile(i)}
                                >
                                    <img src={`http://127.0.0.1:8000/${file.file_path.replace("\\", "/")}`} alt=""/>
                                    <span className="item-text">{file.file_name}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </>
            )}
        </div>
    );
};

export default RightPanel;