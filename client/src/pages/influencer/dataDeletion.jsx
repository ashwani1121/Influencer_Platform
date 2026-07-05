import axios from "axios"
import React, { useEffect, useState } from "react"
import { API_BASE_URL } from "../../utils/config";
function DataDeletion(){
    const [dataDeletionPolicyHtmlContent, setDataDeletionPolicyHtmlContent] = useState("")
    const fetchDataDeletionPolicy = async () => {
        try{
            const res = await axios.get(`${API_BASE_URL}/configuration`,{
                params: { role: "influencer" },
                headers: {
                    Authorization: `Bearer ${localStorage.getItem("accessToken")}`
                }
            })
            const html = res.data?.data?.data_deletion_policy || ""
            setDataDeletionPolicyHtmlContent(html)
        }catch(err){
            console.error("Failed to fetch Data Deletion policy", err)
        }
    }
    useEffect(() => {
        fetchDataDeletionPolicy()
    }, [])
    return(
        <div className="min-h-screen bg-[#F8F8F8] font-poppins">
            <div className='pt-30 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pb-10'>      
                <div
                className="prose max-w-none"
                dangerouslySetInnerHTML={{
                    __html: dataDeletionPolicyHtmlContent
                }}
            />
            </div>
        </div>
    )
}
export default DataDeletion