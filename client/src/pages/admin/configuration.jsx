import React, { useState, useEffect } from "react"
import axios from "axios"
import { API_BASE_URL } from "../../utils/config";
import { toast } from "react-toastify"
import { useTheme } from "../../context/themeContext"
import { ThemeUI } from "../../context/themeUI"
import { ChevronRight, Loader, Save, User, Shield } from "lucide-react"
import BannerManager from "../../components/admin/BannerManager"
export default function Configuration(){

	const { theme } 						= useTheme()
	const [activeMainTab, setActiveMainTab] = useState("admin")
	const [activeSubTab, setActiveSubTab] 	= useState("rewards")
	const [form, setForm] 					= useState({
		referred_id_amount					: "",
		referred_user_id_amount				: ""
	})
	const [formData, setFormData] 			= useState({
		privacyPolicy						: "",
		terms								: "",
		dataDeletionPolicy					: ""
	})
	const [loading, setLoading] 			= useState(true)
	const [saving, setSaving] 				= useState(false)
	const [errors, setErrors] 				= useState({})

	useEffect(() => {
		fetchConfiguration()
	}, [activeMainTab])

	const fetchConfiguration = async () => {
		try{
			setLoading(true)
			const res  = await axios.get(`${API_BASE_URL}/configuration`)
			const data = res.data?.data || {}
			setForm({
				referred_id_amount: data.referred_id_amount ?? "",
				referred_user_id_amount: data.referred_user_id_amount ?? ""
			})
			setFormData({
				privacyPolicy: data.privacy_policy || "",
				terms: data.terms_and_conditions || "",
				dataDeletionPolicy: data.data_deletion_policy || ""
			})
		}catch{
			toast.error("Failed to load configuration")
		}finally{
			setLoading(false)
		}
	}

	// CHANGE HANDLERS
	const handleChange = (e) => {
		const { name, value } = e.target
		setForm(prev => ({ ...prev, [name]: value }))
	}
	const handleInputChange = (e) => {
		const { name, value } = e.target
		setFormData(prev => ({ ...prev, [name]: value }))
	}

	// SAVE REWARDS 
	const saveRewards = async (e) => {
		e.preventDefault()
		if(!form.referred_id_amount || !form.referred_user_id_amount){
			toast.error("All reward fields are required")
			return
		}
		try{
			setSaving(true)
			await axios.put(`${API_BASE_URL}/configuration`, {
				role: "influencer",
				referred_id_amount: form.referred_id_amount,
				referred_user_id_amount: form.referred_user_id_amount
			})
			toast.success("Rewards updated")
		}catch{
			toast.error("Update failed")
		}finally{
			setSaving(false)
		}
	}

	// SAVE POLICIES 
	const savePolicies = async (e) => {
		e.preventDefault()
		try{
			setSaving(true)
			await axios.put(`${API_BASE_URL}/configuration`, {
				role: "influencer",
				privacy_policy: formData.privacyPolicy,
				terms_and_conditions: formData.terms,
				data_deletion_policy: formData.dataDeletionPolicy
			})
			toast.success("Policies updated successfully")
		}catch{
			toast.error("Update failed")
		}finally{
			setSaving(false)
		}
	}

	return (
		<div className="fade-in">
			<div className="flex items-center mb-6 justify-between">
				<div>
					<h1 className="text-2xl font-bold text-gray-800">Configuration</h1>
					<div className="text-sm text-gray-500 flex items-center gap-1 mt-1">
						<a href="/dashboard">Home</a>
						<ChevronRight size={14} />
						<span style={{ color: theme.primaryGradientStart }}>
							Configuration
						</span>
					</div>
				</div>
			</div>
			<div className="flex justify-center mb-6">
				<div className="inline-flex rounded-md shadow-sm">
					{[
						{ id: "admin", label: "Admin", icon: Shield },
						{ id: "influencer", label: "Influencer", icon: User }
					].map(({ id, label, icon: Icon }, index) => (
						<button
							key		  = {id}
							onClick	  = {() => {
								setActiveMainTab(id)
								setActiveSubTab(id === "admin" ? "rewards" : "privacy")
							}}
							className = {`px-6 py-3 flex items-center ${
								activeMainTab === id ? "text-white" : "bg-white text-gray-600 border border-gray-200"
							}`}
							style	  = { activeMainTab === id ? { background: `linear-gradient(${theme.gradientDirection}, ${theme.primaryGradientStart}, ${theme.primaryGradientEnd})`}
								: {}
							}
						>
							<Icon className="w-5 h-5 mr-2" />
							{label}
						</button>
					))}
				</div>
			</div>
			<div className="bg-white rounded-xl shadow-sm p-6">
				{loading ? (
					<div className="flex justify-center p-10">
						<Loader className="animate-spin" />
					</div>
				) : (
					<>
						<div className="mb-6 border-b border-gray-200">
							<div className="flex gap-6">
								{activeMainTab === "admin" && (
									<>
										<button onClick={() => setActiveSubTab("rewards")}>
											Referral & Rewards
										</button>
										<button onClick={() => setActiveSubTab("banner")}>
											Banner Image
										</button>
									</>
								)}
								{activeMainTab === "influencer" && (
									<>
										<button onClick={() => setActiveSubTab("privacy")}>
										Privacy Policy
										</button>
										<button onClick={() => setActiveSubTab("terms")}>
										Terms & Conditions
										</button>
										<button onClick={() => setActiveSubTab("deletion")}>
										Data Deletion
										</button>
									</>
								)}
							</div>
						</div>
						{activeMainTab === "admin" && activeSubTab === "rewards" && (
							<form onSubmit={saveRewards} className="space-y-6">
								<ThemeUI.Input
									type		= "number"
									name		= "referred_id_amount"
									value		= {form.referred_id_amount}
									onChange	= {handleChange}
									placeholder = "Referrer Reward Amount"
								/>
								<ThemeUI.Input
									type		= "number"
									name		= "referred_user_id_amount"
									value		= {form.referred_user_id_amount}
									onChange    = {handleChange}
									placeholder	= "User Reward Amount"
								/>
								<div className="flex justify-end">
									<ThemeUI.Button type="submit" loading={saving}>
										<Save size={16} className="mr-2" />
										Save
									</ThemeUI.Button>
								</div>
							</form>
						)}
						{activeMainTab === "admin" && activeSubTab === "banner" && (
							<BannerManager />
						)}
						{activeMainTab === "influencer" && activeSubTab === "privacy" && (
							<form onSubmit={savePolicies}>
								<ThemeUI.RichTextEditor
									name	 = "privacyPolicy"
									value	 = {formData.privacyPolicy}
									onChange = {handleInputChange}
									height   = {400}
								/>
								<ThemeUI.Button type="submit" loading={saving}>
									Save Privacy
								</ThemeUI.Button>
							</form>
						)}
						{activeMainTab === "influencer" && activeSubTab === "terms" && (
							<form onSubmit={savePolicies}>
								<ThemeUI.RichTextEditor
									name	 = "terms"
									value	 = {formData.terms}
									onChange = {handleInputChange}
									height	 = {400}
								/>
								<ThemeUI.Button type="submit" loading={saving}>
									Save Terms
								</ThemeUI.Button>
							</form>
						)}
						{activeMainTab === "influencer" && activeSubTab === "deletion" && (
							<form onSubmit={savePolicies}>
								<ThemeUI.RichTextEditor
									name	 = "dataDeletionPolicy"
									value	 = {formData.dataDeletionPolicy}
									onChange = {handleInputChange}
									height   = {400}
								/>
								<ThemeUI.Button type="submit" loading={saving}>
									Save Data Deletion
								</ThemeUI.Button>
							</form>
						)}
					</>
				)}
			</div>
		</div>
	)
}
