import React, { useCallback, useRef, useState } from 'react'
import CopyIcon from '../../assets/images/influencer/profile/copy-icon.svg';
import IndianRupeeCoin from '../../assets/images/influencer/profile/indian-rupee-coin.svg';
import UserImage from '../../assets/images/influencer/profile/user-image.png';
import ProfileProgressCircle from '../../components/influencer/ui/profileProgressCircle';
import FbIcon from '../../assets/images/influencer/profile/fb-3d-icon.svg';
import InstaIcon from '../../assets/images/influencer/profile/insta-3d-icon.svg';
import WhatsAppIcon from '../../assets/images/influencer/profile/whatsapp-3d-icon.svg';
import LinkedInIcon from '../../assets/images/influencer/profile/linkedin-3d-icon.svg';
import LanguageIcon from '../../assets/images/influencer/profile/language-icon.svg';
import BankIcon from '../../assets/images/influencer/profile/bank-icon.svg';
import WalletIcon from '../../assets/images/influencer/profile/wallet-icon.svg';
import BgCompleteProfileBanner from '../../assets/images/influencer/profile/bg-complete-profile-banner.png';
import DynamicFormModal from '../../components/influencer/ui/dynamicFormModal';
import { useEffect } from 'react';
import axios from 'axios';
import { API_BASE_URL } from "../../utils/config";
import dayjs from 'dayjs';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';

