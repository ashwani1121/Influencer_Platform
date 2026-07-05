import React from 'react'
import CoinLeft from '../../assets/images/influencer/wallet/coin-left.svg';
import TriangleBg from '../../assets/images/influencer/wallet/scattered-triangle.svg';
import CashoutIcon from '../../assets/images/influencer/wallet/cashout-icon.svg';
import InstaIcon from '../../assets/images/influencer/wallet/insta-icon.svg';
import CashIcon from '../../assets/images/influencer/wallet/cash.svg';
import { useState } from 'react';

function Wallet() {
  const [platformFilter, setPlatformFilter] = useState("All");
  const [dayFilter, setDayFilter] = useState('today')
  const [activeTab, setActiveTab] = useState("transaction");
  const [selectedAmount, setSelectedAmount] = useState(null);
  console.log(platformFilter, dayFilter);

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
          <span className="text-[#6B4EFF] font-semibold">Wallet</span>
        </nav>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

          <div className="">
            <div className="relative text-center py-10 mb-2 rounded-2xl border-2 bg-[#6B4EFF] text-white overflow-hidden">

              {/* triangle overlay (keep at bottom layer) */}
              <img
                src={TriangleBg}
                alt=""
                className="absolute inset-0 w-full h-full object-cover opacity-100 pointer-events-none z-0"
              />

              {/* coin (above the triangle, behind the text) */}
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

              {/* content (top layer) */}
              <div className="relative z-20">
                <div className="pb-2 text-2xl font-semibold">My Wallet</div>
                <div className="pb-6 opacity-60 font-extralight text-xl">
                  Next auto payout on: Mar 10, 2024
                </div>
                <div className="pb-5 text-5xl font-extrabold">₹28000</div>

                <div className="flex justify-center">
                  <button className="
                                    relative
                                    px-10 py-3
                                    rounded-full
                                    font-medium
                                    text-white
                                    flex items-center gap-2 justify-center
                                    bg-[#3A65FF]
                                    border border-white/90
                                    overflow-hidden
                                    shadow-[inset_0_0_12px_rgba(255,255,255,0.95),0_1px_2px_rgba(10,13,18,0.05)]
                                ">
                    <img
                      src={CashoutIcon}
                      className="w-5 h-5 relative z-10"
                    />        <span className="relative z-10 text-lg">Cashout</span>
                  </button>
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
            {/* header */}
            <div className="mb-4">

              {/* ROW WRAPPER */}
              <div className="flex flex-col md:flex-col lg:flex-row lg:items-center lg:justify-between gap-3">

                {/* ===== TABS ===== */}
                <div className="border-b border-gray-200 w-full overflow-x-auto">
                  <div className="flex gap-5 min-w-max">

                    <button
                      onClick={() => setActiveTab("transaction")}
                      className={`pb-3 font-medium whitespace-nowrap border-b-2 transition
          text-xs sm:text-sm md:text-sm lg:text-base
          ${activeTab === "transaction"
                          ? "text-black border-[#6B4EFF]"
                          : "text-gray-400 border-transparent"
                        }`}
                    >
                      Transaction
                    </button>

                    <button
                      onClick={() => setActiveTab("cashout")}
                      className={`pb-3 font-medium whitespace-nowrap border-b-2 transition
          text-xs sm:text-sm md:text-sm lg:text-base
          ${activeTab === "cashout"
                          ? "text-black border-[#6B4EFF]"
                          : "text-gray-400 border-transparent"
                        }`}
                    >
                      Cash out
                    </button>

                  </div>
                </div>

                {/* ===== FILTERS ===== */}
                <div className="
                  flex
                  gap-2
                  flex-wrap
                  md:flex-nowrap
                  lg:flex-nowrap
                  lg:w-auto
                  w-full
                ">
                  <select
                    className="bg-white px-3 py-1.5 rounded-lg text-xs sm:text-sm border border-gray-200 w-fit sm:w-auto"
                    value={platformFilter}
                    onChange={(e) => setPlatformFilter(e.target.value)}
                  >
                    <option>All</option>
                    <option>YouTube</option>
                    <option>Instagram</option>
                    <option>Facebook</option>
                  </select>

                  <select className="bg-white px-3 py-1.5 rounded-lg text-xs sm:text-sm border border-gray-200 w-fit sm:w-auto"
                    value={dayFilter}
                    onChange={(e) => setDayFilter(e.target.value)}
                  >
                    <option>Today</option>
                    <option>This week</option>
                    <option>Last week</option>
                    <option>Last Month</option>
                  </select>
                </div>

              </div>
            </div>
            {activeTab === "transaction" && transactions.length > 0 ? (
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
            ) : activeTab === "cashout" ? (

              <div className="bg-white rounded-2xl p-4 sm:p-6">

                {/* ICON + TITLE */}
                <div className="text-center py-6">
                  <img
                    src={CashIcon}
                    className="w-32 sm:w-48 md:w-[15%] mx-auto pb-4"
                  />
                  <div className="text-2xl sm:text-3xl font-bold">Cashout</div>
                </div>

                {/* AMOUNT */}
                <div className="text-center">
                  <div
                    className={`text-4xl sm:text-5xl font-bold pb-5 text-[#6B4EFF] transition-opacity ${selectedAmount ? "opacity-100" : "opacity-10"
                      }`}
                  >
                    ₹{selectedAmount ?? 0}
                  </div>

                  {/* AMOUNT BUTTONS */}
                  <div
                    className={`flex justify-center gap-2 sm:gap-3 flex-wrap ${!selectedAmount ? "opacity-40" : ""
                      }`}
                  >
                    {amountArray.map((item) => (
                      <button
                        key={item.id}
                        onClick={() => setSelectedAmount(item.amount)}
                        className={`rounded-2xl px-4 sm:px-6 py-2 text-xs sm:text-sm font-medium border transition
            ${selectedAmount === item.amount
                            ? "bg-[#6B4EFF] text-white border-[#6B4EFF]"
                            : "bg-gray-100 text-black border-gray-300"
                          }`}
                      >
                        + ₹{item.amount}
                      </button>
                    ))}
                  </div>
                </div>

                {/* BUTTON */}
                <div className="pt-8 sm:pt-10 justify-items-center text-center">
                  <button className="bg-[#6B4EFF] text-white font-semibold rounded-2xl w-[70%] py-4 sm:py-5">
                    Proceed
                  </button>
                </div>
              </div>

            ) : (
              <div className="text-center text-gray-400 py-10">No Transaction</div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default Wallet