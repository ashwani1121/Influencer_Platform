import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useTheme } from "../../context/themeContext";
import { ThemeUI } from "../../context/themeUI";
function Dashboard(){
    const { theme } = useTheme();
    return(
        <div>
            <h1 className="text-3xl font-bold mb-4">Dashboard</h1>
            <p>Welcome to the admin dashboard!</p>
        </div>
    );
}
export default Dashboard;