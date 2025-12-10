import React, { useEffect, useState } from "react";
import { useNavigate, useLocation } from 'react-router-dom';
import './SideBar.css';
import { FaUserCircle, FaLayerGroup, FaSignOutAlt, FaChevronLeft, FaChevronRight } from "react-icons/fa";

const SideBar = ({ isOpen, toggleSideBar }) => {
    const navigate = useNavigate();
    const location = useLocation();
    const [userName, setUserName] = useState("Kullanıcı");

    useEffect(() => {
        const storedUser = localStorage.getItem("user");
        if (storedUser) {
            try {
                const user = JSON.parse(storedUser);
                setUserName(user.fullName || user.email);
            } catch (err) {
                console.error("İsim Okunamadı");
            }
        }
    }, []);

    const handleLogout = () => {
        if (window.confirm("Çıkış Yapılacak Emin misiniz?")) {
            localStorage.removeItem("user");
            navigate("/login");
        }
    };

    return (
        <div className={`sidebar ${isOpen ? 'open' : 'close'}`}>
            <div className='sidebar-header'>
                {isOpen && <h3>LabelFlow</h3>}
                <div className="toggle-btn" onClick={toggleSideBar}>
                    {isOpen ? <FaChevronLeft /> : <FaChevronRight />}
                </div>
            </div>
            
            <div className="profile-region"> {/* CSS'de profil-region yerine profile-region kullanmıştık dikkat et */}
                <div className="profil-img">
                    <FaUserCircle color='#fff' size={24} />
                </div>
                {isOpen && (
                    <div className="profil-info">
                        <p className="user-name">
                            {userName}
                        </p>
                    </div>    
                )}
            </div>

            <ul className="menu-list">
                {/* Ana Sayfa SİLİNDİ, Sadece Projeler Var */}
                <li 
                    className={location.pathname === '/projects' ? 'active' : ''}
                    onClick={() => navigate('/projects')}
                >
                    <FaLayerGroup size={20} />
                    {isOpen && <span>Projeler</span>}
                </li>  
                
                <li className="logout" onClick={handleLogout}>
                    <FaSignOutAlt size={20} />
                    {isOpen && <span>Oturumu Kapat</span>}
                </li>  
            </ul>
        </div>
    );
}

export default SideBar;