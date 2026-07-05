import CoinLeft from '../../assets/images/influencer/wallet/coin-left.svg';
import TriangleBg from '../../assets/images/influencer/wallet/scattered-triangle.svg';
import InstaIcon from '../../assets/images/influencer/wallet/insta-icon.svg';
import { useState } from 'react';
import EarningsChart from '../../components/influencer/ui/earningsChart';
import EyeIcon from "../../assets/images/influencer/earning/eye-icon.svg";
import LikeIcon from "../../assets/images/influencer/earning/thumbs-up-icon.svg";

function Earning() {
    const [platformFilter, setPlatformFilter] = useState("All");
    const [timeTab, setTimeTab] = useState("today");
    const today = new Date();

    const [dateRange, setDateRange] = useState({
        start: today,
        end: today,
    });

    const [calendarOpen, setCalendarOpen] = useState(false);
    const formatShort = (date) => {
        return date.toLocaleDateString("en-IN", {
            month: "short",
            day: "numeric",
        });
    };

    const dateLabel = `${formatShort(dateRange.start)},${dateRange.start
        .getFullYear()
        .toString()
        .slice(-2)} – ${formatShort(dateRange.end)},${dateRange.end
            .getFullYear()
            .toString()
            .slice(-2)}`;
    const formatDate = (ts) => {
        const d = new Date(Number(ts));

        const day = d.getDate().toString().padStart(2, "0");
        const month = d.toLocaleString("en-IN", { month: "short" });
        const year = d.getFullYear();

        let hours = d.getHours();
        const minutes = d.getMinutes().toString().padStart(2, "0");

        const ampm = hours >= 12 ? "pm" : "am";
        hours = hours % 12 || 12;

        return `${day} ${month} ${year}. ${hours}:${minutes} ${ampm}`;
    };

    const earningsData = [
        {
            platform: "Instagram",
            date: 1739529182000,
            amount: 758,
        },
        {
            platform: "Instagram",
            date: 1739529182000,
            amount: 1200,
        },
        {
            platform: "Instagram",
            date: 1739529182000,
            amount: 450,
        },
    ];
    const transactions = [
        {
            id: 1,
            title: "Nike Running",
            txnId: "#2558558",
            date: "14 Feb 2025. 09:53 am",
            amount: 758,
            type: "credit",
            platform: "Instagram",
            icon: InstaIcon,
            note: "Deposited to Bank",
        },
        {
            id: 2,
            title: "Nike Running",
            txnId: "#2558558",
            date: "14 Feb 2025. 09:53 am",
            amount: 758,
            type: "credit",
            platform: "Facebook",
            icon: InstaIcon,
            note: "Deposited to Bank",
        },
        {
            id: 3,
            title: "Other Deduction",
            txnId: "#2558558",
            date: "14 Feb 2025. 09:53 am",
            amount: -500,
            type: "debit",
            platform: "Other",
            icon: null,
            note: "Other Deduction",
        },
    ];
    const data = [
        { views: 0, earning: 0 },
        { views: 5000, earning: 3200 },
        { views: 10000, earning: 1800 },
        { views: 20000, earning: 4000 },
        { views: 30000, earning: 2600 },
        { views: 40000, earning: 3348 },
        { views: 50000, earning: 2900 },
        { views: 60000, earning: 2500 },
        { views: 70000, earning: 2100 },
        { views: 80000, earning: 3900 },
    ];
    const campaigns = [
        {
            id: "#2558558",
            date: "18 Feb’19",
            title: "Campaigns 1",
            status: "Ongoing",
            views: 1250, // ← CURRENT VIEWS FROM SERVER
            likes: 500,
            earning: 758,
            icon: InstaIcon,
            milestones: [
                { views: 100, amount: 100 },
                { views: 200, amount: 500 },
                { views: 500, amount: 500 },
                { views: 1000, amount: 500 },
                { views: 1500, amount: 500 },
            ],
        },
    ];
    const filtered = transactions.filter(t =>
        platformFilter === "All" ? true : t.platform === platformFilter
    );
    const amountArray = [{ id: 1, amount: 100 }, { id: 2, amount: 500 }, { id: 3, amount: 800 }, { id: 4, amount: 1000 }];
    return (
        <div className="min-h-screen bg-[#F8F8F8] font-poppins">
            <div className='pt-30 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pb-10'>
                <nav className="flex items-center gap-2 text-sm text-gray-500 mb-6 sm:mb-8" aria-label="Breadcrumb">
                    <span className="hover:text-gray-700 cursor-pointer">Campaigns</span>
                    <svg
                        className="w-3 h-3 text-gray-400"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M9 5l7 7-7 7"
                        />
                    </svg>
                    <span className="text-[#6B4EFF] font-semibold">Earnings</span>
                </nav>
                <div className="my-3 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">

                    {/* LEFT: TABS */}
                    <div className="flex flex-wrap gap-2 bg-[#f8f8f8] border border-gray-200 p-2 lg:p-2 rounded-md w-fit">
                        {["today", "week", "campaign"].map((tab) => (
                            <button
                                key={tab}
                                onClick={() => setTimeTab(tab)}
                                className={`
                                        px-4 sm:px-6 lg:px-12 xl:px-14
                                        py-2 lg:py-2
                                        text-sm lg:text-base xl:text-lg
                                        rounded-md font-medium transition whitespace-nowrap
                                        ${timeTab === tab
                                        ? "bg-white shadow text-black"
                                        : "text-gray-500 hover:text-black"}
                                        `}
                            >
                                {tab === "today"
                                    ? "Today"
                                    : tab === "week"
                                        ? "This week"
                                        : "Campaigns"}
                            </button>
                        ))}
                    </div>

                    {/* RIGHT CONTROLS */}
                    <div className="flex flex-wrap items-center gap-3">

                        {/* SORT TEXT */}
                        <span className="text-sm font-medium hidden sm:block">Sort by:</span>

                        {/* DATE RANGE */}
                        <div className="relative w-full sm:w-auto">
                            <button
                                onClick={() => setCalendarOpen(!calendarOpen)}
                                className="w-full sm:w-auto flex justify-between items-center gap-4 border border-gray-200 rounded-xl px-4 py-2 bg-white"
                            >
                                <span className="text-sm font-medium whitespace-nowrap">
                                    {dateLabel}
                                </span>

                                <svg
                                    width="18"
                                    height="18"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="black"
                                    strokeWidth="2"
                                >
                                    <line x1="4" y1="6" x2="20" y2="6" />
                                    <line x1="7" y1="12" x2="17" y2="12" />
                                    <line x1="10" y1="18" x2="14" y2="18" />
                                </svg>
                            </button>

                            {calendarOpen && (
                                <div className="absolute right-0 mt-2 bg-white border border-gray-200 rounded-2xl shadow-xl z-50 w-[620px] max-w-[95vw]">

                                    {/* MOBILE HEADER */}
                                    <div className="flex items-center justify-between px-4 py-3 border-b md:hidden">
                                        <p className="font-semibold text-sm">Select date</p>
                                        <button onClick={() => setCalendarOpen(false)}>✕</button>
                                    </div>

                                    <div className="flex flex-col md:flex-row">

                                        {/* ---------------- LEFT PRESETS ---------------- */}
                                        <div className="md:w-[200px] border-r bg-gray-50 p-3">

                                            <p className="text-xs font-semibold text-gray-500 mb-2">
                                                QUICK SELECT
                                            </p>

                                            {[
                                                { label: "Today", days: 0 },
                                                //   { label: "Yesterday", days: 1 },
                                                { label: "Last 7 days", days: 7 },
                                                { label: "Last 30 days", days: 30 },
                                                { label: "This month", type: "month" },
                                                { label: "Last month", type: "lastMonth" },
                                            ].map((item) => (
                                                <button
                                                    key={item.label}
                                                    onClick={() => {
                                                        const end = new Date();
                                                        let start = new Date();

                                                        if (item.type === "month") {
                                                            start = new Date(end.getFullYear(), end.getMonth(), 1);
                                                        } else if (item.type === "lastMonth") {
                                                            start = new Date(end.getFullYear(), end.getMonth() - 1, 1);
                                                            const lastDay = new Date(end.getFullYear(), end.getMonth(), 0);
                                                            setDateRange({ start, end: lastDay });
                                                            return;
                                                        } else {
                                                            start.setDate(end.getDate() - item.days);
                                                        }

                                                        setDateRange({ start, end });
                                                    }}
                                                    className="w-full text-left px-3 py-2 rounded-lg text-sm hover:bg-white hover:shadow-sm transition"
                                                >
                                                    {item.label}
                                                </button>
                                            ))}
                                        </div>

                                        {/* ---------------- RIGHT CALENDAR ---------------- */}
                                        <div className="flex-1 p-4">

                                            <div className="flex gap-3 flex-col md:flex-row">

                                                <div className="flex-1">
                                                    <label className="text-xs text-gray-500 mb-1 block">
                                                        Start date
                                                    </label>
                                                    <input
                                                        type="date"
                                                        value={dateRange.start.toISOString().split("T")[0]}
                                                        onChange={(e) =>
                                                            setDateRange((prev) => ({
                                                                ...prev,
                                                                start: new Date(e.target.value),
                                                            }))
                                                        }
                                                        className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-[#6B4EFF] outline-none"
                                                    />
                                                </div>

                                                <div className="flex-1">
                                                    <label className="text-xs text-gray-500 mb-1 block">
                                                        End date
                                                    </label>
                                                    <input
                                                        type="date"
                                                        value={dateRange.end.toISOString().split("T")[0]}
                                                        onChange={(e) =>
                                                            setDateRange((prev) => ({
                                                                ...prev,
                                                                end: new Date(e.target.value),
                                                            }))
                                                        }
                                                        className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-[#6B4EFF] outline-none"
                                                    />
                                                </div>

                                            </div>

                                            {/* FOOTER */}
                                            <div className="flex justify-end gap-2 mt-5">

                                                <button
                                                    onClick={() => setCalendarOpen(false)}
                                                    className="px-4 py-2 text-sm border rounded-lg hover:bg-gray-50"
                                                >
                                                    Cancel
                                                </button>

                                                <button
                                                    onClick={() => {
                                                        setCalendarOpen(false);
                                                        // call API here if needed
                                                    }}
                                                    className="px-4 py-2 text-sm bg-[#6B4EFF] text-white rounded-lg hover:opacity-90"
                                                >
                                                    Apply
                                                </button>

                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* PLATFORM FILTER */}
                        <select
                            className="bg-white px-3 py-2 rounded-lg text-sm border border-gray-200 w-full sm:w-auto"
                            value={platformFilter}
                            onChange={(e) => setPlatformFilter(e.target.value)}
                        >
                            <option>All</option>
                            <option>YouTube</option>
                            <option>Instagram</option>
                            <option>Facebook</option>
                        </select>
                    </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-[40%_60%] gap-4">
                    <div className="">
                        <div className="relative text-center py-10 mb-2 rounded-2xl border-2 bg-[#6B4EFF] text-white overflow-hidden">

                            <img
                                src={TriangleBg}
                                alt=""
                                className="absolute inset-0 w-full h-full object-cover opacity-100 pointer-events-none z-0"
                            />
                            <img
                                src={CoinLeft}
                                alt="coin"
                                className="
                                            absolute
                                            top-25
                                            -translate-y-1/2
                                            w-12 md:w-16 lg:w-15
                                            pointer-events-none
                                            z-10"
                            />
                            <div className="relative z-20 py-5">

                                <div className="pb-5 text-5xl font-extrabold">₹28000</div>
                                <div className="pb-2 text-2xl font-semibold">Today’ earning</div>
                                <div className="pb-6 opacity-60 font-extralight text-md">
                                    From 3 campaigns
                                </div>
                            </div>
                        </div>
                        <div className="rounded-2xl border border-gray-200 bg-white">
                            {earningsData.map((item, index) => (
                                <div key={index}>
                                    {/* ROW */}
                                    <div className="flex p-4 justify-between w-full">
                                        <div className="flex items-start gap-4">
                                            <img src={InstaIcon} className="w-8 h-8 mt-1" />

                                            <div>
                                                <p className="text-md font-semibold opacity-80">
                                                    {item.platform}
                                                </p>
                                                <p className="text-xs">
                                                    As of {formatDate(item.date)}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="text-end">
                                            <div className="text-md font-light opacity-60">
                                                Total Earnings
                                            </div>
                                            <div className="text-xl font-bold">
                                                ₹{item.amount}
                                            </div>
                                        </div>
                                    </div>

                                    {/* CENTER DIVIDER (not after last item) */}
                                    {index !== earningsData.length - 1 && (
                                        <div className="flex justify-center">
                                            <div className="w-11/12 border-t border-gray-200"></div>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                    <div>
                        <div className="bg-white rounded-2xl p-4 mb-4">
                            <EarningsChart data={data} />
                        </div>
                        {transactions.length > 0 && (timeTab === 'today' || timeTab === 'week') ? (
                            <div className="bg-white rounded-2xl border border-gray-200 p-3 sm:p-4">

                                {filtered.map((item) => (
                                    <div
                                        key={item.id}
                                        className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-3 py-4 border-b border-gray-200 last:border-none"
                                    >
                                        {/* LEFT */}
                                        <div>
                                            <div className="font-semibold text-sm sm:text-base">{item.title}</div>

                                            <div className="text-xs sm:text-sm text-gray-500">
                                                Transaction ID: {item.txnId}
                                            </div>

                                            <div className="text-xs sm:text-sm text-gray-500">
                                                {item.date}
                                            </div>

                                            <div className="mt-2 inline-block bg-green-100 text-green-700 text-xs px-3 py-1 rounded-full">
                                                Completed
                                            </div>
                                        </div>

                                        {/* RIGHT */}
                                        <div className="text-left sm:text-right">
                                            {item.icon && (
                                                <img src={item.icon} className="w-7 h-7 sm:w-8 sm:h-8 sm:ml-auto mb-1 sm:mb-2" />
                                            )}

                                            <div
                                                className={`font-semibold text-base sm:text-lg ${item.type === "credit" ? "text-green-600" : "text-red-500"
                                                    }`}
                                            >
                                                {item.type === "credit" ? "+" : "-"}₹{Math.abs(item.amount)}
                                            </div>

                                            <div className="text-xs text-gray-500">{item.note}</div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )
                            : timeTab === 'campaign' ?
                                <>
                                    <div className="space-y-5">
                                        {campaigns.map((c, idx) => {
                                            const activeIndex = c.completedCount;

                                            return (
                                                <div
                                                    key={idx}
                                                    className="bg-white border border-black/20 rounded-[20px] p-4"
                                                >
                                                    {/* HEADER */}
                                                    <div className="flex justify-between">
                                                        <div>
                                                            <div className="text-gray-500 text-xs">
                                                                ID: {c.id} • {c.date}
                                                            </div>

                                                            <div className="text-[20px] font-semibold mt-1">
                                                                {c.title}
                                                            </div>

                                                            <div className="text-orange-500 text-sm font-medium">
                                                                {c.status}
                                                            </div>

                                                            {/* ICONS */}
                                                            <div className="flex gap-5 mt-2 text-gray-700 text-sm">
                                                                <div className="flex items-center gap-1">
                                                                    <img src={EyeIcon} className="w-4 h-4" />
                                                                    {c.views.toLocaleString()}
                                                                </div>

                                                                <div className="flex items-center gap-1">
                                                                    <img src={LikeIcon} className="w-4 h-4" />
                                                                    {c.likes}
                                                                </div>
                                                            </div>
                                                        </div>

                                                        <div className="text-right justify-items-end">
                                                            <img src={InstaIcon} className="w-8 h-8 mt-1 " />
                                                            <div className="text-green-800 text-[16px] font-normal py-3">
                                                                +₹{c.earning}
                                                            </div>
                                                            <div className="text-gray-500 text-xs">
                                                                Deposited to Bank
                                                            </div>
                                                        </div>
                                                    </div>

                                                    {/* PROGRESS */}
                                                    <div className="mt-6">
                                                        {(() => {
                                                            const views = c.views;
                                                            const ms = c.milestones;
                                                            const total = ms.length;

                                                            // find active milestone
                                                            let activeIndex = ms.findIndex(m => views < m.views);
                                                            if (activeIndex === -1) activeIndex = total;

                                                            const prevViews =
                                                                activeIndex === 0 ? ms[0].views : ms[activeIndex - 1]?.views;

                                                            const nextViews =
                                                                activeIndex >= total ? ms[total - 1].views : ms[activeIndex].views;

                                                            let segmentProgress = 0;

                                                            if (views > prevViews && nextViews !== prevViews) {
                                                                segmentProgress = (views - prevViews) / (nextViews - prevViews);
                                                            }

                                                            let progress =
                                                                ((activeIndex - 1 + segmentProgress) / (total - 1)) * 100;

                                                            if (views < ms[0].views) progress = 0;

                                                            return (
                                                                <>
                                                                    {/* VIEW LABELS */}
                                                                    <div className="flex justify-between text-xs text-gray-500 mb-2">
                                                                        {ms.map((m, i) => (
                                                                            <div key={i} className="flex items-center gap-1">
                                                                                <img src={EyeIcon} className="w-3.5 h-3.5 opacity-70" />
                                                                                {m.views}
                                                                            </div>
                                                                        ))}
                                                                    </div>

                                                                    {/* BAR */}
                                                                    <div className="relative">
                                                                        {/* base line */}
                                                                        <div className="absolute left-0 right-0 top-4 h-[2px] bg-gray-300" />

                                                                        {/* progress */}
                                                                        <div
                                                                            className="absolute top-4 h-[2px] bg-blue-600"
                                                                            style={{ width: `${Math.max(progress, 0)}%` }}
                                                                        />

                                                                        {/* circles */}
                                                                        <div className="flex justify-between relative">
                                                                            {ms.map((m, i) => {
                                                                                const done = views >= m.views;

                                                                                const isActive =
                                                                                    !done &&
                                                                                    (i === 0 || views >= ms[i - 1].views);

                                                                                return (
                                                                                    <div key={i} className="flex flex-col items-cente">

                                                                                        {/* DONE */}
                                                                                        {done && (
                                                                                            <div className="w-7 h-7 rounded-full bg-blue-600 flex items-center justify-center text-white text-sm">
                                                                                                ✓
                                                                                            </div>
                                                                                        )}

                                                                                        {/* ACTIVE */}
                                                                                        {!done && isActive && (
                                                                                            <div className="w-7 h-7 rounded-full border-2 border-blue-600 flex items-center justify-center bg-white">
                                                                                                <div className="w-2 h-2 bg-blue-600 rounded-full" />
                                                                                            </div>
                                                                                        )}

                                                                                        {/* INACTIVE */}
                                                                                        {!done && !isActive && (
                                                                                            <div className="w-7 h-7 rounded-full border-2 border-gray-300 bg-white" />
                                                                                        )}

                                                                                        {/* amount */}
                                                                                        <div className="mt-2 text-sm font-medium text-gray-700">
                                                                                            ₹{m.amount}
                                                                                        </div>
                                                                                    </div>
                                                                                );
                                                                            })}
                                                                        </div>
                                                                    </div>
                                                                </>
                                                            );
                                                        })()}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </> : (
                                    <div className="text-center text-gray-400 py-10">No Transaction</div>
                                )}
                    </div>
                </div>
            </div>
        </div>
    )
}

export default Earning