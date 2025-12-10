import React from "react";
import './Button.css';

function Button ({text,onClick,type="button"}){
    return(
        <button 
            className="custom-btn"
            onClick={onClick}
            type={type}
        >
                {text}
        </button>
    );
}
export default Button;