function profile() {
    const navigate = useNavigate();
    const fileInputRef = useRef();

    const RADIUS = 85;
    const ARC_LENGTH = 440;
    const [progress, setProgress] = React.useState(0);
    const [copied, setCopied] = React.useState(false);
    const [isBankModalOpen, setIsBankModalOpen] = useState(false);
    const [user, setUser] = useState(null);
    const [bankDetails, setBankDetails] = useState(null);
    const [walletDetails, setWalletDetails] = useState(null)
    const [profileCompleted, setProfileCompleted] = useState(false);
    const [socialMediaDetails, setSocialMediaDetails] = useState([]);
    const [bankAdded, setBankAdded] = useState(0);
    const userCreatedDate = user ? dayjs(user.created_at).format("DD MMM YYYY") : null;
    const [profileImage, setProfileImage] = useState(null);


    const textToCopy = `${user?.name} (${user?.referral_code || ''})`;

    const handleStartProfile = useCallback(() => {
        navigate("/dashboard", {
            state: { startProfile: true }
        });
    }, [navigate]);

    const socials = [
        { id: 'fb', icon: FbIcon, status: 'linked' },
        { id: 'insta', icon: InstaIcon, status: 'linked' },
        { id: 'wa', icon: WhatsAppIcon, status: 'error', error: 'Error message' },
        { id: 'li', icon: LinkedInIcon, status: 'add' },
    ];

    const fetchBankDetails = async () => {
        try {
            const res = await axios.get(
                `${API_BASE_URL}/bank-details`,
                {
                    headers: {
                        Authorization: `Bearer ${localStorage.getItem("accessToken")}`
                    }
                }
            );
            if (res.data.success && res.data.data) {
                setBankDetails(res.data.data);
            }
        } catch (err) {
            console.error("Error fetching bank details:", err);
            setBankDetails(null);
        }
    };
    const handleDeleteBank = async (bankId) => {
        try {
            await axios.delete(`${API_BASE_URL}/bank-details/${bankId}`, {
                headers: { Authorization: `Bearer ${localStorage.getItem("accessToken")}` }
            });
            // refresh
            await fetchBankDetails();
            setBankAdded(0);
        } catch (err) {
            console.error('Failed to delete bank details:', err);
        }
    };

    const handleOpen = async () => {
        await fetchBankDetails();
        setIsBankModalOpen(true);
    }
    const handleBankSave = async ({ data, close, setLoading }) => {
        try {
            setLoading?.(true);

            let response;
            const headers = { headers: { Authorization: `Bearer ${localStorage.getItem("accessToken")}` } };

            if (bankDetails?.id) {
                // update existing bank by bankId
                response = await axios.put(
                    `${API_BASE_URL}/bank-details/${bankDetails.id}`,
                    data,
                    headers
                );
            } else {
                // create new bank details
                response = await axios.post(
                    `${API_BASE_URL}/bank-details`,
                    data,
                    headers
                );
            }

            console.log("Bank details saved:", response.data);

            // refresh bank details
            await fetchBankDetails();
            await UserDetails()
            setBankAdded(1);
            close?.();

        } catch (e) {
            console.error("Bank details save error:", e);
        } finally {
            setLoading?.(false);
        }
    };
    async function UserDetails() {
        try {
            const res = await axios.get(
                `${API_BASE_URL}/profile-status`,
                {
                    headers: {
                        Authorization: `Bearer ${localStorage.getItem("accessToken")}`
                    }
                }
            );
            const result = res.data.data;
            const influencerDetails = result.user.influencerDetails
            const progress =
                (result.profile_completed ? 50 : 0) +
                (result.bank_added ? 50 : 0);

            setProgress(Math.max(progress, 25));
            setUser(result.user || null);
            if (result.user.profile) {
                setProfileImage(`${import.meta.env.VITE_STORAGE_URL}/profile/${result.user.profile}`);
            }
            setBankDetails(result.bank_details || null);
            setWalletDetails(result.user.wallet || null)
            setBankAdded(result.bank_added || 0);
            setProfileCompleted(influencerDetails.profile_completed)
            console.log("User details:", progress);

        } catch (err) {
            console.error("Error fetching user details:", err);
        }
    }
    async function fetchSocialMediaDetails() {
        try {
            const res = await axios.post(
                `${API_BASE_URL}/validate-social-media`, { language_id: user?.influencerDetails?.language_id || 1 },
                {
                    headers: {
                        Authorization: `Bearer ${localStorage.getItem("accessToken")}`
                    }
                }
            );
            if (res.data.success && res.data.data) {
                setSocialMediaDetails(res.data.data.socialmedia || []);
            }
            console.log("Social media details:", res.data.data.socialmedia);
        } catch (err) {
            console.error("Error fetching social media details:", err);
        }
    }
    useEffect(() => {
        async function fetchData() {
            await UserDetails();
        }
        fetchData();
    }, []);

    useEffect(() => {
        if (user?.influencerDetails?.language_id) {
            fetchSocialMediaDetails();
        }
    }, [user?.influencerDetails?.language_id]);
    const handleImageUpload = async (e) => {
        const file = e.target.files[0];

        if (!file) return;

        const allowed = ["image/jpeg", "image/png", "image/webp"];

        if (!allowed.includes(file.type)) {
            toast.warning("Only JPG, PNG, WEBP allowed");
            return;
        }

        // instant preview
        setProfileImage(URL.createObjectURL(file));

        const formData = new FormData();
        formData.append("profile", file);

        try {
            await axios.post(
                `${API_BASE_URL}/upload-profile`,
                formData,
                {
                    headers: {
                        Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
                        "Content-Type": "multipart/form-data"
                    }
                }
            );

            // refetch saved image
            UserDetails();

        } catch (err) {
            console.error("Upload failed", err);
        }
    };

    return (
        <>
            <div className="min-h-screen bg-[#F8F8F8] font-poppins">
                <div className='pt-30 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pb-10'>
                    <div className="flex flex-wrap m-0 rounded-2xl bg-white shadow-sm mt-3 mb-4">
                        <div className="w-full md:w-1/2 m-0 p-0 ">
                            <div className="pl-5 flex items-center profile-box py-5 gap-4">
                                <div className="profile-name gap-2 flex items-center">
                                    <div className=" fw-medium fs-24 flex flex-col items-start">
                                        <span>{textToCopy} </span>
                                    </div>
                                    <img
                                        src={CopyIcon}
                                        alt="Copy"
                                        className="max-w-full h-auto cursor-pointer"
                                        onClick={() => {
                                            navigator.clipboard.writeText(textToCopy);
                                            setCopied(true);
                                            setTimeout(() => setCopied(false), 2000);
                                        }}
                                    />
                                    {copied && (
                                        <span className="text-success small ms-1">Copied!</span>
                                    )}
                                </div>
                                <div className="rounded-2xl flex justify-center items-center bg-[#F9F5FF] text-[#6B4EFF] px-2">
                                    Member since: {userCreatedDate}
                                </div>
                            </div>
                            <div className="pl-5 profile-box pb-4 ">
                                <span className="block  font-bold text-[60px] leading-none mb-3">
                                    ₹{walletDetails?.balance}
                                </span>
                                <div className="inline-block text-[#787486] text-[14px] tracking-[0.22em] w-full">
                                    TOTAL EARNINGS
                                </div>
                            </div>
                            <div className="overflow-hidden rounded-bl-2xl">
                                <img
                                    src={IndianRupeeCoin}
                                    alt="rupee coin"
                                    className="object-cover block rounded-bottom-4"
                                />
                            </div>
                        </div>
                        <input
                            type="file"
                            ref={fileInputRef}
                            className="hidden"
                            accept="image/*"
                            onChange={handleImageUpload}
                        />
                        <div className="w-full md:w-1/2 flex justify-center md:justify-end items-center py-4 lg:py-0">
                            <ProfileProgressCircle
                                progress={progress}
                                image={profileImage || UserImage}
                                onEditClick={() => fileInputRef.current?.click()}
                            />
                        </div>
                    </div>
                    {profileCompleted == 0 ?
                        <div className="mb-4 sm:mb-5">
                            <div
                                className="relative flex flex-wrap rounded-2xl overflow-hidden shadow-lg bg-cover bg-center"
                                style={{
                                    backgroundImage: `url(${BgCompleteProfileBanner})`,
                                    backgroundPosition: "right"
                                }}
                            >
                                {/* optional overlay for readability */}
                                <div className="absolute inset-0 bg-black/20"></div>

                                {/* LEFT */}
                                <div className="relative w-full sm:w-2/3 flex items-center justify-center lg:justify-start px-6 py-6">
                                    <div className="flex flex-col gap-3 sm:gap-4 max-w-[320px]">
                                        <h3 className="text-white font-bold text-base sm:text-lg leading-tight">
                                            Almost there! Finish your profile to get verified.
                                        </h3>
                                        <p className="text-white/80 text-xs sm:text-sm">
                                            Verification helps keep your account safe and trusted.
                                        </p>
                                    </div>
                                </div>

                                {/* RIGHT */}
                                <div className="relative w-full sm:w-1/3 flex items-center justify-center lg:justify-end gap-3 px-6 py-6">
                                    <div
                                        className="bg-white rounded-xl px-4 py-2 text-[#6B4EFF] cursor-pointer font-medium"
                                        onClick={handleStartProfile}
                                    >
                                        Complete profile
                                    </div>

                                    <img
                                        src="/images/hourglass.svg"
                                        alt=""
                                        className=" animate-pulse h-[55px]"
                                    />
                                </div>
                            </div>
                        </div>
                        : ''
                    }

                    <div className="grid gap-4 grid-cols-2 min-[435px]:grid-cols-2 max-[435px]:grid-cols-1 pb-5">
                        <div className="p-3 bg-white rounded-2xl shadow-sm " >
                            <h2 className="font-bold fs-4  mb-3">Account Details</h2>
                            <hr className='border-t border-gray-200 my-3' />
                            <div className="mb-3 font-bold mt-5">{user?.name || "Name not available"}</div>
                            <div className="mb-3 text-[#787486]">
                                {user?.email || "Email not available"}
                            </div>
                            <div className="text-[#787486]">
                                {user?.mobile || "+91 000000000"}
                            </div>
                        </div>
                        <div className="p-3 bg-white rounded-2xl shadow-sm  ">
                            <div className="">
                                <h2 className="font-bold fs-4 mb-3">Linked Accounts</h2>
                                <hr className='border-t border-gray-200 my-3' />

                                <div className="flex flex-wrap mt-5 gap-0 ">
                                    {socials.map((s) => (
                                        <div key={s.id} className="w-1/2 md:w-1/4 lg:w-1/6 text-center">
                                            <div className="social-ite justify-self-center relative mx-auto">

                                                <div className="relative group">
                                                    {/* STATUS BADGE */}
                                                    <div
                                                        className={`
                                                        absolute -top-[10px] left-[50px]
                                                        w-7 h-7 rounded-full
                                                        flex items-center justify-center
                                                        font-bold shadow-md
                                                        ${s.status === "linked"
                                                                ? "bg-white text-green-500"
                                                                : s.status === "error"
                                                                    ? "bg-[#efe5e5] text-red-500"
                                                                    : "bg-white text-black"
                                                            }
                                                    `}
                                                    >
                                                        {s.status === "linked" && "✓"}
                                                        {s.status === "error" && "!"}
                                                        {s.status === "add" && "+"}
                                                    </div>

                                                    {/* TOOLTIP */}
                                                    <div
                                                        className="
                                                        absolute top-[-52px] left-[80%]
                                                        -translate-x-1/2 translate-y-2
                                                        bg-white px-4 py-[10px]
                                                        rounded-[14px] text-sm whitespace-nowrap
                                                        shadow-[0_16px_40px_rgba(0,0,0,0.18)]
                                                        opacity-0 pointer-events-none
                                                        transition-all duration-200

                                                        group-hover:opacity-100
                                                        group-hover:translate-y-0
                                                        group-hover:pointer-events-auto
                                                        "
                                                    >
                                                        {s.status.toUpperCase()}

                                                        <div className="absolute bottom-[-6px] left-1/2 -translate-x-1/2 rotate-45 w-3 h-3 bg-white" />
                                                    </div>

                                                </div>

                                                <div className="w-[75px] h-[75px] rounded-full 
                                                    bg-[radial-gradient(circle_at_top,_#ffffff_0%,_#f2f4ff_45%,_#e6eaff_100%)] 
                                                    shadow-[0_20px_40px_rgba(98,71,231,0.12)] 
                                                    flex items-center justify-center">
                                                    <img
                                                        src={s.icon}
                                                        alt=""
                                                        className="
                                                    absolute 
                                                    top-[20%] left-[3%] 
                                                    w-[75px] h-[75px]
                                                    max-[576px]:top-[25%]
                                                    max-[576px]:left-[12%]
                                                    max-[576px]:w-[60px]
                                                    max-[576px]:h-[60px]
                                                    "
                                                    />
                                                </div>
                                            </div>
                                            <div className="mt-3 text-[#6c757d] text-sm">Total earnings</div>
                                            <div className="fw-bold fs-6">₹500</div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                        <div className="p-3 bg-white rounded-2xl shadow-sm " >
                            <h2 className="font-bold fs-4 mb-3">Settings</h2>
                            <hr className='border-t border-gray-200 my-3' />
                            <div
                                className="
                                flex items-center justify-between
                                px-3 py-2
                                rounded-[12px]
                                cursor-pointer
                                transition-colors duration-200
                                hover:bg-[#f6f7ff]
                            "
                                role="button"
                                tabIndex={0}
                            >
                                <div className="flex gap-2 items-center">
                                    <div className="w-[50px] h-[50px] rounded-full 
                                        bg-[radial-gradient(circle_at_top,_#ffffff_0%,_#f2f4ff_45%,_#e6eaff_100%)] 
                                        shadow-[0_20px_40px_rgba(98,71,231,0.12)] 
                                        flex items-center justify-center">
                                        <img src={LanguageIcon} alt="Language Icon" className="w-1/2" />
                                    </div>

                                    <div>
                                        <div className="font-medium fs-6">Language</div>
                                        <div className="font-light text-xs">Change language</div>
                                    </div>
                                </div>
                                <div className="text-[22px] font-medium text-black/40">
                                    &gt;
                                </div>
                            </div>
                            <div
                                className="
                                flex items-center justify-between
                                px-3 py-2
                                rounded-[12px]
                                cursor-pointer
                                transition-colors duration-200
                                hover:bg-[#f6f7ff]
                            "
                                role="button"
                                tabIndex={0}
                            >
                                <div className="flex gap-2 items-center">
                                    <div className="w-[50px] h-[50px] rounded-full 
                                        bg-[radial-gradient(circle_at_top,_#ffffff_0%,_#f2f4ff_45%,_#e6eaff_100%)] 
                                        shadow-[0_20px_40px_rgba(98,71,231,0.12)] 
                                        flex items-center justify-center">
                                        <img src={LanguageIcon} alt="Language Icon" className="w-1/2" />
                                    </div>

                                    <div>
                                        <div className="font-medium fs-6">Language</div>
                                        <div className="font-light text-xs">Change language</div>
                                    </div>
                                </div>
                                <div className="text-[22px] font-medium text-black/40">
                                    &gt;
                                </div>
                            </div>
                        </div>
                        <div className="p-3 bg-white rounded-2xl shadow-sm " >
                            <div className="flex items-center w-full justify-between">
                                <div className="">
                                    <h2 className="font-bold fs-4 mb-3">Bank</h2>
                                </div>
                                <div className="flex border border-gray-300 rounded-2xl p-1 px-2 items-center cursor-pointer" onClick={handleOpen}>
                                    <img src={BankIcon} alt="Bank Icon" className="mr-2" />
                                    <div className="font-bold fs-6">{bankAdded == 1 ? "Edit bank" : "Add bank"}</div>
                                </div>
                            </div>
                            <hr className='border-t border-gray-200 my-3' />
                            {bankAdded == 0 ?
                                <div className="d-flex items-center justify-items-center w-ful">
                                    <div className="w-1/2 flex flex-col items-center justify-center py-4">
                                        <img src={WalletIcon} alt="Wallet Icon" className="my-4" />
                                        <div className="text-center text-[#6c757d]">
                                            Your wallet is empty. Please add a bank details first.
                                        </div>
                                    </div>
                                </div>
                                :
                                <>
                                    <div className="mb-3 font-bold mt-5">{bankDetails?.account_holder || "Account holder name not available"}</div>
                                    <div className="mb-3 text-[#787486]">
                                        {bankDetails?.account_number ? `A/C No: ${bankDetails.account_number}` : "Account number not available"}
                                    </div>
                                    <div className="text-[#787486]">
                                        {bankDetails?.ifsc_code ? `IFSC: ${bankDetails.ifsc_code}` : "IFSC code not available"}
                                    </div>
                                </>
                            }
                        </div>
                    </div>
                </div>
            </div>
            <DynamicFormModal
                isOpen={isBankModalOpen}
                onClose={() => setIsBankModalOpen(false)}
                title="Add Bank"
                subtitle="Provide Account Information for Payments"
                onSave={handleBankSave}
                initialValues={{
                    holder: bankDetails?.account_holder || "",
                    account_number: bankDetails?.account_number || "",
                    confirmAccount: bankDetails?.account_number || "",
                    ifsc: bankDetails?.ifsc_code || "",
                    upi: bankDetails?.upi_id || ""
                }}
                fields={[
                    {
                        name: "holder",
                        label: "A/C holder",
                        placeholder: "Enter account holder name",
                        required: true,
                        datatype: "string"
                    },
                    {
                        name: "account_number",
                        label: "A/C no.",
                        placeholder: "Enter account number",
                        required: true,
                        datatype: "number"
                    },
                    {
                        name: "confirmAccount",
                        label: "Confirm A/C no.",
                        placeholder: "Re-enter account number",
                        required: true,
                        datatype: "number",
                        match: "account_number",
                        matchError: "Account numbers do not match"
                    },
                    {
                        name: "ifsc",
                        label: "IFSC Code",
                        placeholder: "Enter IFSC code",
                        required: true,
                        datatype: "uppercase"
                    },
                    {
                        name: "upi",
                        label: "UPI ID",
                        placeholder: "Enter UPI ID",
                        required: false,
                        datatype: "string"
                    }
                ]}
            />
        </>

    )
}

export default profile