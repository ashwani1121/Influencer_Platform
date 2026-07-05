import React from "react";
import { Instagram, Youtube, Facebook } from "lucide-react";
import SocialIcon from "../ui/socialIcon";     
import FooterColumn from "../ui/footerColumn";  
import { FOOTER_LINKS } from "../../../constants/navigation";
function Footer(){
    const scrollToTop = () => {
        window.scrollTo({ top: 0, behavior: "smooth" });
    };
    return(
        <footer className="w-full bg-[#FFFFFF] border-t border-gray-200">
            <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-20 md:pt-16 pb-16">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 md:gap-12 lg:gap-16 mb-16">
                    <div className="space-y-6">
                        <button
                            onClick={scrollToTop}
                            className="flex items-center gap-2.5 hover:opacity-90 transition-opacity"
                            aria-label="Go to top"
                        >
                            <div className="w-11 h-11 sm:w-12 sm:h-12 bg-gradient-to-br from-[#5325A4] to-[#2B0A66] rounded-full flex items-center justify-center text-white font-bold text-xl shadow-md">
                                <img
                                    src="/influencer/logo.png"
                                    alt="Logo"
                                    className="w-full h-full object-cover rounded-full"
                                    onError={(e) => {
                                        e.target.style.display = "none";
                                        e.target.nextSibling.style.display = "block";
                                    }}
                                />
                                <span style={{ display: "none" }}>R</span>
                            </div>
                            <span className="text-xl sm:text-2xl font-bold bg-gradient-to-br from-[#5325A4] to-[#2B0A66] bg-clip-text text-transparent">
                                Reel Reward
                            </span>
                        </button>
                        <p className="text-gray-600 text-base leading-relaxed max-w-xs">
                            Connect brands with authentic creators for meaningful collaborations.
                        </p>
                        {/* Social Icons */}
                        <div className="flex items-center gap-5 pt-2">
                        <SocialIcon 
                            Icon={Instagram} 
                            className="text-gray-600 hover:text-transparent hover:bg-gradient-to-r hover:from-[#5325A4] hover:to-[#2B0A66] hover:bg-clip-text transition-all duration-300"
                        />
                        <SocialIcon 
                            Icon={Youtube} 
                            className="text-gray-600 hover:text-transparent hover:bg-gradient-to-r hover:from-[#5325A4] hover:to-[#2B0A66] hover:bg-clip-text transition-all duration-300"
                        />
                        <SocialIcon 
                            Icon={Facebook} 
                            className="text-gray-600 hover:text-transparent hover:bg-gradient-to-r hover:from-[#5325A4] hover:to-[#2B0A66] hover:bg-clip-text transition-all duration-300"
                        />
                        </div>
                    </div>
                    <FooterColumn 
                        title="Product" 
                        links={FOOTER_LINKS.product} 
                    />
                    <FooterColumn 
                        title="Support" 
                        links={FOOTER_LINKS.support} 
                    />
                    <FooterColumn 
                        title="Legal" 
                        links={FOOTER_LINKS.legal} 
                    />
                </div>
                <div className="border-t border-gray-200 pt-8 mt-4">
                    <p className="text-center text-gray-500 text-sm">
                        &copy; {new Date().getFullYear()} Influencer Ad Marketplace. All rights reserved.
                    </p>
                </div>
            </div>
        </footer>
    );
}
export default Footer;