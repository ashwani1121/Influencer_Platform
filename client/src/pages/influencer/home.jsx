import React, { useRef, useState, useLayoutEffect, useEffect } from "react";
import HeroImage from "../../assets/images/influencer/home/Hero.svg";
import SectionImage from "../../assets/images/influencer/home/Section.svg";
import CampaignCard from "../../components/influencer/ui/campaignCard";
import InstagramIcon from '../../assets/images/socialMediaIcon/insta-icon.svg';
import FbIcon from '../../assets/images/socialMediaIcon/fb-icon.svg';
import YoutubeIcon from '../../assets/images/socialMediaIcon/fb-icon.svg';
import { API_BASE_URL } from "../../utils/config";
import {
  Instagram,
  Youtube,
  Facebook,
  ChevronDown,
  Cloud,
  Slack,
  Box,
  ShoppingBag,
  Globe,
  ChevronLeft,
  ChevronRight,
  Video,
  Star,
  TrendingUp,
  Shield,
  Zap,
} from "lucide-react";
import axios from "axios";
import { useAuth } from "../../context/authContext";
import { useNavigate } from "react-router-dom";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import ReviewerCarousel from "../../components/influencer/ui/reviewerCarousel";
import InfluencerCarousel from "../../components/influencer/ui/influencerCarousel";


dayjs.extend(relativeTime);

