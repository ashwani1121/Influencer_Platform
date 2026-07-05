import {
    ResponsiveContainer,
    AreaChart,
    Area,
    XAxis,
    YAxis,
    Tooltip,
    CartesianGrid,
} from "recharts";
import { useState } from "react";
import EyeIcon from "../../../assets/images/influencer/earning/eye-icon.svg";

export default function EarningsChart({data}){
    const [activeX, setActiveX] = useState(null);
    // custom tooltip
    const CustomTooltip = ({ active, payload, label }) => {
        if (!active || !payload?.length) return null;

        return (
            <div className="bg-[#1E1B3A] text-white px-4 py-2 rounded-xl shadow-lg">
                <div className="text-xs opacity-80">
                    {label.toLocaleString()} view
                </div>
                <div className="font-semibold text-lg">
                    ₹{payload[0].value.toLocaleString()}
                </div>
            </div>
        );
    };

const renderXTicks = ({ x, y, payload }) => {
  const value = payload.value;
  const k = value === 0 ? "0" : value / 1000 + "k";

  return (
    <g transform={`translate(${x},${y + 20})`}>
      {/* SVG image */}
      <image
        href={EyeIcon}
        x={-14}
        y={-8}
        width={12}
        height={12}
      />

      {/* text */}
      <text
        x={4}
        y={0}
        textAnchor="start"
        fill="#8E8E8E"
        fontSize={10}
      >
        {k}
      </text>
    </g>
  );
};

    // custom active dot
    const CustomDot = (props) => {
        const { cx, cy } = props;
        if (cx === undefined) return null;

        return (
            <circle
                cx={cx}
                cy={cy}
                r={6}
                fill="#fff"
                stroke="#6B4EFF"
                strokeWidth={3}
            />
        );
    };

    const maxValue = Math.max(...data.map(d => d.earning));
    const roundedMax = Math.ceil(maxValue / 1000) * 1000;
    const yTicks = [];
    for (let i = 0; i <= roundedMax; i += 1000) {
        yTicks.push(i);
    }

    return (
        <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                    data={data}
                    onMouseMove={(state) => {
                        if (state?.activeLabel) setActiveX(state.activeLabel);
                    }}
                    onMouseLeave={() => setActiveX(null)}
                >
                    <defs>
                        <linearGradient id="color" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#6B4EFF" stopOpacity={0.35} />
                            <stop offset="95%" stopColor="#6B4EFF" stopOpacity={0} />
                        </linearGradient>
                    </defs>

                    {/* grid */}
                    <CartesianGrid
                        stroke="#EDEDED"
                        vertical={false}
                    />

                    {/* X axis */}
                    <XAxis
                        dataKey="views"
                        tick={renderXTicks}
                        axisLine={false}
                        tickLine={false}
                        padding={{ left: 20, right: 20 }}
                    />

                    {/* Y axis right */}
                    <YAxis
                    orientation="right"
                    axisLine={false}
                    tickLine={false}
                    fontSize={12}
                    domain={[0, roundedMax]}
                    ticks={yTicks}
                    tickFormatter={(v) => (v === 0 ? "₹0" : `₹${v / 1000}k`)}
                    />

                    <Tooltip content={<CustomTooltip />} />

                    {/* vertical hover line */}


                    <Area
                        type="monotone"
                        dataKey="earning"
                        stroke="#6B4EFF"
                        strokeWidth={3}
                        fill="url(#color)"
                        activeDot={<CustomDot />}
                    />
                </AreaChart>
            </ResponsiveContainer>
        </div>
    );
}