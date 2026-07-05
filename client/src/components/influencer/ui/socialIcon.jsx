import React from "react";
import PropTypes from "prop-types";
function SocialIcon({ Icon }){
    return(
        <a
            href="#"
            className={`
                w-10 h-10 
                bg-gray-100              
                rounded-full 
                flex items-center justify-center 
                transition-all duration-300 
                hover:bg-gray-200
                hover:scale-110
            `}
            aria-label="Social media link"
        >
        <Icon 
            size={20} 
            className={`
                text-gray-600 
                hover:text-[#5325A4]  
                transition-colors duration-300
            `}
        />
        </a>
    );
}
SocialIcon.propTypes = {
  Icon: PropTypes.elementType.isRequired,
};
export default SocialIcon;