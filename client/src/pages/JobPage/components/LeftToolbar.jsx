import React from 'react';
import { FaHandPaper, FaVectorSquare, FaDrawPolygon, FaTag } from "react-icons/fa";

const LeftToolbar = ({ activeTool, setTool, onClassificationClick }) => {
    return (
        <div className="toolbar-content">
            <button 
                className={`tool-btn ${activeTool === 'hand' ? 'active' : ''}`}
                onClick={() => setTool('hand')}
                title="Gezinme"
            >
                <FaHandPaper size={20} />
            </button>

            <button 
                className={`tool-btn ${activeTool === 'bbox' ? 'active' : ''}`}
                onClick={() => setTool('bbox')}
                title="BBOX"
            >
                <FaVectorSquare size={18} />
            </button>

            <button 
                className={`tool-btn ${activeTool === 'polygon' ? 'active' : ''}`}
                onClick={() => setTool('polygon')}
                title="POLYGON"
            >
                <FaDrawPolygon size={20} />
            </button>

            
            <button 
                className={`tool-btn ${activeTool === 'classification' ? 'active' : ''}`}
                onClick={onClassificationClick}
                title="CLASSIFICATION"
            >
                <FaTag size={18}/>
            </button>
        </div>
    );
};

export default LeftToolbar;