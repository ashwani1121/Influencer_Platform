import axios from "axios"
import React, { useEffect, useState } from "react"
import { API_BASE_URL } from "../../utils/config";
function TermsService(){
    const [TermsServicePolicyHtmlContent, setTermsServicePolicyHtmlContent] = useState("")
    const fetchTermsServicePolicy = async () => {
        try{
            const res = await axios.get(`${API_BASE_URL}/configuration`,{
                params: { role: "influencer" },
                headers: {
                    Authorization: `Bearer ${localStorage.getItem("accessToken")}`
                }
            })
            const html = res.data?.data?.terms_and_conditions || ""
            setTermsServicePolicyHtmlContent(html)
        }catch(err){
            console.error("Failed to fetch terms service policy", err)
        }
    }
    useEffect(() => {
        fetchTermsServicePolicy()
    }, [])
    return(
        <div className="min-h-screen bg-[#F8F8F8] font-poppins">
            <div className='pt-30 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pb-10'>      
                <div
                className="prose max-w-none"
                dangerouslySetInnerHTML={{
                    __html: TermsServicePolicyHtmlContent
                }}
            />
            </div>
        </div>
    )
}
export default TermsService