import axios from "axios"
import React, { useEffect, useState } from "react"
import { API_BASE_URL } from "../../utils/config";
function PrivacyPolicy() {
    const [privacyPolicyHtmlContent, setPrivacyPolicyHtmlContent] = useState("")

    const fetchPrivacyPolicy = async () => {
        try {
            const res = await axios.get(
                `${API_BASE_URL}/configuration`,
                {
                    params: { role: "influencer" }, // IMPORTANT
                    headers: {
                        Authorization: `Bearer ${localStorage.getItem("accessToken")}`
                    }
                }
            )

            const html = res.data?.data?.privacy_policy || ""
            setPrivacyPolicyHtmlContent(html)

        } catch (err) {
            console.error("Failed to fetch privacy policy", err)
        }
    }

    useEffect(() => {
        fetchPrivacyPolicy()
    }, [])

    return (
        <div className="min-h-screen bg-[#F8F8F8] font-poppins">
            <div className='pt-30 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pb-10'>      <div
                className="prose max-w-none"
                dangerouslySetInnerHTML={{
                    __html: privacyPolicyHtmlContent
                }}
            />
            </div>

        </div>
    )
}

export default PrivacyPolicy