import React, { useState, useEffect } from "react"
import axios from "axios"
import { toast } from "react-toastify"
import { ThemeUI } from "../../context/themeUI"
import { useTheme } from "../../context/themeContext"
import { Loader, Trash2 } from "lucide-react"
import { API_BASE_URL } from "../../utils/config";

export default function BannerManager() {
    const { theme } = useTheme()
    const [fileInputKey, setFileInputKey] = useState(Date.now())
    const [promotionData, setPromotionData] = useState({
        hero: {
            title: "",
            image: null,
            isTextEnabled: true,
            existingImage: null
        },
        ads: [
            {
                images: [],
                buttonText: "",
                link: "",
                imageTitle: "",
                isImageTitleEnabled: true,
                isButtonEnabled: true
            }
        ]
    })

    const [heroImagePreview, setHeroImagePreview] = useState(null)
    const [heroImageRemoved, setHeroImageRemoved] = useState(false)

    const [loading, setLoading] = useState(true)
    const [isSubmitting, setIsSubmitting] = useState(false)

    // ================= FETCH =================
    useEffect(() => {
        fetchPromotions()
    }, [])

    const fetchPromotions = async () => {
        try {
            const res = await axios.get(
                `${API_BASE_URL}/configuration?role=influencer`
            )

            const data = res.data?.data
            if (!data) return

            let bannerList = []

            // banner_images comes as STRING → parse it
            if (data.banner_images) {
                try {
                    bannerList = JSON.parse(data.banner_images)
                } catch {
                    bannerList = []
                }
            }

            // convert to UI format
            const formatted = bannerList.map(img => ({
                preview: `${import.meta.env.VITE_STORAGE_URL}/banner/${img.path}`,
                name: img.path
            }))

            setPromotionData(prev => ({
                ...prev,
                ads: [
                    {
                        ...prev.ads[0],
                        images: formatted
                    }
                ]
            }))

        } catch (err) {
            console.error(err)
            toast.error("Failed to load banner")
        } finally {
            setLoading(false)
        }
    }

    // ================= HANDLERS =================
    const handlePromotionInputChange = (section, index, field, value) => {
        if (section === "hero") {
            setPromotionData(prev => ({
                ...prev,
                hero: { ...prev.hero, [field]: value }
            }))
        } else {
            const ads = [...promotionData.ads]
            ads[index][field] = value
            setPromotionData(prev => ({ ...prev, ads }))
        }
    }

    const handleCheckboxChange = (section, index, field) => {
        if (section === "hero") {
            setPromotionData(prev => ({
                ...prev,
                hero: { ...prev.hero, [field]: !prev.hero[field] }
            }))
        } else {
            const ads = [...promotionData.ads]
            ads[index][field] = !ads[index][field]
            setPromotionData(prev => ({ ...prev, ads }))
        }
    }

    const handleAdImages = (files, adIndex) => {
        let fileArray = []

        if (files?.target?.files) {
            fileArray = Array.from(files.target.files)
        } else if (Array.isArray(files)) {
            fileArray = files
        }

        const newImages = fileArray.map(file => {
            const preview = URL.createObjectURL(file)
            return { file, preview, name: file.name }
        })

        setPromotionData(prev => {
            const ads = [...prev.ads]

            ads[adIndex] = {
                ...ads[adIndex],
                images: [...ads[adIndex].images, ...newImages].slice(0, 5)
            }

            return { ...prev, ads }
        })

        // 🔥 reset input so same file can be selected again
        setFileInputKey(Date.now())
    }
    const handleAdImageDelete = (adIndex, fileIndex) => {
        setPromotionData(prev => {
            const updatedAds = [...prev.ads]

            const removed = updatedAds[adIndex].images[fileIndex]
            if (removed?.preview?.startsWith("blob:")) {
                URL.revokeObjectURL(removed.preview)
            }

            updatedAds[adIndex].images.splice(fileIndex, 1)
            return { ...prev, ads: updatedAds }
        })
    }

    // ================= SAVE =================
    const handlePromotionSubmit = async () => {
        try {
            setIsSubmitting(true)

            const form = new FormData()
            const existingNames = []

            promotionData.ads[0].images.forEach(img => {
                if (img.file) {
                    form.append("images", img.file)
                } else {
                    existingNames.push(img.name)
                }
            })

            form.append("existing", JSON.stringify(existingNames))
            form.append("role", "influencer")

            await axios.post(
                `${API_BASE_URL}/configuration/banner-images`,
                form,
                { headers: { "Content-Type": "multipart/form-data" } }
            )

            toast.success("Banner updated")
            fetchPromotions()

        } catch (err) {
            console.error(err)
            toast.error("Failed to update banner")
        } finally {
            setIsSubmitting(false)
        }
    }

    if (loading) {
        return (
            <div className="flex justify-center p-10">
                <Loader className="animate-spin" />
            </div>
        )
    }

    return (
        <div className="space-y-8">
            {/* HEADER */}
            <div className="mb-10">
                <div className="flex items-center mb-4">
                    <div
                        className="h-8 w-8 rounded-full flex items-center justify-center mr-3"
                        style={{
                            background: `linear-gradient(${theme.gradientDirection}, ${theme.primaryGradientStart}, ${theme.primaryGradientEnd})`,
                        }}
                    >
                        <span className="text-white font-medium">1</span>
                    </div>
                    <h3 className="text-lg font-medium">Banner Configuration</h3>
                </div>
            </div>

            {/* ADS */}
            {promotionData.ads.map((ad, index) => (
                <div key={index} className="rounded-lg p-6">
                    {/* images */}
                    <div className="grid grid-cols-3 gap-3 mb-3">
                        {ad.images.map((img, i) => (
                            <div key={i} className="relative">
                                <img
                                    src={img.preview}
                                    className="h-24 w-full object-cover rounded"
                                />
                                <button
                                    onClick={() => handleAdImageDelete(index, i)}
                                    className="absolute top-1 right-1 bg-red-500 text-white p-1 rounded"
                                >
                                    <Trash2 size={14} />
                                </button>
                            </div>
                        ))}
                    </div>

                    <ThemeUI.MultiFileInput
                        key={fileInputKey}
                        onChange={files => handleAdImages(files, index)}
                        maxFiles={5}
                        accept="image/*"
                    />
                    {/* title toggle */}
                    <div className="mt-4">
                        <div className="flex justify-between mb-1">
                            <label>Ad Title</label>
                            <ThemeUI.Checkbox
                                checked={ad.isImageTitleEnabled}
                                onChange={() =>
                                    handleCheckboxChange("ads", index, "isImageTitleEnabled")
                                }
                            />
                        </div>

                        <ThemeUI.Input
                            value={ad.imageTitle}
                            disabled={!ad.isImageTitleEnabled}
                            onChange={e =>
                                handlePromotionInputChange(
                                    "ads",
                                    index,
                                    "imageTitle",
                                    e.target.value
                                )
                            }
                        />
                    </div>

                    {/* button toggle */}
                    <div className="mt-4">
                        <div className="flex justify-between mb-1">
                            <label>Button</label>
                            <ThemeUI.Checkbox
                                checked={ad.isButtonEnabled}
                                onChange={() =>
                                    handleCheckboxChange("ads", index, "isButtonEnabled")
                                }
                            />
                        </div>

                        <ThemeUI.Input
                            placeholder="Button text"
                            value={ad.buttonText}
                            className="mb-5"
                            disabled={!ad.isButtonEnabled}
                            onChange={e =>
                                handlePromotionInputChange(
                                    "ads",
                                    index,
                                    "buttonText",
                                    e.target.value
                                )
                            }
                        />

                        <ThemeUI.Input
                            placeholder="Link"
                            value={ad.link}
                            disabled={!ad.isButtonEnabled}
                            onChange={e =>
                                handlePromotionInputChange(
                                    "ads",
                                    index,
                                    "link",
                                    e.target.value
                                )
                            }
                        />
                    </div>
                </div>
            ))}

            {/* SAVE BUTTON */}
            <div className="flex justify-end mt-8">
                <ThemeUI.Button
                    type="button"
                    onClick={handlePromotionSubmit}
                    loading={isSubmitting}
                    gradientColors={{
                        start: theme.primaryGradientStart,
                        end: theme.primaryGradientEnd
                    }}
                    direction={theme.gradientDirection}
                    className="px-6"
                >
                    {isSubmitting ? (
                        <div className="flex items-center space-x-2">
                            <Loader className="animate-spin h-4 w-4 text-white" />
                            <span>Saving Changes...</span>
                        </div>
                    ) : (
                        <>Save Changes</>
                    )}
                </ThemeUI.Button>
            </div>
        </div>
    )
}