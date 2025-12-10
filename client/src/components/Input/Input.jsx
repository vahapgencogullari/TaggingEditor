import React from "react";
import './Input.css'

function Input({label,type,placeholder,onChange,icon}){
    return(
        <div className="input-group">
            <label className="input-label">
                {label}
            </label>
            <div className="input-wrapper">
                <img
                    src={icon}
                    alt="icon"
                    className="input-icon"
                />
                <input 
                    className="custom-input"
                    type={type}
                    placeholder={placeholder}
                    onChange={onChange}
                    style ={{padding:icon ? "40px" :"12px"}}
                />        
            </div>
        </div>
    );
}
export default Input;