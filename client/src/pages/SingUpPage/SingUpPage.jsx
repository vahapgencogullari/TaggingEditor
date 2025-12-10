import React ,{useState} from "react";
import {useNavigate,Link} from 'react-router-dom';
import { registerUser } from '../../api/services';

import SingUpImage from '../../assets/picture/SignUpImage.jpg';
import './SingUpPage.css';
import { FaUser } from "react-icons/fa6";
import { MdEmail } from "react-icons/md";
import { RiLockPasswordFill } from "react-icons/ri";


function SingUpPage(){
    const navigate=useNavigate();
    const [fullName,setFullName]=useState("");
    const [email,setEmail]=useState("");
    const [loading,setLoading]=useState(false);
    const [password,setPassword]=useState("");
    const [error,setError]=useState("");

    const handleSingUp=async(e)=>{
        e.preventDefault();
        setError("");
        setLoading(true);

        try{
            await registerUser({
                name:fullName,
                email:email,
                password:password

            });
            console.log("Kayıt Başarılı");
            
            navigate("/login");

        }
        catch(err){
            if(err.response && err.response.data.detail){
                setError(err.response.data.detail);
            }
            else{
                setError("Bir Hata Oluştu");
            }
        }
        finally{
            setLoading(false);
        }

    };

    return(
        <div className="sing-up-container">
            <div className="sing-up-card">
                <div 
                className="sing-up-left"
                style={{backgroundImage:`url(${SingUpImage})`}}
            ></div>
            <div className="sing-up-right">
                <h2 className="sing-title">Aramıza Katılın</h2>
                <p className="sing-up-subtitle">Hemen Hesap Oluşturun</p>
                <form onSubmit={handleSingUp}>
                    <div className="input-group-sing-up">
                        <FaUser />
                        <input 
                            type="text"
                            placeholder="Adınızı Soyadınızı Giriniz"
                            value={fullName}
                            onChange={(e)=>setFullName(e.target.value)}
                            required
                        />
                            
                    </div>
                    <div className="input-group-sing-up">
                        <MdEmail />
                        <input 
                            type="email"
                            placeholder="ornek@gmail.com"
                            value={email}
                            onChange={(e)=>setEmail(e.target.value)}
                            required
                        />


                    </div>
                    <div className="input-group-sing-up">
                        <RiLockPasswordFill />
                        <input
                            type="password"
                            placeholder="Şifrenizi en az 6 haneli oluşturun"
                            value={password}
                            onChange={(e)=>setPassword(e.target.value)}
                            required
                            minLength={6}
                        />


                    </div>
                    {error && <p className="error-text">{error}</p>}
                    <button type ="submit" disabled={loading} className="sing-up-btn">
                        {loading ? "Kaydediliyor" :"Kayıt Ol" }

                    </button>
                </form>
                <p className="login-prompt">
                    Zaten Hesabım Var mı?<Link to="/login">Giriş Yap</Link>
                </p>
            </div>

            </div>
        </div>
    );

}

export default SingUpPage;