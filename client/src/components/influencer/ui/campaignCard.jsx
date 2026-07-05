import React from "react";
import { ThemeUI } from '../../../context/themeUI';
import dayjs from "dayjs";
import { func } from "prop-types";
import { useNavigate } from "react-router-dom";

const CampaignCard = ({ data, onViewDetails }) => {
console.log(data);
    const navigate = useNavigate();

    function onViewDetails(data){
        console.log(data)
        navigate(`/influencer/campaign/${data.id}`)
    }
    return (
        <div className="box-border w-full h-[260px] bg-white rounded-[16px] p-0 flex flex-col items-center gap-[5px] border border-transparent shadow-sm overflow-hidden relative transition-transform">

            {/* --- Header Section --- */}
            <div className="w-full h-[60px] bg-white rounded-t-[16px] relative shrink-0">
                <div className="absolute flex flex-row items-start p-0 gap-[12px] left-[12px] top-[12px] right-[12px]">
                    <div className="flex items-center justify-between w-full">
                        <div className="">
                            <h3 className="font-semibold text-[14px] leading-[20px] text-black truncate">
                                {data?.title || ''}
                            </h3>
                            <h6 className="font-semibold text-[10px] leading-[20px] text-black truncate">
                                {data?.brand || ''}
                            </h6>
                        </div>
                        <div className="flex items-center gap-1 ml-2">
                            <div className="flex items-center gap-2">
                                {data.platforms?.map(p => (
                                    <img
                                        key={p.id}
                                        src={p.icon_url || p.local_icon}
                                        alt={p.name}
                                        className="w-5 h-5"
                                        onError={(e) => {
                                            if (p.local_icon) e.target.src = p.local_icon;
                                        }}
                                    />
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* --- Body Section --- */}
            <div className="w-full px-4 flex flex-col items-start gap-[12px]">

                <div className="flex justify-between w-full">
                    <div className="text-[12px] whitespace-nowrap text-gray-500 ">
                        Deadline : {dayjs(data.end_date).format("MMM DD, YYYY")}
                    </div>
                </div>

                {/* Description */}
                <p className="w-full text-[12px] leading-[150%] text-[#181D27] line-clamp-2">
                    {data.desc}
                </p>
                <div className="flex flex-col items-start">
                        <span className="text-[14px] text-[#181D27]">Languages</span>
                        <span className="text-[12px] font-semibold text-[#181D27]">
                            {data.language}
                        </span>
                    </div>
            </div>

            {/* --- Footer Section --- */}
            <div className="w-full px-4 flex flex-col gap-[12px] mt-auto pb-4">
                <div className="w-full h-0 border-t border-[#E7E7E7]"></div>
                <div className="w-full flex flex-row justify-between items-center">
                     <div className="mt-1">
                    <span className="bg-[#EEF2FF] text-[#4F46E5] rounded-full px-2 py-[3px] text-[10px] font-semibold">
                        {data.participants?.current || 0} accepted
                        {data.participants?.max && ` / out of ${data.participants.max}`}
                    </span>
                </div>
                   

                    {/* View Details Button */}
                    <ThemeUI.Button
                        onClick={() => onViewDetails(data)}
                        gradientColors={{ start: "#2B0A66", end: "#1F0748" }}
                        direction="to bottom right"
                        className="w-[90px] h-[32px] rounded-[6px] shadow-sm hover:shadow-md transition-all flex items-center justify-center p-0"
                        title="View Details"
                    >
                        <span className="text-white text-[14px] font-medium cursor-pointer">
                            View Details
                        </span>
                    </ThemeUI.Button>
                </div>
            </div>
        </div>
    );
};

export default CampaignCard;