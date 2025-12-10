import React, { useState } from "react";
import './LogInPage.css';
import { SingUp } from '../../api/services'; 
import { useNavigate, Link } from 'react-router-dom';
import LogInImage from '../../assets/picture/LogInPage.jpg';
import { MdEmail } from "react-icons/md";
import { RiLockPasswordFill } from "react-icons/ri";

function LogInPage() {
    const navigate = useNavigate();
    const [email, setEmail] = useState("");
    const [loading, setLoading] = useState(false);
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");

    const handleLogIn = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);
        try {
            
            const response = await SingUp({
                email: email,
                password: password
            });
            
            // Kullanıcıyı tarayıcı hafızasına kaydediyo
            localStorage.setItem("user", JSON.stringify(response.user));
            
            console.log("Giriş Başarılı");
            alert("Hoş Geldiniz " + response.user.fullName);
            
            
            navigate("/projects");
            
        } catch (err) {
            if (err.response && err.response.data.detail) {//Özel hata var mı
                setError(err.response.data.detail);
            } else {
                setError("Bir Hata Oluştu");
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="login-page-container">
            <div className="login-card">
                <div 
                    className="left-panel"
                    style={{ backgroundImage: `url(${LogInImage})` }}
                >
                </div>
                <div className="right-panel">
                    <h2 className="title">Tekrar, Hoş Geldiniz</h2>
                    <p className="subtitle">Hesabınıza Giriş Yapmak için</p>
                    <form onSubmit={handleLogIn}>
                        <div className="input-group-login">
                            <MdEmail />
                            <input 
                                type="email"
                                placeholder="ornek@gmail.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                            />
                        </div>
                        <div className="input-group-login">
                            <RiLockPasswordFill />
                            <input
                                type="password"
                                placeholder="Şifrenizi Giriniz"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                            />    
                        </div>    
                        {error && <p className="error-text">{error}</p>}
                        <button type="submit" disabled={loading} className="login-btn">
                            {loading ? "Oturum Açılıyor" : "Giriş Yapın"}
                        </button>
                    </form>    
                    <p className="login-prompt">
                        Hesabınız Yok mu? <Link to="/SingInPage">Hemen Kaydolun</Link>
                    </p>
                </div>    
            </div>
        </div>
    );
}

export default LogInPage;