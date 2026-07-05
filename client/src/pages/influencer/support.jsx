import React from 'react'
import SupportBgImage from '../../assets/images/influencer/setting/bg-support.png';
import PhoneIcon from '../../assets/images/influencer/setting/phone-icon.svg';
import MailIcon from '../../assets/images/influencer/setting/mail-icon.svg';
import LocationIcon from '../../assets/images/influencer/setting/location-icon.svg';
import ArrowrightIcon from '../../assets/images/influencer/setting/arrow-right.svg';
import ChevronDownIcon from '../../assets/images/influencer/setting/chevron-down-icon.svg'
import RightBottomCornerBg from '../../assets/images/influencer/setting/bg-contact-information.png'
import { API_BASE_URL } from "../../utils/config";
import { useEffect } from 'react';
import axios from 'axios';
import { useState } from 'react';

function Support
  () {

  const [issueTypes, setIssueTypes] = useState([]);
  const [issueTypeId, setIssueTypeId] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  async function fetchIssueTypes() {
    try {
      const res = await axios.get(
        `${API_BASE_URL}/issue-types`,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("accessToken")}`
          }
        }
      );
      const result = res.data.data;
      setIssueTypes(result.issueTypes)
      console.log(result.issueTypes, 'vjv');

    } catch (err) {
      console.error("Error fetching user details:", err);
    }
  }

  useEffect(() => {
    fetchIssueTypes();
  }, []);

  async function submitIssue() {
    if (!issueTypeId || !message) {
      alert("Please fill all fields");
      return;
    }

    try {
      setLoading(true);

      await axios.post(
        `${API_BASE_URL}/issues`,
        {
          issue_type_id: issueTypeId,
          message: message,
        },
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
          },
        }
      );

      alert("Issue submitted successfully");

      setIssueTypeId("");
      setMessage("");

    } catch (err) {
      console.error(err);
      alert("Failed to submit issue");
    } finally {
      setLoading(false);
    }
  }


  return (
    <div className="min-h-screen bg-[#F3F3F3] font-poppins">
      <div className="pt-16 md:pt-20 mx-auto pb-10">

        {/* TOP BANNER */}
        <div
          className="
            w-full
            pt-24
            pb-36
            md:pt-28 md:pb-40
            flex flex-col items-center justify-center
            text-center px-4
            bg-no-repeat bg-center bg-cover
            "
          style={{ backgroundImage: `url(${SupportBgImage})` }}
        >
          <h1 className="text-3xl md:text-4xl font-medium">Support</h1>

          <p className="text-[#6B4EFF] mt-2 text-sm md:text-base max-w-md mb-6">
            Get the help you need, anytime.
          </p>
        </div>
        {/* OVERLAP CARD */}
        <div className="max-w-[988px] mx-auto px-4">
          <div className="
                -mt-24
                md:-mt-40
                bg-white
                rounded-2xl
                shadow-lg
                p-4 md:p-6
                pb-10
            ">

            {/* GRID */}
            <div className="grid grid-cols-1 md:grid-cols-[0.9fr_1.4fr] gap-6 pb-2">

              {/* LEFT PANEL */}
              <div
                className="rounded-2xl p-6 pb-30 text-white bg-[#6B4EFF] bg-no-repeat bg-right-bottom min-h-[260px] md:h-full"
                style={{ backgroundImage: `url(${RightBottomCornerBg})` }}
              >
                <h2 className="text-lg font-semibold mb-2">
                  Contact Information
                </h2>
                <p className="text-sm opacity-70 mb-8">
                  Connect with our support specialists anytime
                </p>

                <div className="space-y-8">

                  {/* PHONE */}
                  <div className="flex items-start gap-4">
                    <img src={PhoneIcon} className="w-6 h-6 mt-1" />
                    <div>
                      <p className="text-xs opacity-80">Call us</p>
                      <p className="text-sm">+91 000000000</p>
                    </div>
                  </div>

                  {/* MAIL */}
                  <div className="flex items-start gap-4">
                    <img src={MailIcon} className="w-6 h-6 mt-1" />
                    <div>
                      <p className="text-xs opacity-80">Mail us</p>
                      <p className="text-sm">support@email.com</p>
                    </div>
                  </div>

                  {/* LOCATION */}
                  <div className="flex items-start gap-4">
                    <img src={LocationIcon} className="w-6 h-6 mt-1" />
                    <div>
                      <p className="text-xs opacity-80">Office</p>
                      <p className="text-sm">
                        105 Jerry Dove Drive, Florence, SC 29501
                      </p>
                    </div>
                  </div>

                </div>
              </div>

              {/* RIGHT FORM */}
              <div className="flex flex-col">
                <label className="text-sm font-medium">Issue Type</label>

                <div className="relative w-full">
                  <select
                    value={issueTypeId}
                    onChange={(e) => setIssueTypeId(e.target.value)}
                    className="w-full mt-2 p-3 pr-10 rounded-lg border border-gray-300 bg-white appearance-none"
                  >
                    <option value="">Select issue type</option>

                    {issueTypes.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.issue_type_name}
                      </option>
                    ))}
                  </select>

                  <img
                    src={ChevronDownIcon}
                    alt="dropdown"
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none"
                  />
                </div>

                <label className="text-sm font-medium mt-6 block">Message</label>

                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full mt-2 p-3 rounded-lg border border-gray-300 bg-white h-32 md:h-40"
                  placeholder="Write a message"
                />

                <div>
                  <button
                    onClick={submitIssue}
                    disabled={loading}
                    className="mt-6 bg-[#6B4EFF] text-white px-6 md:px-8 py-3 rounded-lg flex items-center gap-2"
                  >
                    {loading ? "Submitting..." : "Submit"}
                    <img src={ArrowrightIcon} className="w-4 h-4" />
                  </button>
                </div>
              </div>

            </div>
          </div>
        </div>

      </div>
    </div>
  )
}

export default Support
