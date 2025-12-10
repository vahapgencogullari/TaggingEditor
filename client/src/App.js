import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Outlet } from "react-router-dom";


import SideBar from './components/SideBar/SideBar';


import LogInPage from './pages/LogInPage/LogInPage';
import SingUpPage from './pages/SingUpPage/SingUpPage';
import ProjectsPage from './pages/ProjectsPage/ProjectsPage';
import UploadPage from './pages/UploadPage/UploadPage';
import JobPage from './pages/JobPage/JobPage';
import AugmentationPage from './pages/AugmentationPage/AugmentationPage';
import ExportPage from './pages/ExportPage/ExportPage';

const MainLayout = () => {
  const [isOpen, setIsOpen] = useState(true);

  const toggleSideBar = () => {
    setIsOpen(!isOpen);
  };

  return (
    
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
      
      <SideBar isOpen={isOpen} toggleSideBar={toggleSideBar} />
      
      
      <div style={{ 
          flex: 1, 
          marginLeft: isOpen ? "250px" : "70px", 
          transition: "margin-left 0.3s ease",
          
          height: "100%",       
          overflowY: "auto",    
          overflowX: "hidden"   
      }}>
        <Outlet />
      </div>
    </div>
  );
};

function App() {
  return (
    <Router>
        <Routes>
            
            
            <Route path="/login" element={<LogInPage />} />
            <Route path="/SingInPage" element={<SingUpPage />} />
            <Route path="/" element={<LogInPage />} /> 

           
            
            <Route element={<MainLayout />}>
                
                <Route path="/projects" element={<ProjectsPage />} />
                
                
                <Route path="/upload/:projectId" element={<UploadPage />} />
                
                
                <Route path="/project/:projectId" element={<JobPage />} />

               
                <Route path="/project/:projectId/augmentation" element={<AugmentationPage />} />

                
                <Route path="/project/:projectId/export" element={<ExportPage />} />
            </Route>

            
            
            <Route path="*" element={<LogInPage />} />
        </Routes>
    </Router>
  );
}

export default App;