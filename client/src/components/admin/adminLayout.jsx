import React, { useState, useEffect, useMemo, useRef } from 'react';
import { LayoutDashboard, ChevronDown, ChevronRight, Target, Menu, LogOut, UserCog, KeyRound, Settings, Megaphone } from "lucide-react"
import { Link, useLocation, useNavigate, Outlet } from 'react-router-dom';
import { useTheme } from '../../context/themeContext';
import { toast } from 'react-toastify';
import axios from "../../utils/axios";
import { API_BASE_URL } from "../../utils/config";
function AdminLayout(){
	const { theme } 						  = useTheme();
	const location 							  = useLocation();
	const navigate 							  = useNavigate();
	const [sidebarOpen, setSidebarOpen] 	  = useState(false);
	const [isMobile, setIsMobile] 			  = useState(window.innerWidth < 768);
	const [isHovered, setIsHovered] 		  = useState(false);
	const [expandedGroups, setExpandedGroups] = useState({});
	const toggleMobileSidebar 				  = () => setSidebarOpen((prev) => !prev);
	const [permissions, setPermissions] 	  = useState({});

	useEffect(() => {
		const handleClickOutside = (event) => {
		};
		document.addEventListener('mousedown', handleClickOutside);
		return () => document.removeEventListener('mousedown', handleClickOutside);
	}, []);

	useEffect(() => {
		const checkIfMobile = () => {
			const mobile = window.innerWidth < 768;
			setIsMobile(mobile);
			if (!mobile) setSidebarOpen(false);
		};
		window.addEventListener('resize', checkIfMobile);
		return () => window.removeEventListener('resize', checkIfMobile);
	}, []);

	useEffect(() => {
		const handleStorageChange = () => {
			const cached = localStorage.getItem('adminUserPermissions');
			if (cached) {
				setPermissions(JSON.parse(cached));
			}
		};
		window.addEventListener('storage', handleStorageChange);
		return () => window.removeEventListener('storage', handleStorageChange);
	}, []);

	const getCurrentUser = () => {
		try {
			const userStr = localStorage.getItem('adminUser');
			return userStr ? JSON.parse(userStr) : null;
		} catch (error) {
			console.error('Error parsing user from localStorage:', error);
			return null;
		}
	};

	const fetchPermissions = async () => {
		const user = getCurrentUser();
		if (!user?.id) return;
		try {
			const response = await axios.get(`${API_BASE_URL}/permission/user/${user.id}`);
			if (response.data.success) {
				const permMap = {};
				response.data.data.permissions.forEach(p => {
					permMap[p.module] = p;
				});
				localStorage.setItem('adminUserPermissions', JSON.stringify(permMap));
				window.dispatchEvent(new Event('permissionsUpdated'));
				setPermissions(permMap);
			}
		} catch (error) {
			console.error('Error fetching permissions:', error);
			const cached = localStorage.getItem('adminUserPermissions');
			if (cached) {
				setPermissions(JSON.parse(cached));
			}
		}
	};

	useEffect(() => {
		fetchPermissions();
	}, []);

	const sidebarClasses = useMemo(() => {
		const base = 'fixed inset-y-0 left-0 text-white transition-all duration-300 ease-in-out flex flex-col';
		if (isMobile) {
			return `${base} z-60 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} w-50`;
		}
		return `${base} z-60 ${isHovered ? 'w-50' : 'w-18'}`;
	}, [isMobile, sidebarOpen, isHovered]);

	const contentClasses = useMemo(() => {
		const base = 'flex-1 flex flex-col min-h-screen transition-all duration-300';
		return isMobile ? `${base} ml-0` : `${base} ml-18`;
	}, [isMobile]);

	const styles = useMemo(
		() => ({
			sidebar: {
				background: `linear-gradient(${theme.gradientDirection}, ${theme.sidebarGradientStart}, ${theme.sidebarGradientEnd})`,
				color: 'white',
			},
			activeItem: {
				color: theme.primaryGradientStart,
			},
			mainBackground: {
				backgroundColor: theme.backgroundColor || '#f3f4f6',
			},
			navbarBackground: {
				backgroundColor: theme.navbarColor || '#ffffff',
			},
		}),
		[theme]
	);

	const handleLogout = async () => {
		try{
			toast.success('Logged out successfully');
			navigate('/signin');
		}catch(error){
			console.error('Logout error:', error);
			localStorage.clear();
			setPermissions({});
			toast.info('Session cleared');
			navigate('/signin');
		}
	};

	const toggleGroup = (groupName) => {
		setExpandedGroups(prev => {
			const isCurrentlyExpanded = prev[groupName];
			return{
				[groupName]: !isCurrentlyExpanded
			};
		});
	};

	const menuStructure = useMemo(() => {
		return [
			{ name: 'admin-dashboard', icon: LayoutDashboard, label: 'Dashboard', type: 'single' },
			{
				name: 'campaign',
				icon: Megaphone,
				label: 'Campaigns',
				type: 'group',
				children: [
					{ name: 'campaign', icon: Megaphone, label: 'Campaign List', type: 'single' },
					{ name: 'campaign-applications', icon: Megaphone, label: 'Campaign Applications', type: 'single' }
				]

			},
			{
				name: 'settings',
				icon: Settings,
				label: 'Settings',
				type: 'group',
				children: [
					{ name: 'role', icon: UserCog, label: 'Roles', type: 'single' },
					{ name: 'permission', icon: KeyRound, label: 'Permission', type: 'single' },
					{ name: 'languages', icon: KeyRound, label: 'Languages', type: 'single' },
					{ name: 'socialmedia', icon: KeyRound, label: 'SocialMedia', type: 'single' },
					{ name: 'content-categories', icon: KeyRound, label: 'Content Categories', type: 'single' },
					{ name: 'configuration', icon: KeyRound, label: 'Configuration', type: 'single' },
					{ name: 'issue-type', icon: KeyRound, label: 'Issue Types', type: 'single' }
				]

			},
		];
	}, []);

	const filteredMenu = useMemo(() => {
        return menuStructure.map(item => {
            if(item.type === 'single'){
                const perm = permissions[item.name];
                return (perm?.can_view || item.name === 'campaign') ? item : null;
            }else 
			if(item.type === 'group'){
                const visibleChildren = item.children.filter(child => {
                    const perm = permissions[child.name];
                    return (perm?.can_view || child.name === 'campaign');
					
                });
                return visibleChildren.length > 0 ? { ...item, children: visibleChildren } : null;
            }
            return null;
        }).filter(Boolean);
    }, [menuStructure, permissions]);

	const isPathActive    = (path) => {
		const currentPath = location.pathname.substring(1) || 'dashboard';
		return currentPath === path;
	};

	const isGroupActive   = (children) => {
		const currentPath = location.pathname.substring(1) || 'dashboard';
		return children.some(child => currentPath === child.name);
	};

	const isExpanded = isHovered || (isMobile && sidebarOpen);

	useEffect(() => {
		filteredMenu.forEach(item => {
			if(item.type === 'group' && isGroupActive(item.children)){
				setExpandedGroups({ [item.name]: true });
			}
		});
	}, [location.pathname, filteredMenu]);

	useEffect(() => {
		if(!isHovered && !isMobile){
			setExpandedGroups({});
		}
	}, [isHovered, isMobile]);

	useEffect(() => {
		if (isMobile && !sidebarOpen) {
			setExpandedGroups({});
		}
	}, [isMobile, sidebarOpen]);

	return (
		<>
			<style>{`
				.sidebar-icon {
					stroke: white;
					transition: stroke 0.2s ease;
				}
				.group:hover .sidebar-icon {
					stroke: ${theme.primaryGradientStart};
				}
				.group.active .sidebar-icon {
					stroke: ${theme.primaryGradientStart};
				}
				.group:hover .group-hover-theme-color {
					color: ${theme.primaryGradientStart} !important;
				}
			`}</style>
			<div className="flex" style={styles.mainBackground}>
				<div
					className={sidebarClasses}
					style={styles.sidebar}
					onMouseEnter={() => !isMobile && setIsHovered(true)}
					onMouseLeave={() => !isMobile && setIsHovered(false)}
				>
					<div className="sticky top-0 z-10">
						<div className="px-4 py-5">
							<div className="flex items-center gap-3">
								<div className="flex-shrink-0 w-9 h-9 flex items-center justify-center">
									<Target size={34} />
								</div>
								<div
									className={`overflow-hidden transition-all duration-300 ${isExpanded ? 'w-auto opacity-100' : 'w-0 opacity-0'
										}`}
								>
									<span className="font-bold text-xl whitespace-nowrap">Influencer</span>
								</div>
							</div>
						</div>
					</div>
					<nav className="flex-1 px-2 overflow-y-auto sidebar-scroll">
						<ul className="text-sm pb-4">
							{filteredMenu.map((item) => {
								if (item.type === 'single') {
									const isActive = isPathActive(item.name);
									return (
										<li
											key={item.name}
											className={`mx-2 my-3 cursor-pointer rounded-md transition-colors group ${isActive ? 'bg-white active' : 'hover:bg-white'
												}`}
										>
											<Link
												to={`/${item.name}`}
												className="flex items-center w-full p-2"
											>
												<item.icon
													size={20}
													className={`min-w-5 sidebar-icon`}
													style={isActive ? { stroke: theme.primaryGradientStart } : undefined}
												/>
												<span
													className={`ml-3 text-sm font-medium whitespace-nowrap transition-all duration-300 group-hover-theme-color ${isExpanded ? 'opacity-100 max-w-full' : 'opacity-0 max-w-0'
														}`}
													style={isActive ? styles.activeItem : undefined}
												>
													{item.label}
												</span>
											</Link>
										</li>
									);
								}else 
								if(item.type === 'group'){
									const isGroupExpanded = expandedGroups[item.name];
									const hasActiveChild = isGroupActive(item.children);
									const showSubmenu = (isHovered || (isMobile && sidebarOpen));
									return (
										<li key={item.name} className="mx-2 my-2">
											<div
												className={`p-2 cursor-pointer rounded-md flex items-center transition-colors group ${hasActiveChild && !showSubmenu ? 'bg-white active' : 'hover:bg-white'
													}`}
												onClick={() => showSubmenu && toggleGroup(item.name)}
											>
												<item.icon
													size={20}
													className={`min-w-5 sidebar-icon`}
													style={hasActiveChild && !showSubmenu ? { stroke: theme.primaryGradientStart } : undefined}
												/>
												<span
													className={`ml-3 text-sm font-medium whitespace-nowrap transition-all duration-300 group-hover-theme-color ${isExpanded ? 'opacity-100 max-w-full' : 'opacity-0 max-w-0'
														}`}
													style={hasActiveChild && !showSubmenu ? styles.activeItem : undefined}
												>
													{item.label}
												</span>
												{showSubmenu && (
													<div className={`ml-auto transition-all duration-300 ${isExpanded ? 'opacity-100' : 'opacity-0'}`}>
														{isGroupExpanded ? (
															<ChevronDown
																size={16}
																className="sidebar-icon"
															/>
														) : (
															<ChevronRight
																size={16}
																className="sidebar-icon"
															/>
														)}
													</div>
												)}
											</div>

											{showSubmenu && isGroupExpanded && (
												<ul className="ml-4 mt-1">
													{item.children.map((child) => {
														const isChildActive = isPathActive(child.name);
														return (
															<li
																key={child.name}
																className={`p-2 my-1 cursor-pointer rounded-md transition-colors group ${isChildActive ? 'bg-white' : 'hover:bg-white'
																	}`}
															>
																<Link
																	to={`/${child.name}`}
																	className="flex items-center w-full"
																>
																	<span
																		className="text-xs font-medium whitespace-nowrap transition-colors group-hover-theme-color"
																		style={isChildActive ? styles.activeItem : undefined}
																	>
																		{child.label}
																	</span>
																</Link>
															</li>
														);
													})}
												</ul>
											)}
										</li>
									);
								}
								return null;
							})}
						</ul>
					</nav>
				</div>
				{isMobile && sidebarOpen && (
					<div
						className="fixed inset-0 z-30 bg-black/10 backdrop-blur-sm transition-opacity duration-300"
						onClick={() => setSidebarOpen(false)}
					/>
				)}
				<div className={contentClasses}>
					<header className="sticky top-0 shadow-sm py-2" style={styles.navbarBackground}>
						<div className="flex items-center justify-between px-6 py-3">
							<div className="flex items-center gap-3">
								{isMobile && ( 
									<button
										onClick={toggleMobileSidebar}
										className="inline-flex items-center p-2 text-gray-500 rounded-lg hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-gray-200"
									>
										<span className="sr-only">Open sidebar</span>
										<Menu size={24} className="text-gray-500" />
									</button>
								)}
							</div>
							<div className="flex items-center gap-4">
							<button
								onClick={handleLogout}
								className="p-2 rounded-lg hover:bg-red-50 transition-colors group"
								title="Logout"
							>
							<LogOut size={20} className="text-gray-600 group-hover:text-red-600" />
							</button>
							</div>
						</div>
					</header>
					{/* Main content area */}
					<main className="flex-1 p-6">
						<Outlet />
					</main>
				</div>
			</div>
		</>
	);
}
export default AdminLayout;