import React, { useState, useEffect } from "react";
import PropTypes from "prop-types";
import { X, User, Mail, ArrowRight } from 'lucide-react'; 
import { NAV_LINKS } from "../../../constants/navigation";
import Modal from "../../influencer/ui/modal";
import ModalImg from "../../../assets/images/influencer/common/modal.svg";
import ModalImgOne from "../../../assets/images/influencer/common/modal1.svg";
import axios from "../../../utils/axios"; 
import { API_BASE_URL } from "../../../utils/config";
import { toast } from 'react-toastify';
import UserIcon from '../../../assets/images/influencer/header/user-icon.svg';
import WalletIcon from '../../../assets/images/influencer/header/wallet-min-icon.svg';
import EarningIcon from '../../../assets/images/influencer/header/earning-icon.svg';
import SupportIcon from '../../../assets/images/influencer/header/support-icon.svg';
import PolicyIcon from '../../../assets/images/influencer/header/policy-icon.svg';
import LogoutIcon from '../../../assets/images/influencer/header/log-out-icon.svg';
import { useAuth } from "../../../context/authContext";
import { Link } from "react-router-dom";

function Header({ onLoginClick }){
	const { loginOpen, closeLogin } 					= useAuth();
	const [isMobileMenuOpen, setIsMobileMenuOpen] 		= useState(false);
	const [isLoginModalOpen, setIsLoginModalOpen] 		= useState(false);
	const [phoneNumber, setPhoneNumber] 		  		= useState('');
	const [showCategoryScreen, setShowCategoryScreen]   = useState(false);
	const [categories, setCategories] 					= useState([]);
	const [selectedCategoryIds, setSelectedCategoryIds] = useState([]);
	const [isCatLoading, setIsCatLoading] 				= useState(false);
	const [showWelcomeScreen, setShowWelcomeScreen] 	= useState(false);
	const [isOtpSent, setIsOtpSent] 					= useState(false);
	const [otp, setOtp] 								= useState(['', '', '', '']);
	const [timer, setTimer] 							= useState(0);
	const [isLoading, setIsLoading] 					= useState(false);
	const [error, setError] 							= useState('');
	const [fieldErrors, setFieldErrors] 					= useState({});
	const [showProfile, setShowProfile] 				= useState(false);
	const [profileData, setProfileData] 				= useState({ name: '', email: '' });
	const [isImageLoading, setIsImageLoading] 			= useState(true);
	const [isLoggedIn, setIsLoggedIn] 					= useState(false);
	const [user, setUser] 								= useState(null);
	const [showProfileDropdown, setShowProfileDropdown] = useState(false);
	const [isAuthChecking, setIsAuthChecking] 			= useState(true);

	// Get navigation links based on login status
	const navLinks = isLoggedIn ? NAV_LINKS.loggedIn : NAV_LINKS.loggedOut;
	
	useEffect(() => {
		if (loginOpen) {
		handleLoginClick(); 
		}
	}, [loginOpen]);
	// Preload images

	useEffect(() => {
		const images = [ModalImg, ModalImgOne];
		let loadedCount = 0;
		setIsImageLoading(true);
		images.forEach((src) => {
			const img = new Image();
			img.onload = () => {
				loadedCount++;
				if(loadedCount === images.length){
					setIsImageLoading(false);
				}
			};
			img.onerror = () => {
				loadedCount++;
				if(loadedCount === images.length){
					setIsImageLoading(false);
				}
			};
			img.src = src;
		});
	}, []);

	useEffect(() => {
		const handleClickOutside = (event) => {
			if(showProfileDropdown && !event.target.closest('.profile-dropdown-container')){
				setShowProfileDropdown(false);
			}
		};
		document.addEventListener('mousedown', handleClickOutside);
		return () => {
			document.removeEventListener('mousedown', handleClickOutside);
		};
	}, [showProfileDropdown]);

	useEffect(() => {
		const accessToken = localStorage.getItem('accessToken');
		const userData = localStorage.getItem('user');
		if(accessToken && userData){
			setIsLoggedIn(true);
			setUser(JSON.parse(userData));
		}
		setIsAuthChecking(false);
	}, []);

	// Timer countdown
	useEffect(() => {
		if(timer > 0){
			const interval = setInterval(() => {
				setTimer((prev) => prev - 1);
			}, 1000);
			return() => clearInterval(interval);
		}
	}, [timer]);

	const scrollToTop = () => {
		window.scrollTo({ top: 0, behavior: "smooth" });
	};

	const toggleMobileMenu = () => {
		setIsMobileMenuOpen(!isMobileMenuOpen);
	};

	const handleNavClick = () => {
		setIsMobileMenuOpen(false);
	};

	const handleLoginClick = () => {
		setIsLoginModalOpen(true);
		setIsMobileMenuOpen(false);
		setPhoneNumber('');
		setIsOtpSent(false);
		setShowProfile(false); 
		setShowCategoryScreen(false);
		setShowWelcomeScreen(false);
		setOtp(['', '', '', '']);
		setError('');
		setFieldErrors({});
		setProfileData({ name: '', email: '' });
		setSelectedCategoryIds([]);
		if(onLoginClick){
			onLoginClick();
		}
	};

	const closeLoginModal = () => {
		setIsLoginModalOpen(false);
		setPhoneNumber('');
		setIsOtpSent(false);
		setShowProfile(false);
		setShowCategoryScreen(false);
		setShowWelcomeScreen(false);
		setOtp(['', '', '', '']);
		setError('');
		setFieldErrors({});
		setTimer(0);
		setProfileData({ name: '', email: '' });
		setSelectedCategoryIds([]);
	};

	const handleLogout = async () => {
		try{
			const token = localStorage.getItem('accessToken');
			if(token){
				await axios.post(`${API_BASE_URL}/logout`, {}, {
					headers: { Authorization: `Bearer ${token}` }
				});
			}
			localStorage.removeItem('accessToken');
			localStorage.removeItem('refreshToken');
			localStorage.removeItem('user');
			setIsLoggedIn(false);
			setUser(null);
			setShowProfileDropdown(false);
			toast.success('Logged out successfully');
			window.location.href = '/';
		}catch(err){
			console.error('Logout error:', err);
			localStorage.removeItem('accessToken');
			localStorage.removeItem('refreshToken');
			localStorage.removeItem('user');
			setIsLoggedIn(false);
			setUser(null);
			setShowProfileDropdown(false);
			window.location.href = '/';
		}
	};

	const toggleProfileDropdown = () => {
		setShowProfileDropdown(!showProfileDropdown);
	};

	const handlePhoneChange = (e) => {
		const value = e.target.value;
		if(/^\d*$/.test(value) && value.length <= 10){
			setPhoneNumber(value);
			setError('');
			setFieldErrors({...fieldErrors, mobile: ''});
		}
	};

	const handleSendOtp = async () => {
		if(phoneNumber.length !== 10){
			setError('Please enter a valid 10-digit mobile number');
			return;
		}
		setIsLoading(true);
		setError('');
		try{
			const response = await fetch(`${API_BASE_URL}/auth/send-otp`, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
				},
				body: JSON.stringify({
					mobile: phoneNumber,
					country_code: '+91',
				}),
			});
			const data = await response.json();
			if(response.ok){
				setIsOtpSent(true);
				setTimer(12);
			}else{
				setError(data.message || 'Failed to send OTP. Please try again.');
			}
		}catch(err){
			setIsOtpSent(true);
			setTimer(12);
			console.error('OTP send error:', err);
		}finally{
			setIsLoading(false);
		}
	};

	const handleOtpChange = (index, value) => {
		if(!/^\d*$/.test(value)) return;
		const newOtp  = [...otp];
		newOtp[index] = value;
		setOtp(newOtp);
		setError('');
		if(value && index < 3){
			const nextInput = document.getElementById(`otp-${index + 1}`);
			if(nextInput) nextInput.focus();
		}
	};

	const handleOtpKeyDown = (index, e) => {
		if(e.key === 'Backspace' && !otp[index] && index > 0){
			const prevInput = document.getElementById(`otp-${index - 1}`);
			if(prevInput) prevInput.focus();
		}
	};

	const handleResendOtp = async () => {
		if(timer > 0) return;
		await handleSendOtp();
	};

	const handleVerifyOtp = async () => {
		const otpValue = otp.join('');
		if(otpValue.length !== 4){
			setError('Please enter complete OTP');
			return;
		}
		setIsLoading(true);
		setError('');
		try{
			const response = await axios.post(`${API_BASE_URL}/auth/verify-otp`, {
				mobile: phoneNumber,
				country_code: '+91',
				otp: otpValue,
			});
			const data = response.data;
			if(data.success){
				if(!data.data.isNewUser && data.accessToken && data.refreshToken){
					localStorage.setItem('accessToken', data.accessToken);
					localStorage.setItem('refreshToken', data.refreshToken);
					if(data.data.user){
						localStorage.setItem('user', JSON.stringify(data.data.user));
						setUser(data.data.user);
						setIsLoggedIn(true);
					}
					closeLoginModal();
					window.location.href = '/dashboard'; 
				}else 
				if(data.data.isNewUser){
					setShowProfile(true);
				}
			}
		}catch(err){
			console.error('OTP verification error:', err);
			if(err.response && err.response.data && err.response.data.message){
				setError(err.response.data.message);
			}else{
				setError('Verification failed. Please try again');
			}
			setOtp(['', '', '', '']);
			const firstInput = document.getElementById('otp-0');
			if(firstInput) firstInput.focus();
		}finally{
			setIsLoading(false);
		}
	};

	const handleProfileSubmit = () => {
		if(!profileData.name || !profileData.email){
			toast.error("Please fill in all fields");
			return;
		}
		const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
		if(!emailRegex.test(profileData.email)){
			toast.error("Please enter a valid email address");
			return;
		}
		setError('');
		setFieldErrors({});
		setShowCategoryScreen(true);
	};

	const formatTime=(seconds)=> {
		const mins   = Math.floor(seconds / 60);
		const secs   = seconds % 60;
		return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
	};

	useEffect(() => {
		if(showCategoryScreen){
			const fetchCategories = async () => {
				setIsCatLoading(true);
				try{
					const response 	   = await axios.get(`${API_BASE_URL}/content-categories`);
					const categoryList = response.data?.data?.categories;
					setCategories(Array.isArray(categoryList) ? categoryList : []);
				}catch(err){
					console.error("Failed to fetch content categories:", err);
					setCategories([]);
				}finally{
					setIsCatLoading(false);
				}
			};
			fetchCategories();
		}
	}, [showCategoryScreen]);

	const handleFinalRegistration = async () => {
		if(selectedCategoryIds.length === 0){
			toast.error("Please select at least one category.");
			return;
		}
		setIsLoading(true);
		setError('');
		setFieldErrors({});
		try{
			const payload = {
				name: profileData.name,
				email: profileData.email,
				mobile: phoneNumber,
				country_code: "+91",
				content_preferences: selectedCategoryIds 
			};
			console.log("Sending Final Registration:", payload);
			const response = await axios.post(`${API_BASE_URL}/influencer-registration`, payload);
			if(response.data.accessToken && response.data.refreshToken){
				localStorage.setItem('accessToken', response.data.accessToken);
				localStorage.setItem('refreshToken', response.data.refreshToken);
				if(response.data.data && response.data.data.user){
					localStorage.setItem('user', JSON.stringify(response.data.data.user));
					setUser(response.data.data.user);
					setIsLoggedIn(true);
				}
			}
			setShowWelcomeScreen(true);
		}catch(error){
			console.error("Registration Error:", error);
			if(error.response && error.response.data){
				const errorData = error.response.data;
				const field = errorData.field;
				if(field === 'email'){
					setShowCategoryScreen(false);
					setShowProfile(true);
					setFieldErrors({ email: errorData.message || 'Email already exists' });
				}else if(field === 'mobile'){
					setShowCategoryScreen(false);
					setShowProfile(true);
					setFieldErrors({ mobile: errorData.message || 'Mobile already exists' });
				}else if(field === 'content_preferences'){
					toast.error(errorData.message || 'Invalid category selection');
				}else{
					toast.error(errorData.message || 'Registration failed. Please try again.');
				}
			}else{
				toast.error("Registration failed. Please try again.");
			}
		}finally{
			setIsLoading(false);
		}
	};

	const toggleCategory = (id) => {
		setSelectedCategoryIds(prev => {
			if(prev.includes(id)){
				return prev.filter(catId => catId !== id);
			}else{
				return [...prev, id];
			}
		});
		setError('');
		setFieldErrors({});
	};
	
	return(
		<>
			<header className="fixed top-0 left-0 right-0 bg-white/80 backdrop-blur-md z-50">
				<nav className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
					<button
						onClick={scrollToTop}
						className="flex items-center gap-2"
						aria-label="Go to home"
					>
						<div className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-br from-[#5325A4] to-[#2B0A66] rounded-full flex items-center justify-center text-white font-bold text-xl shadow-lg cursor-pointer">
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
					{/* Desktop Navigation */}
					{!isAuthChecking && (
						<>
							<div className="hidden lg:flex items-center gap-10 xl:gap-12">
								{navLinks.map((item) => (
									<a
										key={item}
										href={`#${item.toLowerCase().replace(/\s+/g, "-")}`}
										className="text-gray-700 hover:text-transparent hover:bg-gradient-to-r hover:from-[#5325A4] hover:to-[#2B0A66] hover:bg-clip-text font-normal transition-all duration-300"
									>
										{item}
									</a>
								))}
							</div>
							{/* Desktop Login Button / Profile */}
							{isLoggedIn && user ? (
								<div className="hidden lg:block relative profile-dropdown-container">
									<button
										onClick={toggleProfileDropdown}
										className="flex items-center gap-2 px-4 py-2 rounded-full hover:bg-gray-100 transition-all duration-300"
									>
										<div className="w-10 h-10 bg-gradient-to-br from-[#5325A4] to-[#2B0A66] rounded-full flex items-center justify-center text-white font-semibold">
											{user.name?.charAt(0).toUpperCase() || 'U'}
										</div>
										<span className="text-gray-700 font-medium">{user.name}</span>
									</button>
									{showProfileDropdown && (
										<div className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-lg py-2 z-50 border border-gray-100">
											<Link onClick={() => setShowProfileDropdown(false)} to="/profile" className="flex items-center gap-3 px-4 py-2 text-gray-700 hover:bg-gray-50">
												<img src={UserIcon} className="w-4 h-4" />
												View profile
											</Link>

											<Link onClick={() => setShowProfileDropdown(false)} to="/wallet" className="flex items-center gap-3 px-4 py-2 text-gray-700 hover:bg-gray-50">
												<img src={WalletIcon} className="w-4 h-4" />
												Wallet
											</Link>

											<Link onClick={() => setShowProfileDropdown(false)} to="/earnings" className="flex items-center gap-3 px-4 py-2 text-gray-700 hover:bg-gray-50">
												<img src={EarningIcon} className="w-4 h-4" />
												Earnings
											</Link>

											<Link onClick={() => setShowProfileDropdown(false)} to="/support" className="flex items-center gap-3 px-4 py-2 text-gray-700 hover:bg-gray-50">
												<img src={SupportIcon} className="w-4 h-4" />
												Support
											</Link>

											<Link onClick={() => setShowProfileDropdown(false)} to="/influencer/privacy-policy" className="flex items-center gap-3 px-4 py-2 text-gray-700 hover:bg-gray-50">
												<img src={PolicyIcon} className="w-4 h-4" />
												Privacy Policies
											</Link>

											<button
												onClick={handleLogout}
												className="flex items-center gap-3 w-full text-left px-4 py-2 text-red-600 hover:bg-gray-50"
											>
												<img src={LogoutIcon} className="w-4 h-4" />
												Logout
											</button>
										</div>
									)}
								</div>
							) : (
								<button
									onClick={handleLoginClick}
									className="hidden lg:block px-4 xl:px-6 py-2.5 xl:py-3 bg-gradient-to-r from-[#155DFC] to-[#9810FA] text-white rounded-full font-semibold text-sm xl:text-base transition-all duration-300"
								>
									Login
								</button>
							)}
						</>
					)}
					{isAuthChecking && (
						<div className="hidden lg:block w-32 h-10"></div>
					)}
					{/* Mobile Menu Button */}
					<button
						onClick={toggleMobileMenu}
						className="lg:hidden p-2 text-gray-700 hover:text-purple-600 transition-colors"
						aria-label="Toggle menu"
					>
						{isMobileMenuOpen ? (
							<X className="w-6 h-6" />
						) : (
							<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
							<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
							</svg>
						)}
					</button>
				</nav>
				{/* Mobile Menu */}
				{!isAuthChecking && (
					<div
						className={`lg:hidden overflow-hidden transition-all duration-300 ease-in-out ${
							isMobileMenuOpen ? "max-h-96 opacity-100" : "max-h-0 opacity-0"
						}`}
					>
						<div className="px-4 sm:px-6 py-4 bg-white border-t border-gray-100">
							<div className="flex flex-col gap-4">
								{navLinks.map((item) => (
									<a
										key={item}
										href={`#${item.toLowerCase().replace(/\s+/g, "-")}`}
										onClick={handleNavClick}
										className="text-gray-700 hover:text-transparent hover:bg-gradient-to-r hover:from-[#5325A4] hover:to-[#2B0A66] hover:bg-clip-text font-medium transition-all duration-300 py-2"
									>
									{item}
									</a>
								))}
								{isLoggedIn && user ? (
									<>
										<div className="flex items-center gap-3 py-2 px-3 bg-gray-50 rounded-lg">
											<div className="w-10 h-10 bg-gradient-to-br from-[#5325A4] to-[#2B0A66] rounded-full flex items-center justify-center text-white font-semibold">
												{user.name?.charAt(0).toUpperCase() || 'U'}
											</div>
											<span className="text-gray-700 font-medium">{user.name}</span>
										</div>
										<a
											href="/profile"
											onClick={handleNavClick}
											className="px-6 py-3 text-gray-700 border border-gray-300 rounded-full font-semibold text-base transition-all duration-300 w-full text-center hover:bg-gray-50"
										>
											View Profile
										</a>
										<button
											onClick={() => {
												handleNavClick();
												handleLogout();
											}}
											className="px-6 py-3 bg-red-600 text-white rounded-full font-semibold text-base transition-all duration-300 w-full hover:bg-red-700"
										>
											Logout
										</button>
									</>
								) : (
									<button
										onClick={handleLoginClick}
										className="mt-2 px-6 py-3 bg-gradient-to-r from-[#5325A4] to-[#2B0A66] text-white rounded-full font-semibold text-base transition-all duration-300 w-full"
									>
										Login
									</button>
								)}
							</div>
						</div>
					</div>
				)}
			</header>
			<Modal 
				isOpen={isLoginModalOpen} 
				onClose={closeLoginModal} 
				size="lg"
    			backgroundImage={!isOtpSent ? ModalImg : ModalImgOne}
			>
				{isImageLoading ? (
					<div className="flex items-center justify-center min-h-[600px]">
						<div className="flex flex-col items-center gap-3">
							<div className="w-12 h-12 border-4 border-purple-200 border-t-[#5325A4] rounded-full animate-spin"></div>
							<p className="text-sm text-gray-500">Loading...</p>
						</div>
					</div>
				) : (
					<div className="relative">
					{!isOtpSent ? (
						// SCREEN 1: PHONE NUMBER 
						<div className="pt-40 mt-20 px-8 pb-8 min-h-[600px] flex items-center justify-center">
							<div className="w-full max-w-md">
								<h2 className="text-2xl font-bold text-left text-gray-900 mb-2">
									Log in
								</h2>
								<p className="text-left text-gray-500 text-sm mb-6">
									Welcome! Please enter your details.
								</p>
								<div className="space-y-4">
									<div>
										<label className="block text-sm font-medium text-gray-700 mb-2 text-left">
											Mobile No.
										</label>
										<div className="relative flex items-center">
											<span className="absolute left-4 text-gray-700 font-medium">
												+91
											</span>
											<input
												type="tel"
												value={phoneNumber}
												onChange={handlePhoneChange}
												placeholder="Enter phone number"
												maxLength="10"
												className={`w-full pl-14 pr-20 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#5325A4] ${fieldErrors.mobile ? 'border-red-500' : 'border-gray-300'}`}
											/>
											{phoneNumber && (
												<span className="absolute right-4 text-gray-500 text-sm">
													{phoneNumber.length}
												</span>
											)}
										</div>
										{(error || fieldErrors.mobile) && (
											<p className="text-xs text-red-500 mt-1 text-left">
											{fieldErrors.mobile || error}
											</p>
										)}
									</div>
									<button
										onClick={handleSendOtp}
										disabled={isLoading}
										className="w-full py-3 bg-[#5325A4] text-white rounded-lg hover:bg-[#2B0A66] transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
									>
										{isLoading ? 'Sending...' : 'Sign in'}
									</button>
									<button className="w-full py-3 bg-black text-white rounded-lg hover:bg-gray-800 transition-colors font-medium flex items-center justify-center gap-2">
										<svg className="w-5 h-5" viewBox="0 0 24 24">
											<path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
											<path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
											<path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
											<path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
										</svg>
										Sign in with Google
									</button>
								</div>
								<p className="text-center text-xs text-gray-500 mt-6">
										By signing up you agree to our{' '}
									<a href="#" className="text-[#5325A4] hover:underline">
										Terms of services
									</a>
									{' '}and{' '}
									<a href="/influencer/privacy-policy" className="text-[#5325A4] hover:underline">
										Privacy Policy
									</a>
								</p>
								</div>
						</div>
					) : !showProfile ? (
						// SCREEN 2: OTP 
						<div className="pt-20 px-8 pb-8 min-h-[600px]">
							<div className="px-8 flex flex-col items-start gap-2 mb-8">
								<h2 className="font-semibold text-[28px] sm:text-[32px] leading-[38px] sm:leading-[44px] tracking-[-0.02em] text-gray-900">
									Enter OTP
								</h2>
								<p className="text-[14px] sm:text-[16px] leading-[20px] sm:leading-[24px] text-gray-600">
									Enter OTP sent to your registered mobile no.<br />
									<span className="font-semibold text-gray-900">
										+91 {phoneNumber}
									</span>
								</p>
							</div>
							<div className="w-full max-w-md mx-auto">
								<div className="flex flex-col items-center w-full mb-10 sm:mb-12">
									<div className="flex justify-center gap-3 sm:gap-4 w-full mb-3 sm:mb-4">
										{otp.map((digit, index) => (
											<input
												key={index}
												id={`otp-${index}`}
												type="text"
												maxLength="1"
												value={digit}
												onChange={(e) => handleOtpChange(index, e.target.value)}
												onKeyDown={(e) => handleOtpKeyDown(index, e)}
												className={`w-[56px] h-[56px] sm:w-[60px] sm:h-[60px] rounded-full text-center text-[16px] sm:text-[18px] font-semibold bg-white
												focus:outline-none focus:ring-2 focus:ring-[#5325A4]
												${digit ? 'border-2 border-[#5325A4]' : 'border-2 border-gray-300'}
												`}
											/>
										))}
									</div>
									{error && <p className="text-xs text-red-500 mb-3">{error}</p>}
									{timer > 0 && (
										<p className="text-[13px] sm:text-[14px] text-gray-500">
											Resend code in <span className="font-semibold text-[#5325A4]">{formatTime(timer)}</span>
										</p>
									)}
								</div>
								<div className="space-y-3 sm:space-y-4">
									<button
										onClick={handleVerifyOtp}
										disabled={isLoading}
										className="w-full h-[52px] sm:h-[56px] bg-[#5325A4] rounded-lg hover:bg-[#2B0A66] transition-colors font-semibold text-[15px] sm:text-[16px] text-white disabled:opacity-50"
									>
										{isLoading ? 'Verifying...' : 'Sign in'}
									</button>
									<button
										onClick={handleResendOtp}
										disabled={timer > 0}
										className="w-full h-[52px] sm:h-[56px] bg-white border-2 border-gray-300 rounded-lg hover:bg-gray-50 transition-colors font-semibold text-[15px] sm:text-[16px] text-[#5325A4] disabled:opacity-50 disabled:cursor-not-allowed"
									>
										Resend code
									</button>
								</div>
							</div>
						</div>
					) : !showCategoryScreen ? (
						// SCREEN 3: PROFILE 
						<div className="pt-20 px-8 pb-8 min-h-[600px]">
							<div className="flex flex-col items-start gap-2 mb-8">
								<h2 className="font-semibold text-[28px] sm:text-[32px] leading-[38px] sm:leading-[44px] tracking-[-0.02em] text-gray-900">
									Basic Details
								</h2>
								<p className="text-[14px] sm:text-[16px] leading-[20px] sm:leading-[24px] text-gray-600">
									Please enter your details to continue.
								</p>
							</div>
							<div className="flex flex-col gap-2">
								<div className="flex flex-col gap-1.5">
									<label className=" font-medium text-sm text-black">
										Name
									</label>
									<div className="relative">
										<div className="absolute left-4 top-1/2 -translate-y-1/2 text-[#888888]">
											<User size={20} />
										</div>
										<input 
											type="text" 
											placeholder="Enter your name"
											value={profileData.name}
											onChange={(e) => {
												setProfileData({...profileData, name: e.target.value});
												setError('');
												setFieldErrors({...fieldErrors, name: ''});
											}}
											className={`w-full h-[48px] pl-12 pr-4 bg-white border rounded-lg text-[#0D0D0D] placeholder-[#B0B0B0] text-sm focus:outline-none focus:ring-2 focus:ring-[#5325A4] ${fieldErrors.name ? 'border-red-500' : 'border-[#D5D7DA]'}`}
										/>
									</div>
									{fieldErrors.name && (
										<p className="text-xs text-red-500 mt-1 text-left">
											{fieldErrors.name}
										</p>
									)}
								</div>
								<div className="flex flex-col gap-1.5">
									<label className="font-medium text-sm text-black">
										Email
									</label>
									<div className="relative">
										<div className="absolute left-4 top-1/2 -translate-y-1/2 text-[#888888]">
											<Mail size={20} />
										</div>
										<input 
											type="email" 
											placeholder="Enter your email"
											value={profileData.email}
											onChange={(e) => {
												setProfileData({...profileData, email: e.target.value});
												setError('');
												setFieldErrors({...fieldErrors, email: ''});
											}}
											className={`w-full h-[48px] pl-12 pr-4 bg-white border rounded-lg text-[#0D0D0D] placeholder-[#B0B0B0] text-sm focus:outline-none focus:ring-2 focus:ring-[#5325A4] ${fieldErrors.email ? 'border-red-500' : 'border-[#D5D7DA]'}`}
										/>
									</div>
								{fieldErrors.email && (
									<p className="text-xs text-red-500 mt-1 text-left">
										{fieldErrors.email}
									</p>
								)}
							</div>
							</div>
							<div className="flex justify-end pt-20 mt-20">
								<button 
									onClick={handleProfileSubmit}
									className="flex items-center justify-center gap-2 px-4 py-3 bg-[#5325A4] rounded-lg shadow-sm hover:bg-[#2B0A66] transition-colors"
								>
									<span className=" font-medium text-base text-white">
										Continue
									</span>
									<ArrowRight className="text-white" size={20} />
								</button>
							</div>
						</div>
					) : showWelcomeScreen ? (
						//SCREEN 5: WELCOME 
						<div className="pt-34 px-8 pb-8 min-h-[600px] flex items-center justify-center">
							<div className="w-full max-w-md">
								<h2 className="text-2xl font-bold text-center text-gray-900 mb-2">
									Welcome
								</h2>
								<p className="text-center text-gray-500 text-sm mb-6">
									You account has been created successfully.
								</p>
								<div className="w-full max-w-md mx-auto space-y-4">
									<div className="flex justify-center relative">
										<div className="w-full max-w-[340px] h-auto z-10">
											<img 
												src="/images/welcome.svg" 
												alt="Welcome" 
												className="w-full h-full object-contain"
											/>
										</div>

										<div className="absolute top-0 left-0 w-full h-[300px] bg-gradient-to-b from-[#F3F0FF] to-transparent pointer-events-none z-0 opacity-50"></div>
									</div>
									<button 
										onClick={() => window.location.href = '/dashboard'} 
										className="w-full h-[56px] bg-[#5325A4] rounded-lg text-white font-medium shadow-sm hover:bg-[#2B0A66] transition-colors flex items-center justify-center"
									>
										Go to Dashboard
									</button>
								</div>
							</div>
						</div>
					) : (
						// SCREEN 4: CONTENT CATEGORIES 
						<div className="pt-20 px-8 pb-8 min-h-[600px]">
							<div className="flex flex-col items-start gap-2 mb-8">
								<h2 className="font-semibold text-[28px] sm:text-[32px] leading-[38px] sm:leading-[44px] tracking-[-0.02em] text-gray-900">
									Content Categories
								</h2>
								<p className="text-[14px] sm:text-[16px] leading-[20px] sm:leading-[24px] text-gray-600">
									Which type of content do you create?
								</p>
							</div>
							<div className="p-3 flex flex-wrap content-start gap-3 overflow-y-auto pb-24 pr-2 scrollbar-thin scrollbar-thumb-gray-200 flex-1">
								{isCatLoading ? (
									<div className="w-full flex flex-col items-center justify-center py-10 gap-3">
										<div className="w-10 h-10 border-4 border-purple-200 border-t-[#5325A4] rounded-full animate-spin"></div>
										<p className="text-sm text-gray-500">Loading categories...</p>
									</div>
								) : categories && categories.length > 0 ? (
									categories.map((category) => {
										const isSelected = selectedCategoryIds.includes(category.id);
										return (
											<button
												key={category.id}
												onClick={() => toggleCategory(category.id)}
												className={`flex items-center justify-center px-6 py-3 rounded-[48px] text-[16px] font-medium transition-all duration-200 ${isSelected ? 'bg-[#E7E7FF] text-[#5325A4] ring-1 ring-[#5325A4]' : 'bg-white border border-[#F2F4F5] text-[#090A0A] hover:border-[#5325A4]'}`}
											>
												{category.category_name} 
											</button>
										);
									})
								) : (
									<p className="text-gray-500 text-sm">No categories found.</p>
								)}
							</div>
							{error && (
								<p className="text-xs text-red-500 mt-2 text-center">
									{error}
								</p>
							)}
							<div className="flex justify-end pt-20 mt-20">
								<div className="flex gap-2">
									<button 
										onClick={() => {
											setShowCategoryScreen(false);
											setError('');
										}} 
										className="px-6 py-3 bg-white border border-[#E7E7E7] rounded-lg text-[#0D0D0D] font-medium hover:bg-gray-50"
									>
										Back
									</button>
									<button 
										onClick={handleFinalRegistration}
										disabled={isLoading}
										className="px-6 py-3 bg-[#5325A4] border border-[#5325A4] rounded-lg text-white font-medium shadow-sm hover:bg-[#2B0A66] flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
									>
										{isLoading ? 'Registering...' : 'Continue'} {!isLoading && <ArrowRight size={18} />}
									</button>
								</div>
							</div>
						</div>
					)}
				</div>
			)}
			</Modal>
		</>
	);
}

Header.propTypes = {
	onLoginClick: PropTypes.func,
};

export default Header;