const Home = () => {
  const navigate= useNavigate();
  const { openLogin } = useAuth();
  const sectionRef = useRef(null);
  const cardsRef = useRef(null);
  const containerRef = useRef(null);
  const headingRef = useRef(null);
  const [setIsModalOpen] = useState(false);
  const [setSelectedCampaign] = useState(null);
  const [openIndex, setOpenIndex] = useState(null);
  const sliderImages = [HeroImage, SectionImage];
  const[bannerImages, setBannerImages] = useState([]);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [campaignCardsData,setCampaignCardsData] = useState([]);
  const [advertiserDetails, setAdvertiserDetails] = useState([]);
  const [influencerDetails, setInfluencerDetails] = useState([]);
  const [influencerStats,setInfluencerStats] = useState(null);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % sliderImages.length);
    }, 3000);
    return () => clearInterval(timer);
  }, []);

  const nextSlide = () => setCurrentSlide((prev) => (prev + 1) % sliderImages.length);
  const prevSlide = () => setCurrentSlide((prev) =>
    prev === 0 ? sliderImages.length - 1 : prev - 1,
  );
  const steps = [
    {
      id: 1,
      title: "Create Your Profile",
      description: "Sign up and connect your social accounts in seconds",
      iconPath: "/images/img1.svg",
    },
    {
      id: 2,
      title: "Browse Campaigns",
      description: "Find brand deals that match your audience and styles",
      iconPath: "/images/img2.svg",
    },
    {
      id: 3,
      title: "Create Content",
      description: "Submit authentic content following brand guidelines",
      iconPath: "/images/img3.svg",
    },
    {
      id: 4,
      title: "Get Paid",
      description: "Receive payment directly after brad approval",
      iconPath: "/images/img4.svg",
    },
  ];
  const faqs = [
    {
      q: "Is it free to join as an influencer?",
      a: "Yes, joining the platform is completely free for influencers.",
    },
    {
      q: "How do I get paid?",
      a: "You get paid directly to your linked bank account after your content is approved by the brand.",
    },
    {
      q: "Do I need a minimum number of followers?",
      a: "No, there is no minimum follower requirement. Brands focus on content quality and audience relevance.",
    },
    {
      q: "How long does approval take?",
      a: "Most brands review and approve submissions within 24 to 48 hours.",
    },
    {
      q: "What happens if my content is rejected?",
      a: "If your content is rejected, brands usually provide feedback so you can revise and resubmit.",
    },
    {
      q: "Which platforms are supported?",
      a: "Currently, Instagram, YouTube, and Facebook are supported.",
    },
  ];

  
  const MockCampaignCardsData = [
    {
      id: 1,
      brand: "Nike Running",
      platformIcon: <Instagram className="w-[20px] h-[20px] text-[#E1306C]" />,
      iconBg: "bg-gradient-to-tr from-[#fdf497] via-[#fd5949] to-[#d6249f]",
      tags: ["Instagram reels", "8 Accepted/Out of 10"],
      type: "Video",
      deliverables: "1 Deliverable",
      deadline: "Jan 4, 2026",
      desc: "Create an energetic reel showcasing Nike running shoes in action",
      categoryTags: ["Instagram reels", "Tech"],
      language: "Tamil",
      mainIcon: <Video className="w-3.5 h-3.5 text-white" />,
      mainIconBg: "bg-[#694CFA]",
    },
    {
      id: 2,
      brand: "Nike Running",
      platformIcon: <Youtube className="w-[20px] h-[20px] text-white" fill="currentColor" />,
      iconBg: "bg-[#FF0000]",
      tags: ["Instagram reels", "8 Accepted/Out of 10"],
      type: "Video",
      deliverables: "1 Deliverable",
      deadline: "Jan 4, 2026",
      desc: "Create an energetic reel showcasing Nike running shoes in action",
      categoryTags: ["Instagram reels", "Tech"],
      language: "Tamil",
      mainIcon: <Video className="w-3.5 h-3.5 text-white" />,
      mainIconBg: "bg-[#694CFA]",
    },
    {
      id: 3,
      brand: "Nike Running",
      platformIcon: <Facebook className="w-[20px] h-[20px] text-white" fill="currentColor" />,
      iconBg: "bg-[#1877F2]",
      tags: ["Instagram reels", "8 Accepted/Out of 10"],
      type: "Video",
      deliverables: "1 Deliverable",
      deadline: "Jan 4, 2026",
      desc: "Create an energetic reel showcasing Nike running shoes in action",
      categoryTags: ["Instagram reels", "Tech"],
      language: "Tamil",
      mainIcon: <Video className="w-3.5 h-3.5 text-white" />,
      mainIconBg: "bg-[#694CFA]",
    },
    {
      id: 4,
      brand: "Nike Running",
      platformIcon: <Instagram className="w-[20px] h-[20px] text-white" />,
      iconBg: "bg-gradient-to-tr from-[#fdf497] via-[#fd5949] to-[#d6249f]",
      tags: ["Instagram reels", "8 Accepted/Out of 10"],
      type: "Video",
      deliverables: "1 Deliverable",
      deadline: "Jan 4, 2026",
      desc: "Create an energetic reel showcasing Nike running shoes in action",
      categoryTags: ["Instagram reels", "Tech"],
      language: "Tamil",
      mainIcon: <Video className="w-3.5 h-3.5 text-white" />,
      mainIconBg: "bg-[#694CFA]",
    },
    {
      id: 5,
      brand: "Nike Running",
      platformIcon: <Instagram className="w-[20px] h-[20px] text-white" />,
      iconBg: "bg-gradient-to-tr from-[#fdf497] via-[#fd5949] to-[#d6249f]",
      tags: ["Instagram reels", "8 Accepted/Out of 10"],
      type: "Video",
      deliverables: "1 Deliverable",
      deadline: "Jan 4, 2026",
      desc: "Create an energetic reel showcasing Nike running shoes in action",
      categoryTags: ["Instagram reels", "Tech"],
      language: "Tamil",
      mainIcon: <Video className="w-3.5 h-3.5 text-white" />,
      mainIconBg: "bg-[#694CFA]",
    },
    {
      id: 6,
      brand: "Nike Running",
      platformIcon: <Instagram className="w-[20px] h-[20px] text-white" />,
      iconBg: "bg-gradient-to-tr from-[#fdf497] via-[#fd5949] to-[#d6249f]",
      tags: ["Instagram reels", "8 Accepted/Out of 10"],
      type: "Video",
      deliverables: "1 Deliverable",
      deadline: "Jan 4, 2026",
      desc: "Create an energetic reel showcasing Nike running shoes in action",
      categoryTags: ["Instagram reels", "Tech"],
      language: "Tamil",
      mainIcon: <Video className="w-3.5 h-3.5 text-white" />,
      mainIconBg: "bg-[#694CFA]",
    },
    {
      id: 7,
      brand: "Nike Running",
      platformIcon: <Instagram className="w-[20px] h-[20px] text-white" />,
      iconBg: "bg-gradient-to-tr from-[#fdf497] via-[#fd5949] to-[#d6249f]",
      tags: ["Instagram reels", "8 Accepted/Out of 10"],
      type: "Video",
      deliverables: "1 Deliverable",
      deadline: "Jan 4, 2026",
      desc: "Create an energetic reel showcasing Nike running shoes in action",
      categoryTags: ["Instagram reels", "Tech"],
      language: "Tamil",
      mainIcon: <Video className="w-3.5 h-3.5 text-white" />,
      mainIconBg: "bg-[#694CFA]",
    },
    {
      id: 8,
      brand: "Nike Running",
      platformIcon: <Instagram className="w-[20px] h-[20px] text-white" />,
      iconBg: "bg-gradient-to-tr from-[#fdf497] via-[#fd5949] to-[#d6249f]",
      tags: ["Instagram reels", "8 Accepted/Out of 10"],
      type: "Video",
      deliverables: "1 Deliverable",
      deadline: "Jan 4, 2026",
      desc: "Create an energetic reel showcasing Nike running shoes in action",
      categoryTags: ["Instagram reels", "Tech"],
      language: "Tamil",
      mainIcon: <Video className="w-3.5 h-3.5 text-white" />,
      mainIconBg: "bg-[#694CFA]",
    },
    {
      id: 9,
      brand: "Nike Running",
      platformIcon: <Instagram className="w-[20px] h-[20px] text-white" />,
      iconBg: "bg-gradient-to-tr from-[#fdf497] via-[#fd5949] to-[#d6249f]",
      tags: ["Instagram reels", "8 Accepted/Out of 10"],
      type: "Video",
      deliverables: "1 Deliverable",
      deadline: "Jan 4, 2026",
      desc: "Create an energetic reel showcasing Nike running shoes in action",
      categoryTags: ["Instagram reels", "Tech"],
      language: "Tamil",
      mainIcon: <Video className="w-3.5 h-3.5 text-white" />,
      mainIconBg: "bg-[#694CFA]",
    },
    {
      id: 10,
      brand: "Nike Running",
      platformIcon: <Instagram className="w-[20px] h-[20px] text-white" />,
      iconBg: "bg-gradient-to-tr from-[#fdf497] via-[#fd5949] to-[#d6249f]",
      tags: ["Instagram reels", "8 Accepted/Out of 10"],
      type: "Video",
      deliverables: "1 Deliverable",
      deadline: "Jan 4, 2026",
      desc: "Create an energetic reel showcasing Nike running shoes in action",
      categoryTags: ["Instagram reels", "Tech"],
      language: "Tamil",
      mainIcon: <Video className="w-3.5 h-3.5 text-white" />,
      mainIconBg: "bg-[#694CFA]",
    },

  ];

  const mapReviews = (apiReviews) => {
    return apiReviews.map((r) => {
      const name = r.reviewer?.name || "User";

      // 🔵 initials
      const initials = name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2);

      return {
        id: r.id,
        initials,
        name,
        star:r.star,
        title: r.title,
        description: r.description,
        time: dayjs(r.created_at).fromNow(),
        reviewer:r.reviewer,
        reviewed_user:r.reviewed_user,
        bgGradient: "from-[#5325A4] to-[#2B0A66]"
      };
    });
  };

  const reviewss = [
    {
      id: 1,
      initials: "JM",
      name: "Jessica Martinez",
      role: "Founder, Acme Travels",
      text: "This platform completely changed my content creation game. I've earned over $5,000 in just 2 months!",
      time: "2 days ago",
      bgGradient: "from-[#5325A4] to-[#2B0A66]",
    },
    {
      id: 2,
      initials: "DK",
      name: "David Kim",
      role: "Tech Reviewer",
      text: "The easiest way to connect with brands. The payment system is transparent and fast.",
      time: "5 days ago",
      bgGradient: "from-[#FF5F6D] to-[#FFC371]",
    },
    {
      id: 2,
      initials: "DK",
      name: "David Kim",
      role: "Tech Reviewer",
      text: "The easiest way to connect with brands. The payment system is transparent and fast.",
      time: "5 days ago",
      bgGradient: "from-[#FF5F6D] to-[#FFC371]",
    },
    {
      id: 2,
      initials: "DK",
      name: "David Kim",
      role: "Tech Reviewer",
      text: "The easiest way to connect with brands. The payment system is transparent and fast.",
      time: "5 days ago",
      bgGradient: "from-[#FF5F6D] to-[#FFC371]",
    },
    {
      id: 2,
      initials: "DK",
      name: "David Kim",
      role: "Tech Reviewer",
      text: "The easiest way to connect with brands. The payment system is transparent and fast.",
      time: "5 days ago",
      bgGradient: "from-[#FF5F6D] to-[#FFC371]",
    },
    {
      id: 2,
      initials: "DK",
      name: "David Kim",
      role: "Tech Reviewer",
      text: "The easiest way to connect with brands. The payment system is transparent and fast.",
      time: "5 days ago",
      bgGradient: "from-[#FF5F6D] to-[#FFC371]",
    },
    {
      id: 2,
      initials: "DK",
      name: "David Kim",
      role: "Tech Reviewer",
      text: "The easiest way to connect with brands. The payment system is transparent and fast.",
      time: "5 days ago",
      bgGradient: "from-[#FF5F6D] to-[#FFC371]",
    },
    {
      id: 2,
      initials: "DK",
      name: "David Kim",
      role: "Tech Reviewer",
      text: "The easiest way to connect with brands. The payment system is transparent and fast.",
      time: "5 days ago",
      bgGradient: "from-[#FF5F6D] to-[#FFC371]",
    },
    {
      id: 2,
      initials: "DK",
      name: "David Kim",
      role: "Tech Reviewer",
      text: "The easiest way to connect with brands. The payment system is transparent and fast.",
      time: "5 days ago",
      bgGradient: "from-[#FF5F6D] to-[#FFC371]",
    },
  ];

  const Feature = ({ icon, title, desc }) => (
    <div className="flex items-start gap-4">
      <div className="w-12 h-12 flex items-center justify-center">
        <img src={icon} alt={title} className="w-12 h-12" />
      </div>
      <div>
        <h4 className="font-semibold text-black">{title}</h4>
        <p className="text-sm text-black/60">{desc}</p>
      </div>
    </div>
  );
  const Stat = ({ value, label }) => (
    <div className="border-2 border-gray-100 rounded-xl p-4">
      <h3 className="text-3xl font-semibold">{value}</h3>
      <p className="text-sm text-black/60">{label}</p>
    </div>
  );


  async function fetchBannerImages() {
    const res = await axios.get(`${API_BASE_URL}/configuration`)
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
    const formatted = bannerList.map(img => ({
      preview: `${import.meta.env.VITE_STORAGE_URL}/banner/${img.path}`,
      name: img.path
    }))
    setBannerImages(formatted);
  }

  const getPlatformIcon = (name) => {
    if (!name) return null;

    const n = name.toLowerCase();

    if (n.includes("instagram")) return InstagramIcon;
    if (n.includes("facebook")) return FbIcon;
    if (n.includes("youtube")) return YoutubeIcon;

    return null;
  };

  async function fetchCampaignCards() {
    const res = await axios.get(`${API_BASE_URL}/campaigns/available`,
      {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("accessToken")}`
        }
      }
    )
  const data = res.data?.data;
    const mapped = (data?.campaigns || []).map(item => ({
      id: item.id,
      brand: item.organization_name,
      title: item.title,

      type: item.content_type,
      deliverables: `${item.deliverables?.count || 0} Deliverables`,
      deadline: item.timeline?.deadline_formatted,
      start_date : item.timeline?.start,
      end_date : item.timeline?.end,
      desc: item.overview,

      language: item.languages?.[0]?.name || "",
      participants: item.participants || {
        acceptance_ratio: "0",
        current: 0,
        max: null,
        slots_remaining: null
      },
      platforms: (item.platforms || []).map(p => ({
        id: p.id,
        name: p.name,
        icon_url: p.icon_url,
        local_icon: getPlatformIcon(p.name)
      })),
      tags: [
        item.platforms?.[0]?.name,
        `${item.participants?.current || 0}/${item.participants?.max || 0}`
      ]
    }));

  setCampaignCardsData(mapped);    
  }
  async function fetchReview() {
    const res = await axios.get(`${API_BASE_URL}/reviews`,
      {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("accessToken")}`
        }
      }
    )
  const data = res.data?.data;
  setInfluencerStats(data?.influencer?.stats)
  const reviews = mapReviews(data.influencer.reviews);
  setAdvertiserDetails(data.advertiser);
  setInfluencerDetails(reviews)

  }
  useEffect(()=>{
    fetchBannerImages()
    fetchCampaignCards()
    fetchReview()
  },[])

  const handleSeeAllClick = () => {
    const token = localStorage.getItem("accessToken");

    if (token && token !== "null") {
      navigate("/dashboard");
    } else {
      openLogin(); 
    }
  };
  

  return (
    <>
      {/* <Hero /> */}
      <section className="relative w-full mt-16 sm:mt-20 lg:mt-20 group overflow-hidden">
        <div
          className="w-full flex transition-transform duration-500 ease-out items-start"
          style={{ transform: `translateX(-${currentSlide * 100}%)` }}
        >
          {bannerImages.map((img, index) => (
            <div key={index} className="w-full flex-shrink-0 relative ">
              <img
                src={img.preview}
                alt={`Slide ${index + 1}`}
                className="w-full h-full block"
              />
            </div>
          ))}
        </div>
        <button
          onClick={prevSlide}
          className="absolute left-2 sm:left-4 top-1/3 bg-black/10 hover:bg-white/50 p-1.5 sm:p-2 rounded-full backdrop-blur-sm transition-all opacity-100 lg:opacity-0 lg:group-hover:opacity-100 z-10"
        >
          <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6 text-black" />
        </button>
        <button
          onClick={nextSlide}
          className="absolute right-2 sm:right-4 top-1/3 bg-black/10 hover:bg-white/50 p-1.5 sm:p-2 rounded-full backdrop-blur-sm transition-all opacity-100 lg:opacity-0 lg:group-hover:opacity-100 z-10"
        >
          <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6 text-black" />
        </button>
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2 z-10">
          <div className="flex gap-2 mt-3">
          {bannerImages.map((img, index) => (
            <button
              key={index}
              onClick={() => setCurrentSlide(index)}
              className={`rounded-full transition-all border border-black/10 shadow-sm ${
                currentSlide === index
                  ? "bg-white w-4 h-1.5 sm:w-6 sm:h-2.5"
                  : "bg-white/50 w-1.5 h-1.5 sm:w-2.5 sm:h-2.5 hover:bg-white/80"
              }`}
            />
          ))}
        </div>
        </div>
      </section>

      {/* --- NEW LOGO TICKER SECTION START --- */}
     <div className="w-full overflow-hidden bg-white py-4 sm:py-8 lg:py-10">
        <div className="max-w-[1440px] mx-auto overflow-hidden px-4">
          <div className="flex animate-infinite-scroll hover:pause">
            {[1, 2].map((loop) => (
              <div
                key={loop}
                className="flex items-center shrink-0 grayscale opacity-50 hover:opacity-100 transition-opacity duration-300"
                style={{ gap: '2rem', paddingRight: '2rem' }} // Reduced gap for mobile
              >
                <span className="text-xl sm:text-2xl md:text-3xl font-bold tracking-tighter text-gray-900">yotpo.</span>
                <span className="text-lg sm:text-xl md:text-2xl font-black text-gray-900">INVETERATE</span>
                <span className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900">klaviyo</span>
                <span className="text-xl sm:text-2xl md:text-3xl font-semibold text-gray-900 italic">attentive</span>
                <div className="flex items-center gap-2 font-bold text-xl sm:text-2xl md:text-3xl text-gray-900">
                  <ShoppingBag className="w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7" /> shopify
                </div>
                <span className="text-xl sm:text-2xl md:text-3xl font-medium text-gray-900">gorgias</span>
                <span className="text-xl sm:text-2xl md:text-3xl font-light text-gray-900">smile.io</span>
                <div className="flex items-center gap-2 font-bold text-xl sm:text-2xl md:text-3xl text-gray-900">
                  <Box className="w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7" /> Adobe
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      
      <div className="w-full flex justify-center py-8 mt-12 md:mt-20">
        <div className="w-full max-w-[1280px] px-4 md:px-8 flex flex-col items-center gap-6 md:gap-8 z-10">
          <p className=" text-base md:text-lg text-black/50 text-center max-w-[90%] md:max-w-full">
            Trusted by 100k+ creators across top social platforms
          </p>
          <div className="flex flex-wrap justify-center gap-x-8 gap-y-4 md:gap-x-12 md:gap-y-6 cursor-pointer">
            <div className="flex items-center gap-2 md:gap-3 group">
              <div
                className="w-6 h-6 md:w-7 md:h-7 flex items-center justify-center rounded-lg transition-transform group-hover:scale-110"
                style={{
                  background:
                    "radial-gradient(circle at 30% 107%, #fdf497 0%, #fdf497 5%, #fd5949 45%, #d6249f 60%, #285AEB 90%)",
                }}
              >
                <Instagram className="w-3.5 h-3.5 md:w-4 md:h-4 text-white" />
              </div>
              <span className="font-medium text-sm md:text-base text-black">
                Instagram
              </span>
            </div>
            <div className="flex items-center gap-2 md:gap-3 group">
              <Youtube
                className="w-7 h-7 md:w-8 md:h-8 text-[#FF0000] transition-transform group-hover:scale-110"
                strokeWidth={1.5}
                fill="#FF0000"
                stroke="white"
              />
              <span className="font-medium text-sm md:text-base text-black">
                Youtube
              </span>
            </div>
            <div className="flex items-center gap-2 md:gap-3 group">
              <Facebook
                className="w-6 h-6 md:w-7 md:h-7 text-[#1877F2] transition-transform group-hover:scale-110"
                fill="#1877F2"
                stroke="white"
              />
              <span className="font-medium text-sm md:text-base text-black">
                Facebook
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Steps Section */}
      <section
        ref={containerRef}
        className="w-full py-[60px] flex justify-center"
      >
        <div className="w-full max-w-[1440px] px-8 flex flex-col gap-16">
          <div className="flex flex-col items-center gap-4 text-center">
            <h2 className="  text-3xl md:text-[36px] leading-[48px] text-black">
              Transform Your Content Into a
              <br />
              <span className="text-[#6B4EFF]">Revenue Stream</span>
            </h2>
            <p className="  text-lg text-black/60 max-w-[672px]">
              Start earning from your content in four simple steps
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 perspective-[1200px]">
            {steps.map((step) => (
              <div
                key={step.id}
                className="tilt-card flex flex-col p-4 gap-[60px] h-auto lg:h-[236px] rounded-[24px] border border-[#F3F4F6]"
                style={{
                  background:
                    "linear-gradient(180deg, #F9FAFB 0%, #FFFFFF 100%)",
                  transformStyle: "preserve-3d",
                }}
              >
                <div className="flex justify-between items-center w-full">
                  <img
                    src={step.iconPath}
                    alt={step.title}
                    className="w-12 h-12 object-contain"
                  />
                  <span className=" font-semibold text-[64px] leading-[93%] text-[#99A1AF] opacity-[0.38]">
                    {step.id}
                  </span>
                </div>
                <div className="flex flex-col gap-2">
                  <h3 className=" font-semibold text-xl text-black">
                    {step.title}
                  </h3>
                  <p className="  text-base text-black/60 leading-[150%]">
                    {step.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* <Campaign /> */}
      <section className="w-full flex justify-center py-[60px] bg-[#F7F7F7]">
        <div className="w-full max-w-[1440px] px-8 flex flex-col items-center gap-[40px]">
          <div className="flex flex-col items-center gap-[16px]">
            <h2 className="text-[36px] leading-[48px] font-normal text-black text-center ">
              Explore Ongoing <span className="text-[#6B4EFF]">Campaigns</span>
            </h2>
            <p className="text-[18px] leading-[28px] font-normal text-black/60 text-center ">
              Find campaigns that match your interests
            </p>
          </div>
          <div className="w-full grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {campaignCardsData.map((campaign) => (
              <CampaignCard
                key={campaign.id}
                data={campaign}
                onViewDetails={(campaignData) => {
                  setSelectedCampaign(campaignData);
                  setIsModalOpen(true);
                }}
              />
            ))}
          </div>
          <div className="mt-[40px]">
            <button
              onClick={() => handleSeeAllClick()}
              className="w-[170px] h-[45px] bg-[rgba(255,255,255,0.54)] border-[1.2px] border-[#6B4EFF] rounded-[4px] flex items-center justify-center shadow-sm hover:shadow-md transition-all group p-0 cursor-pointer"
            >
              <span className="text-[#6B4EFF] text-[16px] font-medium  group-hover:scale-105 transition-transform">
                See all
              </span>
            </button>
          </div>
        </div>
      </section>
      {/* Build /> */}
      <section className="w-full flex justify-center py-16 md:py-28 ">
        <div className="flex flex-col items-center gap-12 w-full max-w-[1440px] px-2 md:px-2">
          <div className="flex flex-col items-center gap-4 w-full">
            <div className="flex flex-col items-center w-full">
              <h2 className=" font-medium text-[28px] md:text-[36px] leading-[48px] text-center text-black">
                Built to Help You <span className="text-[#6B4EFF]">Grow</span>
              </h2>
            </div>
            <div className="flex flex-col items-center w-full max-w-[672px]">
              <p className=" text-[16px] md:text-[18px] leading-[28px] text-center text-black/60">
                Join thousands of creators earning consistently with top brands
              </p>
            </div>
          </div>
          <div className="w-full grid grid-cols-1 xl:grid-cols-2 gap-12 lg:gap-8 items-start justify-items-center">
            <div className="relative w-full max-w-[560px] h-[594px] flex flex-row items-start gap-[11.35px] hidden md:flex">
              <div className="relative w-full max-w-[584px] bg-[#f2f0fe] rounded-[24px] p-2 flex flex-col md:flex-row gap-3 min-h-[500px]">
                <ReviewerCarousel reviews={influencerDetails}/>
              </div>
            </div>
            {/* Right Column */}
            <div className="flex flex-col gap-4 w-full max-w-[656px] h-[629px] mx-auto lg:mx-0">

              {/* Header Line */}
              <div className="flex items-center gap-4 h-[42px] shrink-0">
                <h2 className="text-[28px] leading-[42px] font-medium  text-[#6B4EFF] whitespace-nowrap">
                  Advertiser’s Reviews
                </h2>
                <div className="flex-1 border-t-[1.5px] border-[#6B4EFF]"></div>
              </div>

              {/* Scroll Container */}
              <div className="relative w-full h-[450px] overflow-hidden">
                <div className="animate-scroll-vertical w-full grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[...influencerDetails, ...influencerDetails].map((review, index) => (
                    <div
                      key={`${review.id}-${index}`}
                      className="box-border w-full sm:w-[295px] h-[219px] bg-white border border-[#F3F4F6] rounded-[12px] p-4 flex flex-col gap-3 shrink-0"
                    >
                      <div className="flex gap-3 h-[48px]">
                        <div className="box-border w-[48px] h-[48px] border-2 border-[#F3F4F6] rounded-full flex items-center justify-center shrink-0">
                          <div className={`w-[44px] h-[44px] rounded-full bg-gradient-to-br ${review.bgGradient} flex items-center justify-center`}>
                            <span className="text-white font-semibold text-[16px] leading-[24px] font-[Segoe_UI]">
                              {review.initials}
                            </span>
                          </div>
                        </div>
                        <div className="flex flex-col gap-1 flex-1 min-w-0">
                          <div className="flex justify-between items-center h-[24px]">
                            <span className=" font-semibold text-[16px] leading-[24px] text-black truncate">
                              {review.name}
                            </span>
                            <div className="box-border px-2 py-[2px] h-[22px] bg-[#DCFCE7] rounded-[4px] flex items-center justify-center">
                              <span className="text-[10px] font-medium  text-[#008236] leading-[16px]">
                                Verified
                              </span>
                            </div>
                          </div>
                          <span className="text-[14px]  text-black/60 leading-[20px] truncate">
                            {review.title}
                          </span>
                        </div>
                      </div>
                      <div className="flex gap-1 h-[16px] items-center">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star key={star} size={16} className="text-[#FCC800] fill-[#FCC800]" />
                        ))}
                      </div>
                      <p className="text-[14px] leading-[23px]  text-black/80 h-[69px] line-clamp-3">
                        {review.description}
                      </p>
                      <span className="text-[12px]  text-black/60 h-[16px] flex items-center">
                        {review.time}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="box-border w-full h-[105px] p-6 rounded-[16px] border-2 border-[#E9D4FF] bg-gradient-to-br from-[#FAF5FF] to-[#EFF6FF] flex justify-between items-center mt-auto z-10 relative">
                <div className="flex flex-col gap-1 w-[174px]">
                  <div className="flex items-center gap-2 h-[28px]">
                    <div className="flex gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star key={star} size={20} className="text-[#FCC800] fill-[#FCC800]" />
                      ))}
                    </div>
                    <span className="text-[18px] font-bold  text-black leading-[28px]">
                     {influencerStats?.average_rating}/5.0
                    </span>
                  </div>
                  <span className="text-[14px]  text-black/60 leading-[20px]">
                    Based on {influencerStats?.total_reviews}+ reviews
                  </span>
                </div>
                <div className="flex flex-col items-end w-[71px]">
                  <span className="text-[30px] leading-[36px] font-bold  text-black text-right">
                    {influencerStats?.average_percentage}%
                  </span>
                  <span className="text-[12px]  text-black/60 leading-[16px] text-right">
                    Satisfaction
                  </span>
                </div>
              </div>

            </div>
          </div>
        </div>
      </section>

      <section className="w-full flex justify-center">
        <div className="flex flex-col items-center gap-12 w-full max-w-[1440px]  md:px-2">
          <div className="w-full grid grid-cols-1 xl:grid-cols-2 gap-12 lg:gap-8 items-start justify-items-center">
            <div className="flex flex-col gap-4 w-full max-w-[656px] h-[629px] mx-auto lg:mx-0">
              <div className="flex items-center gap-24 h-[42px] shrink-0">
                <h2 className="text-[28px] leading-[42px] font-medium text-[#6B4EFF] whitespace-nowrap">
                  Influencer's Reviews
                </h2>
                <div className="flex-1 border-t-[1.5px] border-[#6B4EFF]"></div>
              </div>
              <div className="relative w-full h-[450px] overflow-hidden flex flex-col justify-center">
                <div className="animate-scroll-horizontal grid grid-rows-1 sm:grid-rows-2 grid-flow-col gap-3">
                  {[...influencerDetails, ...influencerDetails].map((review, index) => (
                    <div
                      key={`${review.id}-${index}`}
                      className="box-border w-full sm:w-[295px] h-[219px] bg-white border border-[#F3F4F6] rounded-[12px] p-4 flex flex-col gap-3 shrink-0"
                    >
                      <div className="flex gap-3 h-[48px]">
                        <div className="box-border w-[48px] h-[48px] border-2 border-[#F3F4F6] rounded-full flex items-center justify-center shrink-0">
                          <div className={`w-[44px] h-[44px] rounded-full bg-gradient-to-br ${review.bgGradient} flex items-center justify-center`}>
                            <span className="text-white font-semibold text-[16px] leading-[24px] font-[Segoe_UI]">
                              {review.initials}
                            </span>
                          </div>
                        </div>
                        <div className="flex flex-col gap-1 flex-1 min-w-0">
                          <div className="flex justify-between items-center h-[24px]">
                            <span className="font-semibold text-[16px] leading-[24px] text-black truncate">
                              {review.name}
                            </span>
                            <div className="box-border px-2 py-[2px] h-[22px] bg-[#DCFCE7] rounded-[4px] flex items-center justify-center">
                              <span className="text-[10px] font-medium text-[#008236] leading-[16px]">
                                Verified
                              </span>
                            </div>
                          </div>
                          <span className="text-[14px] text-black/60 leading-[20px] truncate">
                            {review.titlle}
                          </span>
                        </div>
                      </div>
                      <div className="flex gap-1 h-[16px] items-center">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star key={star} size={16} className="text-[#FCC800] fill-[#FCC800]" />
                        ))}
                      </div>
                      <p className="text-[14px] leading-[23px] text-black/80 h-[69px] line-clamp-3">
                        {review.description}
                      </p>
                      <span className="text-[12px] text-black/60 h-[16px] flex items-center">
                        {review.time}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="box-border w-full h-[105px] p-6 rounded-[16px] border-2 border-[#E9D4FF] bg-gradient-to-br from-[#FAF5FF] to-[#EFF6FF] flex justify-between items-center mt-auto z-10 relative">
                <div className="flex flex-col gap-1 w-[174px]">
                  <div className="flex items-center gap-2 h-[28px]">
                    <div className="flex gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star key={star} size={20} className="text-[#FCC800] fill-[#FCC800]" />
                      ))}
                    </div>
                    <span className="text-[18px] font-bold text-black leading-[28px]">
                      {influencerStats?.average_rating}/5.0
                    </span>
                  </div>
                  <span className="text-[14px] text-black/60 leading-[20px]">
                    Based on {influencerStats?.total_reviews}+ reviews
                  </span>
                </div>
                <div className="flex flex-col items-end w-[71px]">
                  <span className="text-[30px] leading-[36px] font-bold text-black text-right">
                    {influencerStats?.average_percentage}%
                  </span>
                  <span className="text-[12px] text-black/60 leading-[16px] text-right">
                    Satisfaction
                  </span>
                </div>
              </div>
            </div>
            <div className="relative w-full max-w-[560px] h-[594px] flex flex-row items-start gap-[16.35px] hidden md:flex">
              <div className="relative w-full max-w-[600px] bg-[#f2f0fe] rounded-[24px] p-2 flex flex-col md:flex-row gap-6 min-h-[500px]">
                      <InfluencerCarousel reviews={influencerDetails} />
              </div>
            </div>

          </div>
        </div>
      </section>
      {/* <PaymentSection /> */}
      <section className="w-full bg-white py-16 flex justify-center">
        <div className="w-full max-w-[1440px] px-8 grid grid-cols-1 lg:grid-cols-2 gap-16">
          <div className="space-y-8 lg:order-1">
            <div
              className="relative text-white rounded-2xl p-8 mt-12 bg-no-repeat bg-cover bg-center overflow-hidden"
              style={{ backgroundImage: "url('/images/paymentframe.svg')" }}
            >
              <img
                src="/images/arr.svg"
                alt="arrow"
                className="absolute top-8 right-6 w-6 h-6 z-10 filter brightness-0 invert"
              />
              <div className="relative z-20">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-sm opacity-80">Available Balance</p>
                    <h3 className="text-3xl font-bold">₹1,250.00</h3>
                  </div>
                </div>
                <div className="mt-10 border-t border-white/20 pt-6 flex justify-between">
                  <div>
                    <p className="text-xs opacity-70">Pending</p>
                    <p className="font-semibold">₹450.00</p>
                  </div>
                  <div>
                    <p className="text-xs opacity-70">This Month</p>
                    <p className="font-semibold">₹2,100.00</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="border-2 border-gray-100 rounded-2xl p-6">
              <h4 className="font-semibold mb-4">Recent Transactions</h4>
              <div className="space-y-4">
                {[
                  {
                    name: "Fashion Nova",
                    date: "Jan 15, 2026",
                    amount: "+$350",
                  },
                  {
                    name: "TechGear Pro",
                    date: "Jan 14, 2026",
                    amount: "+$200",
                  },
                ].map((tx, index) => (
                  <div
                    key={index}
                    className="flex justify-between items-center"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
                        ✓
                      </div>
                      <div>
                        <p className="font-medium">{tx.name}</p>
                        <p className="text-xs text-black/50">{tx.date}</p>
                      </div>
                    </div>
                    <p className="font-semibold text-green-600">{tx.amount}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-8 lg:order-2">
            <span className="inline-flex items-center px-3 py-1 text-sm font-semibold text-green-700 bg-green-100 rounded-lg">
              EARNINGS
            </span>
            <h2
              ref={headingRef}
              className="text-2xl lg:text-3xl font-medium overflow-visible"
            >
              {"Fast &".split(" ").map((word, i) => (
                <span
                  key={`fast-${i}`}
                  className="word inline-block mr-2 text-black"
                >
                  {word}
                </span>
              ))}
              {"Secure Payments".split(" ").map((word, i) => (
                <span
                  key={`secure-${i}`}
                  className="word inline-block mr-2 text-[#6B4EFF]"
                >
                  {word}
                </span>
              ))}
            </h2>
            <p className="text-lg text-black/60">
              Get paid quickly and securely with multiple payout options. No
              hidden fees, transparent processing.
            </p>

            <div className="space-y-6">
              <Feature
                icon="/images/sec.svg"
                title="Secure Processing"
                desc="Bank-level encryption for all transactions"
              />
              <Feature
                icon="/images/clo.svg"
                title="Quick Withdrawals"
                desc="Access your earnings anytime with instant transfers"
              />
              <Feature
                icon="/images/aro.svg"
                title="No Hidden Fees"
                desc="100% transparent pricing — what you earn is what you get"
              />
            </div>
            <div className="grid grid-cols-2 gap-4 pt-6">
              <Stat value="2M+" label="Paid to Creators" />
              <Stat value="24hrs" label="Average Payout Time" />
            </div>
          </div>
        </div>
      </section>

      {/* <OurPartners /> */}
      <section className="w-full py-16 md:py-20 bg-white flex flex-col items-center">
        <div className="w-full max-w-[1440px] px-0 md:px-0 flex flex-col items-center gap-12">
          <h2 className="  text-2xl sm:text-3xl md:text-4xl text-black text-center">
            Our Partners
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-y-14 gap-x-16 items-center justify-items-center text-[#747fa6] w-full cursor-pointer">
            <div className="flex items-center gap-3 hover:text-gray-700">
              <Cloud className="w-7 h-7" />
              <span className="text-base font-medium">Atlassian</span>
            </div>
            <div className="flex items-center gap-3 hover:text-gray-700">
              <Slack className="w-7 h-7" />
              <span className="text-base font-medium">Slack</span>
            </div>
            <div className="flex items-center gap-3 hover:text-gray-700">
              <Box className="w-7 h-7" />
              <span className="text-base font-medium">Dropbox</span>
            </div>
            <div className="flex items-center gap-3 hover:text-gray-700">
              <ShoppingBag className="w-7 h-7" />
              <span className="text-base font-medium">Shopify</span>
            </div>
            <div className="flex items-center gap-3 hover:text-gray-700">
              <Globe className="w-7 h-7" />
              <span className="text-base font-medium">Google</span>
            </div>
          </div>
        </div>
      </section>

      {/* <FAQSection /> */}
      <section className="w-full bg-white px-2 sm:px-4 lg:px-16 py-10 flex justify-center">
        <div className="w-full max-w-[850px] flex flex-col gap-10">
          <div className="flex flex-col items-center gap-4 text-center">
            <span className="px-3 py-1 text-xs font-semibold bg-[#DBEAFE] text-[#1447E6] rounded-lg">
              FAQS
            </span>
            <h2 className=" font-medium text-3xl md:text-4xl">
              <span className="text-black">Curated </span>
              <span className="bg-gradient-to-r from-[#6B4EFF] to-[#9A7BFF] bg-clip-text text-transparent">
                Questions
              </span>
            </h2>
            <p className="text-black/60 text-base md:text-lg max-w-xl">
              Everything you need to know about getting started
            </p>
          </div>

          <div className="flex flex-col gap-3">
            {faqs.map((item, index) => {
              const isOpen = openIndex === index;
              return (
                <div
                  key={index}
                  className="border-2 border-[#F3F4F6] rounded-2xl px-12"
                >
                  <button
                    onClick={() => setOpenIndex(isOpen ? null : index)}
                    className="w-full flex items-center justify-between py-5 text-left"
                  >
                    <span className=" font-semibold text-sm md:text-base text-black">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`w-5 h-5 text-[#717182] transition-transform duration-300 ${isOpen ? "rotate-180" : ""
                        }`}
                    />
                  </button>
                  <div
                    className={`overflow-hidden transition-all duration-300 ${isOpen ? "max-h-40 pb-5" : "max-h-0"
                      }`}
                  >
                    <p className="text-sm md:text-base text-black/60 leading-relaxed">
                      {item.a}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-6 bg-gradient-to-br from-[#EFF6FF] to-[#FAF5FF] rounded-2xl p-8 flex flex-col items-center text-center gap-3">
            <h3 className=" font-semibold text-lg">Still have questions?</h3>
            <p className="text-black/60 max-w-md">
              Can't find the answer you're looking for? Our support team is here
              to help.
            </p>
            <button className="mt-2 px-6 py-3 bg-black text-white rounded-full text-sm font-semibold hover:scale-105 transition">
              Contact Support
            </button>
          </div>
        </div>
      </section>
    </>
  );
};
export default Home;