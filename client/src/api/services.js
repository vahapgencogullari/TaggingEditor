import apiClient from './axios';



export const registerUser=async(UserData)=>{
    const response=await apiClient.post("/register",UserData);
    return response.data;
};

export const SingUp=async(SingUpData)=>{
    const response=await apiClient.post("/SingUp",SingUpData);
    return response.data;
};
export const getProjects=async (userId)=>{
    //Backende'ten al user_id nolu kisinin projelerini getir.
    //await :Cevap gelene kadar bekle
    const response =await apiClient.get(`/projects?user_id=${userId}`);
    //Veriyi bize döndür
    return response.data;
};

export const createProject=async(projectData,userId)=>{
    //Backende user_Id kişisinin adına 
    //project data bilgilerinde 
    const response =await apiClient.post(`/projects?user_id=${userId}`,projectData);
    //oluştur kaydı gönder
    return response.data;
};
export const deleteProject=async(projectId)=>{
    const response = await apiClient.delete(`/projects/${projectId}`);
    return response.data;
};

