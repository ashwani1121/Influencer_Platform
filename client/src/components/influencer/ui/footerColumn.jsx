import React from "react";
import PropTypes from "prop-types";
function FooterColumn({ title, links }){
    return(
        <div>
            <h3 className="font-semibold text-gray-900 text-lg mb-5 tracking-tight">
                {title}
            </h3>
            <ul className="space-y-3">
                {links.map((link, index) => (
                    <li key={index}>
                        <a
                            href="#"
                            className="
                                text-gray-600 hover:text-transparent 
                                hover:bg-gradient-to-r hover:from-[#5325A4] hover:to-[#2B0A66] 
                                hover:bg-clip-text 
                                font-normal transition-all duration-300
                                inline-block
                            "
                        >
                        {link}
                        </a>
                    </li>
                ))}
            </ul>
        </div>
    );
}
FooterColumn.propTypes = {
  title: PropTypes.string.isRequired,
  links: PropTypes.arrayOf(PropTypes.string).isRequired,
};
export default FooterColumn;